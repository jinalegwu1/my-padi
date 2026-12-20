import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PadiLogo } from '@/components/padi-logo';
import { AppHeader } from '@/components/chat/app-header';
import { BottomNav } from '@/components/chat/bottom-nav';
import { ChatBackground } from '@/components/chat/chat-background';
import { ChatSidebar } from '@/components/chat/chat-sidebar';
import { Composer } from '@/components/chat/composer';
import { MessageBubble } from '@/components/chat/message-bubble';
import { EmptyState } from '@/components/ui/empty-state';
import { fonts, spacing, useChatDesign, useColors, useType } from '@/constants/theme';
import { useChat } from '@/hooks/use-chat';
import { usePreferences } from '@/hooks/use-preferences';
import { useSignOut } from '@/hooks/use-sign-out';
import { useTranslation } from '@/hooks/use-translation';
import { syncAccountCountry } from '@/lib/account-country';
import { visibleChatMessages } from '@/lib/chat-context';
import { hasBackend } from '@/lib/config';
import { formatClock } from '@/lib/date';
import { readSession, type AppSession } from '@/lib/session';
import type { Message, ResponseRating } from '@/types';

const NAV_HEIGHT = 84;
const COLUMN_WIDTH = 430;

/**
 * The main conversation screen — the heart of PADI. Standard and Premium share
 * the same calm structure and diverge in the approved header, bubble, composer
 * and navigation treatments.
 */
export default function ConversationScreen() {
  const router = useRouter();
  const focused = useIsFocused();
  const colors = useColors('chat');
  const design = useChatDesign();
  const type = useType();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { t } = useTranslation();
  const { preferences } = usePreferences();
  const signOut = useSignOut();
  const {
    messages,
    status,
    isThinking,
    sendError,
    sendWithResponse,
    greet,
    rateResponse,
    retryMessage,
    conversationID,
    historyFor,
    selectConversation,
    newChat,
  } = useChat();

  const listRef = useRef<FlatList<Message>>(null);
  const [session, setSession] = useState<AppSession | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [signOutNotice, setSignOutNotice] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSavingID, setFeedbackSavingID] = useState<string | null>(null);
  const [retryingID, setRetryingID] = useState<string | null>(null);
  const [retriedDraft, setRetriedDraft] = useState<{ text: string; token: number } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const greetingAttempt = useRef<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setSessionLoading(true);
      readSession()
        .then(async (current) => {
          let countryError: string | null = null;
          if (current) {
            try {
              await syncAccountCountry(current, false, true);
            } catch {
              countryError = 'Your country preference could not sync yet. PADI will retry later.';
            }
          }
          if (active) {
            setSession(current);
            setSessionError(countryError);
          }
        })
        .catch(() => {
          if (active) {
            setSession(null);
            setSessionError('Session storage could not be read. Please reopen the app or sign in again.');
          }
        })
        .finally(() => {
          if (active) setSessionLoading(false);
        });
      return () => {
        active = false;
      };
    }, []),
  );

  useEffect(() => {
    setSidebarOpen(false);
    setFeedbackError(null);
    setRetryingID(null);
    setRetriedDraft(null);
  }, [session?.user.id]);

  useEffect(() => {
    setFeedbackError(null);
    setRetryingID(null);
    setRetriedDraft(null);
  }, [conversationID]);

  const visibleMessages = useMemo(
    () => (session ? visibleChatMessages(messages, session.user.id) : []),
    [messages, session],
  );

  const scrollToEnd = useCallback(() => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated: !preferences.reduceMotion });
    });
  }, [preferences.reduceMotion]);

  const handleSend = useCallback(
    async (text: string): Promise<boolean> => {
      const result = await sendWithResponse(text, session?.user.id);
      if (result.status === 'unauthorized') {
        setSession(null);
        router.push('/auth');
      }
      if (result.status === 'sent') scrollToEnd();
      return result.status === 'sent';
    },
    [router, scrollToEnd, sendWithResponse, session?.user.id],
  );

  const handleRetry = useCallback(
    async (messageID: string) => {
      if (!session || retryingID) return;
      const failed = messages.find((message) => message.id === messageID);
      let retryText = failed?.role === 'user' ? failed.text : '';
      if (!retryText && failed?.role === 'padi') {
        const index = messages.findIndex((message) => message.id === messageID);
        for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
          const candidate = messages[cursor];
          if (candidate.role === 'user' && candidate.conversationID === failed.conversationID) {
            retryText = candidate.text;
            break;
          }
        }
      }
      setFeedbackError(null);
      setRetryingID(messageID);
      try {
        const result = await retryMessage(messageID, session.user.id);
        if (result.status === 'unauthorized') {
          setSession(null);
          router.push('/auth');
        }
        if (result.status === 'sent') {
          scrollToEnd();
          if (retryText) setRetriedDraft({ text: retryText, token: Date.now() });
        }
      } finally {
        setRetryingID((current) => (current === messageID ? null : current));
      }
    },
    [messages, retryMessage, retryingID, router, scrollToEnd, session],
  );

  const handleFeedback = useCallback(
    async (messageID: string, rating: ResponseRating) => {
      setFeedbackError(null);
      setFeedbackSavingID(messageID);
      try {
        await rateResponse(messageID, rating);
      } catch (error) {
        setFeedbackError(
          error instanceof Error ? error.message : 'PADI could not save your feedback. Please try again.',
        );
      } finally {
        setFeedbackSavingID((current) => (current === messageID ? null : current));
      }
    },
    [rateResponse],
  );

  const handleSignOut = useCallback(async () => {
    const result = await signOut(session);
    if (!result.ok) {
      setSessionError(result.error ?? 'The saved session could not be cleared.');
      setSession(null);
      return;
    }
    setSession(null);
    setSignOutNotice(result.notice);
  }, [session, signOut]);

  useEffect(() => {
    if (!session) {
      greetingAttempt.current = null;
      return;
    }
    if (!focused) return;
    const checkIn = `${session.user.id}/${conversationID}`;
    if (status !== 'ready' || isThinking || greetingAttempt.current === checkIn) return;
    const history = visibleChatMessages(messages, session.user.id);
    if (history.some((message) => message.backendUserID === session.user.id || message.role === 'user')) return;
    greetingAttempt.current = checkIn;
    void greet(session.user.id, preferences.languageCode);
  }, [status, session, messages, conversationID, isThinking, greet, preferences.languageCode, focused]);

  const premium = design.premium;
  const headerTitle = premium ? 'PADI PREMIUM' : 'PADI';
  const headerSubtitle = premium
    ? 'Your private digital confidant'
    : 'Your personal digital best friend';

  const renderShell = (content: ReactNode, menuEnabled = false) => (
    <View style={[styles.root, { backgroundColor: design.background }]}>
      <ChatBackground />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={[styles.column, { maxWidth: COLUMN_WIDTH }]}>
          <AppHeader
            title={headerTitle}
            subtitle={headerSubtitle}
            rightAction={menuEnabled ? 'menu' : 'none'}
            rightAccessibilityLabel="Open PADI menu"
            rightExpanded={sidebarOpen}
            onRightPress={() => setSidebarOpen(true)}
          />
          {content}
        </View>
      </SafeAreaView>
      <BottomNav />
    </View>
  );

  if (status === 'loading') {
    return renderShell(
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.muted, fontSize: type.bodySmall }]}>
          {t('common.loading')}
        </Text>
      </View>,
    );
  }

  if (status === 'error') {
    return renderShell(
      <EmptyState
        icon="cloud-offline-outline"
        title={t('common.error')}
        message="Your conversation could not be read from this phone."
        actionTitle={t('common.retry')}
        onAction={() => router.replace('/(tabs)/chat')}
      />,
    );
  }

  if (sessionLoading) {
    return renderShell(
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>,
    );
  }

  if (!session) {
    return renderShell(
      <View style={styles.gate}>
        <PadiLogo size={86} />
        <Text
          accessibilityRole="header"
          style={[styles.gateTitle, { color: colors.text, fontSize: type.title * 1.25 }]}>
          Sign in to chat with PADI
        </Text>
        <Text style={[styles.gateMessage, { color: colors.muted, fontSize: type.body }]}>
          {sessionError ??
            signOutNotice ??
            (hasBackend
              ? 'Create an account or sign in with your phone number and password.'
              : 'Set EXPO_PUBLIC_API_URL to connect this app to the backend, then sign in.')}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/auth')}
          style={({ pressed }) => [
            styles.gateButton,
            { backgroundColor: colors.primary, opacity: pressed ? 0.82 : 1 },
          ]}>
          <Text style={{ fontFamily: fonts.semibold, color: colors.onPrimary }}>Continue to sign in</Text>
        </Pressable>
      </View>,
    );
  }

  const conversations = historyFor(session.user.id);
  const activeConversation = conversations.find((item) => item.id === conversationID);
  const firstUserText = visibleMessages.find((message) => message.role === 'user')?.text;
  const rawTitle = (activeConversation?.title || firstUserText || 'New conversation').replace(/\s+/g, ' ').trim();
  const shortTitle = rawTitle.length > 34 ? `${rawTitle.slice(0, 33).trimEnd()}…` : rawTitle;
  const identitySuffix = premium
    ? ' · Private'
    : activeConversation
      ? ` · ${formatClock(activeConversation.updatedAt)}`
      : '';
  const identityLabel = `${shortTitle}${identitySuffix}`.toUpperCase();

  const hasInlineFailure = visibleMessages.some(
    (message) => (message.failed || message.partial) && message.error,
  );
  const bannerError = feedbackError ?? (hasInlineFailure ? null : sendError);
  const navSpace = NAV_HEIGHT + insets.bottom;

  const emptyState = (
    <View style={styles.emptyState}>
      <PadiLogo size={74} opacity={0.92} />
      <Text
        accessibilityRole="header"
        style={[styles.emptyTitle, { color: design.empty.title, fontSize: 18 * preferences.textScale }]}>
        {premium ? 'What shall we explore?' : 'How can I help today?'}
      </Text>
      <Text
        style={[
          styles.emptyText,
          {
            color: design.empty.text,
            fontSize: 12.2 * preferences.textScale,
            lineHeight: 19 * preferences.textScale,
          },
        ]}>
        {premium
          ? 'Your private space for thoughtful conversation, clarity and a little gold-standard care.'
          : 'Ask anything, think out loud, or pick up where we left off.'}
      </Text>
    </View>
  );

  const sidebar = (
    <ChatSidebar
      visible={sidebarOpen}
      wide={width > 850}
      displayName={session.user.full_name || preferences.displayName}
      onClose={() => setSidebarOpen(false)}
      history={sidebarOpen ? conversations : []}
      selectedID={conversationID}
      onOpenChat={(id) => {
        setFeedbackError(null);
        selectConversation(id);
        setSidebarOpen(false);
      }}
      onNewChat={() => {
        setFeedbackError(null);
        newChat();
        setSidebarOpen(false);
      }}
      onOpenHistory={() => {
        setSidebarOpen(false);
        router.push('/(tabs)/history' as never);
      }}
      onSettings={() => {
        setSidebarOpen(false);
        router.push('/(tabs)/settings');
      }}
      onMemory={() => {
        setSidebarOpen(false);
        router.push('/memory');
      }}
      onDeviceActions={() => {
        setSidebarOpen(false);
        router.push('/device-actions');
      }}
      onReminders={() => {
        setSidebarOpen(false);
        router.push('/(tabs)/reminders');
      }}
      onWeather={() => {
        setSidebarOpen(false);
        router.push('/weather');
      }}
      onSignOut={() => {
        setSidebarOpen(false);
        void handleSignOut();
      }}
    />
  );

  return (
    <View style={[styles.root, { backgroundColor: design.background }]}>
      <ChatBackground />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={[styles.column, { maxWidth: COLUMN_WIDTH }]}>
          <AppHeader
            title={headerTitle}
            subtitle={headerSubtitle}
            rightAction="menu"
            rightAccessibilityLabel="Open PADI menu"
            rightExpanded={sidebarOpen}
            onRightPress={() => setSidebarOpen(true)}
          />

          <View style={styles.identityRow}>
            <View
              style={[
                styles.identityPill,
                {
                  backgroundColor: design.identityPill.background,
                  borderColor: design.identityPill.border,
                },
              ]}>
              <Text
                numberOfLines={1}
                style={{
                  color: design.identityPill.star,
                  fontSize: 10,
                  lineHeight: 12,
                }}>
                ✦
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.identityLabel,
                  { color: design.identityPill.text, fontSize: 8.9 * preferences.textScale },
                ]}>
                {identityLabel}
              </Text>
            </View>
          </View>

          <KeyboardAvoidingView
            style={styles.thread}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
            <FlatList
              accessibilityLabel="Conversation messages"
              ref={listRef}
              data={visibleMessages}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <MessageBubble
                  message={item}
                  author={item.role === 'user' ? t('chat.you') : t('chat.title')}
                  feedbackLabels={{
                    helpful: t('chat.feedback.helpful'),
                    not_helpful: t('chat.feedback.notHelpful'),
                    liked_humour: t('chat.feedback.likedHumour'),
                    unwanted_humour: t('chat.feedback.unwantedHumour'),
                  }}
                  feedbackSaving={feedbackSavingID === item.id}
                  onFeedback={handleFeedback}
                  onRetry={(id) => void handleRetry(id)}
                  retrying={retryingID === item.id}
                />
              )}
              ListEmptyComponent={emptyState}
              contentContainerStyle={[
                styles.list,
                visibleMessages.length === 0 && styles.listEmpty,
              ]}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={scrollToEnd}
            />

            {bannerError ? (
              <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
                {bannerError}
              </Text>
            ) : null}

            <View style={[styles.composerDock, { paddingBottom: navSpace }]}>
              <Composer
                key={conversationID}
                onSend={handleSend}
                placeholder={premium ? 'Write to PADI…' : t('chat.placeholder')}
                sendLabel={t('chat.send')}
                disabled={isThinking}
                clearDraft={retriedDraft}
              />
              {Platform.OS === 'web' && width > 520 ? (
                <Text style={[styles.keyboardHelp, { color: colors.muted, fontSize: type.micro }]}>
                  Enter to send · Shift + Enter for a new line
                </Text>
              ) : null}
            </View>
          </KeyboardAvoidingView>
        </View>
      </SafeAreaView>
      <BottomNav />
      {sidebar}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  column: { flex: 1, width: '100%', alignSelf: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  loadingText: { fontFamily: fonts.regular },
  identityRow: { alignItems: 'center', paddingTop: 12, paddingBottom: 10, paddingHorizontal: spacing.base },
  identityPill: {
    maxWidth: '92%',
    minHeight: 26,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  identityLabel: { fontFamily: fonts.semibold, letterSpacing: 0.78 },
  thread: { flex: 1, width: '100%' },
  list: { paddingHorizontal: spacing.base, paddingTop: 4, paddingBottom: spacing.base, gap: 24 },
  listEmpty: { flexGrow: 1, justifyContent: 'center' },
  emptyState: { alignItems: 'center', gap: 10, paddingHorizontal: spacing.xl, paddingBottom: 40 },
  emptyTitle: { fontFamily: fonts.heading, textAlign: 'center', letterSpacing: -0.2 },
  emptyText: { fontFamily: fonts.regular, textAlign: 'center', maxWidth: 310 },
  composerDock: { width: '100%' },
  keyboardHelp: { fontFamily: fonts.regular, textAlign: 'center', paddingBottom: 8 },
  error: { paddingHorizontal: spacing.base, paddingVertical: spacing.xs, fontFamily: fonts.medium, textAlign: 'center' },
  gate: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: spacing.lg },
  gateTitle: { fontFamily: fonts.heading, textAlign: 'center' },
  gateMessage: { fontFamily: fonts.regular, lineHeight: 25, textAlign: 'center', maxWidth: 416 },
  gateButton: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 24, borderRadius: 16 },
});
