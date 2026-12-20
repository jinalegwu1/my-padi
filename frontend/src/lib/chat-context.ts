
import type { ConversationMeta, ConversationSummary, Message } from '@/types';

/** Account-tagged replies may contain private recalled facts. */
export function visibleChatMessages(messages: Message[], userID: string) {
  return messages.filter(
    message => !message.backendUserID || message.backendUserID === userID,
  );
}

/**
 * Build conversation history using only real user and PADI messages.
 * No mock greetings, generated greeting prompts, or check-in seeds.
 */
export function chatContext(messages: Message[], userID: string) {
  const recent = messages
    .filter(
      message =>
        message.backendChat &&
        message.backendUserID === userID &&
        !message.pending,
    )
    .slice(-19);

  const memoryRevision = recent.at(-1)?.memoryRevision ?? 0;

  const eligible = recent.filter(
    message => (message.memoryRevision ?? 0) === memoryRevision,
  );

  return {
    memoryRevision,
    messages: eligible.map(message => ({
      role: message.role === 'padi' ? 'assistant' as const : 'user' as const,
      content: message.text,
    })).slice(-19),
  };
}

// Untagged authenticated messages from earlier releases share one history per account.
const originalConversation = 'original';

export function conversationMessages(messages: Message[], conversationID: string) {
  return messages.filter(
    message => (message.conversationID ?? originalConversation) === conversationID,
  );
}

function collapse(value: string) {
  return value.replace(/\s+/g, ' ').trim();
}

export function conversationHistory(
  messages: Message[],
  userID: string,
  meta: Record<string, ConversationMeta> = {},
): ConversationSummary[] {
  const history = new Map<
    string,
    {
      id: string;
      title: string;
      preview: string;
      updatedAt: number;
      messageCount: number;
      searchText: string;
      hasUserTitle: boolean;
    }
  >();

  for (const message of messages) {
    if (
      message.backendUserID !== userID ||
      !message.backendChat ||
      message.pending
    ) continue;

    const id = message.conversationID ?? originalConversation;
    const existing = history.get(id);
    const text = collapse(message.text);
    const useTitle =
      !existing ||
      (message.role === 'user' && !existing.hasUserTitle) ||
      (!existing.title && text.length > 0);
    const preview = message.role === 'user' ? `You: ${text}` : text;

    history.set(id, {
      id,
      title: useTitle ? text.slice(0, 70) : existing.title,
      preview: preview.slice(0, 90),
      hasUserTitle: message.role === 'user' || existing?.hasUserTitle === true,
      updatedAt: Math.max(existing?.updatedAt ?? 0, message.createdAt),
      messageCount: (existing?.messageCount ?? 0) + 1,
      searchText: `${existing?.searchText ?? ''} ${text}`.trim().toLowerCase(),
    });
  }

  return [...history.values()]
    .map((entry) => {
      const saved = meta[`${userID}:${entry.id}`];
      return {
        ...entry,
        title: saved?.title?.trim() || entry.title,
        deleted: saved?.deleted === true,
      };
    })
    .filter((entry) => !entry.deleted)
    .map(({ deleted: _deleted, ...entry }) => entry)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}
