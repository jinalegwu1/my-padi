
import type { CheckInCue, Message } from '@/types';

/**
 * Check-in history only.
 * Greeting behaviour belongs to PADI's Python personality.
 */
export function nextCheckIn(
  messages: Message[],
  userID: string,
): CheckInCue {
  const recent = messages.filter(
    message =>
      message.backendUserID === userID &&
      message.backendChat &&
      message.role === 'padi' &&
      !message.pending,
  );

  const recentTopics = recent
    .slice(-60)
    .flatMap(message =>
      message.checkIn?.gist_seed
        ? [message.checkIn.gist_seed]
        : [],
    );

  return {
    gist_seed: '',
    recent_topics: recentTopics.slice(-8),
    recent_welcomes: [],
  };
}

/**
 * Greeting requests carry no fabricated user text.
 * The API greeting flag identifies the request.
 */
export function greetingRequest(): string {
  return '';
}
