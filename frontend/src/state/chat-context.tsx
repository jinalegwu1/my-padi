
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { nextId } from '@/data/mock-conversations';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { APIError, sendChat, streamChat, submitResponseFeedback } from '@/lib/api';
import { hasBackend } from '@/lib/config';
import { chatContext, conversationHistory, conversationMessages } from '@/lib/chat-context';
import { nextCheckIn } from '@/lib/greeting';
import { clearSession, readSession, subscribeSession } from '@/lib/session';
import type { ConversationMeta, Message, ResponseRating } from '@/types';

type SendResult = { status: 'sent' | 'unauthorized' | 'failed' | 'ignored'; reply?: string; messageID?: string };
const ChatContext = createContext<ReturnType<typeof useChatState> | null>(null);

type SendOptions = {
  signal?: AbortSignal;
  onDelta?: (delta: string) => void;
  greetingLanguage?: string;
  /** Failed or interrupted messages replaced by a retry. */
  replaceIDs?: string[];
};

function useChatState() {
  const [savedMessages, setMessages, status] = usePersistentState<Message[]>('chat-messages', []);
  const latest = useRef(savedMessages);
  latest.current = savedMessages;
  const [conversationMeta, setConversationMeta] = usePersistentState<Record<string, ConversationMeta>>(
    'conversation-meta',
    {},
  );
  const metaLatest = useRef(conversationMeta);
  metaLatest.current = conversationMeta;
  const [conversationID, setConversationID] = useState(() => nextId('chat'));
  const selected = useRef(conversationID);
  const messages = useMemo(() => conversationMessages(savedMessages, conversationID), [savedMessages, conversationID]);
  const historyFor = useCallback(
    (owner: string) => conversationHistory(latest.current, owner, metaLatest.current),
    [],
  );
  const [isThinking, setIsThinking] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const active = useRef<AbortController | null>(null);
  const epoch = useRef(0);

  const selectConversation = useCallback((id: string) => {
    if (selected.current === id) return;
    selected.current = id;
    epoch.current++;
    active.current?.abort();
    active.current = null;
    setIsThinking(false);
    setSendError(null);
    setConversationID(id);
  }, []);

  const newChat = useCallback(() => selectConversation(nextId('chat')), [selectConversation]);

  const renameConversation = useCallback((owner: string, id: string, title: string) => {
    const key = `${owner}:${id}`;
    const nextTitle = title.replace(/\s+/g, ' ').trim();
    setConversationMeta(prev => {
      const existing = prev[key] ?? {};
      if (!nextTitle) {
        const { title: _removed, ...rest } = existing;
        return { ...prev, [key]: rest };
      }
      return { ...prev, [key]: { ...existing, title: nextTitle } };
    });
  }, [setConversationMeta]);

  const deleteConversation = useCallback((owner: string, id: string) => {
    const key = `${owner}:${id}`;
    setConversationMeta(prev => ({
      ...prev,
      [key]: { ...(prev[key] ?? {}), deleted: true },
    }));
    if (selected.current === id) {
      selectConversation(nextId('chat'));
    }
  }, [selectConversation, setConversationMeta]);

  useEffect(() => {
    let activeEffect = true;
    let identity: string | undefined;
    const sessionIdentity = (session: Awaited<ReturnType<typeof readSession>>) =>
      session ? `${session.user.id}:${session.token}` : '';

    void readSession()
      .then((session) => {
        if (activeEffect) identity = sessionIdentity(session);
      })
      .catch(() => {
        if (activeEffect) identity = '';
      });

    const unsubscribe = subscribeSession(() => {
      void readSession()
        .then((session) => {
          if (!activeEffect) return;
          const nextIdentity = sessionIdentity(session);
          if (identity !== undefined && nextIdentity === identity) return;
          identity = nextIdentity;
          newChat();
        })
        .catch(() => {});
    });
    return () => {
      activeEffect = false;
      epoch.current++;
      active.current?.abort();
      unsubscribe();
    };
  }, [newChat]);

  const performSend = useCallback(async (
    rawText: string,
    expectedUserID?: string,
    { signal, onDelta, greetingLanguage, replaceIDs }: SendOptions = {},
  ): Promise<SendResult> => {
    const text = rawText.trim();
    const isGreeting = greetingLanguage !== undefined;
    const replacements = new Set(replaceIDs ?? []);

    if ((!text && !isGreeting) || active.current || status !== 'ready' || signal?.aborted) {
      return { status: 'ignored' };
    }

    if (!hasBackend) {
      setSendError('Real chat is not configured in this app build. Set EXPO_PUBLIC_API_URL and try again.');
      return { status: 'failed' };
    }

    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    active.current = controller;

    const started = epoch.current;
    const threadID = selected.current;

    setIsThinking(true);
    setSendError(null);

    let userMessage: Message | undefined;
    let pending: Message | undefined;
    let streamedText = '';
    let requestMemoryRevision = 0;

    const removeTurn = () => setMessages(prev =>
      prev.filter(message => message.id !== pending?.id && message.id !== userMessage?.id),
    );

    const failUserTurn = (failureMessage: string) => setMessages(prev => {
      const withoutPending = prev.filter(message => message.id !== pending?.id);
      if (!userMessage) return withoutPending;
      return withoutPending.map(message => message.id === userMessage!.id
        ? { ...message, pending: false, backendChat: false, failed: true, error: failureMessage }
        : message);
    });

    const keepPartialStream = (failureMessage: string) => setMessages(prev =>
      prev.map(message => message.id === userMessage?.id
        ? { ...message, backendChat: false, memoryRevision: requestMemoryRevision }
        : message.id === pending?.id
          ? {
              ...message,
              text: streamedText,
              pending: false,
              backendChat: false,
              memoryRevision: requestMemoryRevision,
              partial: true,
              error: failureMessage,
            }
          : message),
    );

    try {
      const session = await readSession();

      if (controller.signal.aborted || started !== epoch.current) return { status: 'ignored' };
      if (!session) return { status: 'unauthorized' };
      if (expectedUserID && session.user.id !== expectedUserID) return { status: 'ignored' };

      if (!isGreeting) {
        userMessage = {
          id: nextId('user'),
          role: 'user',
          text,
          createdAt: Date.now(),
          backendUserID: session.user.id,
          conversationID: threadID,
        };
      }

      pending = {
        id: nextId('pending'),
        role: 'padi',
        text: '',
        createdAt: Date.now(),
        pending: true,
        backendUserID: session.user.id,
        conversationID: threadID,
      };

      const snapshot = replacements.size
        ? latest.current.filter(message => !replacements.has(message.id))
        : latest.current;
      const thread = conversationMessages(snapshot, threadID);
      const context = chatContext(thread, session.user.id);
      const cue = isGreeting ? nextCheckIn(latest.current, session.user.id) : undefined;

      if (cue) pending.checkIn = cue;

      requestMemoryRevision = context.memoryRevision;

      setMessages(prev => {
        const base = replacements.size
          ? prev.filter(message => !replacements.has(message.id))
          : prev;
        return [...base, ...(userMessage ? [userMessage] : []), pending!];
      });

      try {
        const requestMessages = isGreeting
          ? context.messages
          : [...context.messages, { role: 'user' as const, content: text }];

        const response = onDelta
          ? await streamChat(
              session.token,
              requestMessages,
              context.memoryRevision,
              controller.signal,
              delta => {
                streamedText += delta;
                setMessages(prev => prev.map(message =>
                  message.id === pending!.id ? { ...message, text: streamedText } : message,
                ));
                onDelta(delta);
              },
              greetingLanguage,
            )
          : await sendChat(
              session.token,
              requestMessages,
              context.memoryRevision,
              controller.signal,
              greetingLanguage,
            );

        const currentSession = await readSession();

        if (controller.signal.aborted || started !== epoch.current || currentSession?.token !== session.token) {
          removeTurn();
          return { status: 'ignored' };
        }

        if (typeof response.reply !== 'string' || !response.reply.trim()) {
          throw new Error('PADI could not get a response right now. Please try again.');
        }

        const replyID = nextId('padi');

        setMessages(prev => prev.map(message =>
          message.id === userMessage?.id
            ? { ...message, backendChat: true, memoryRevision: response.memory_revision }
            : message.id === pending!.id
              ? {
                  ...message,
                  id: replyID,
                  text: response.reply,
                  createdAt: Date.now(),
                  pending: false,
                  backendChat: true,
                  memoryRevision: response.memory_revision,
                }
              : message),
        );

        return { status: 'sent', reply: response.reply, messageID: replyID };
      } catch (error) {
        const failureMessage = error instanceof Error
          ? error.message
          : 'PADI could not respond. Please try again.';

        if (controller.signal.aborted || started !== epoch.current) {
          if (started === epoch.current && streamedText.trim()) {
            keepPartialStream('PADI’s response was interrupted.');
          }
          else removeTurn();
          return { status: 'ignored' };
        }

        if (error instanceof APIError && error.status === 401) {
          removeTurn();
          const currentSession = await readSession();
          if (started !== epoch.current || currentSession?.token !== session.token) return { status: 'ignored' };
          await clearSession();
          return { status: 'unauthorized' };
        }

        if (streamedText.trim()) keepPartialStream(failureMessage);
        else failUserTurn(failureMessage);

        setSendError(failureMessage);
        return { status: 'failed' };
      }
    } catch (error) {
      if (controller.signal.aborted || started !== epoch.current) return { status: 'ignored' };
      const failureMessage = error instanceof Error
        ? error.message
        : 'PADI could not respond. Please try again.';
      if (userMessage) failUserTurn(failureMessage);
      setSendError(failureMessage);
      return { status: 'failed' };
    } finally {
      signal?.removeEventListener('abort', abort);
      if (active.current === controller) {
        active.current = null;
        setIsThinking(false);
      }
    }
  }, [setMessages, status]);

  const send = useCallback(async (text: string, expectedUserID?: string) =>
    (await performSend(text, expectedUserID)).status, [performSend]);

  const sendWithResponse = useCallback((text: string, expectedUserID?: string) =>
    performSend(text, expectedUserID), [performSend]);

  const sendStreamingText = useCallback((
    text: string,
    owner: string,
    signal: AbortSignal,
    onDelta: (delta: string) => void,
  ) => performSend(text, owner, { signal, onDelta }), [performSend]);

  const greet = useCallback((
    owner: string,
    languageCode = 'en-NG',
    signal?: AbortSignal,
  ) => performSend('', owner, { signal, greetingLanguage: languageCode }), [performSend]);

  const retryMessage = useCallback(async (messageID: string, owner: string): Promise<SendResult> => {
    const target = latest.current.find(message => message.id === messageID);
    if (!target || target.backendUserID !== owner) return { status: 'ignored' };
    if ((target.conversationID ?? 'original') !== selected.current) return { status: 'ignored' };

    if (target.role === 'user' && target.failed) {
      return performSend(target.text, owner, { replaceIDs: [target.id] });
    }

    if (target.role === 'padi' && target.partial) {
      let preceding: Message | undefined;
      for (const message of latest.current) {
        if (message.id === target.id) break;
        if (message.role === 'user' && message.conversationID === target.conversationID) preceding = message;
      }
      if (!preceding) return { status: 'ignored' };
      return performSend(preceding.text, owner, { replaceIDs: [preceding.id, target.id] });
    }

    return { status: 'ignored' };
  }, [performSend]);

  const rateResponse = useCallback(async (messageID: string, rating: ResponseRating) => {
    const message = latest.current.find(item => item.id === messageID);

    if (!message || message.role !== 'padi' || !message.backendChat || !message.backendUserID) {
      throw new Error('Only a signed-in PADI reply can receive feedback.');
    }

    const session = await readSession();

    if (!session || session.user.id !== message.backendUserID) {
      throw new Error('Sign in to rate this PADI reply.');
    }

    const started = epoch.current;
    await submitResponseFeedback(session.token, messageID, rating);

    const currentSession = await readSession();
    if (started !== epoch.current || currentSession?.token !== session.token) return;

    setMessages(prev => prev.map(item =>
      item.id === messageID && item.backendUserID === session.user.id
        ? { ...item, responseFeedback: rating }
        : item),
    );
  }, [setMessages]);

  return {
    messages,
    status,
    isThinking,
    sendError,
    send,
    sendWithResponse,
    sendStreamingText,
    greet,
    rateResponse,
    retryMessage,
    conversationID,
    historyFor,
    renameConversation,
    deleteConversation,
    selectConversation,
    newChat,
  };
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const value = useChatState();
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const value = useContext(ChatContext);
  if (!value) throw new Error('useChat must be used inside ChatProvider');
  return value;
}
