import { formatClock } from '@/lib/date';
import type { ConversationSummary } from '@/types';

const DAY_MS = 86_400_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** Splits real conversations into the approved Today / Yesterday / Previous groups. */
export function groupConversationsByDay(
  conversations: ConversationSummary[],
  now = Date.now(),
): { today: ConversationSummary[]; yesterday: ConversationSummary[]; previous: ConversationSummary[] } {
  const todayStart = startOfDay(now);
  const yesterdayStart = todayStart - DAY_MS;
  const groups: { today: ConversationSummary[]; yesterday: ConversationSummary[]; previous: ConversationSummary[] } = {
    today: [],
    yesterday: [],
    previous: [],
  };

  for (const conversation of conversations) {
    const day = startOfDay(conversation.updatedAt);
    if (day >= todayStart) groups.today.push(conversation);
    else if (day >= yesterdayStart) groups.yesterday.push(conversation);
    else groups.previous.push(conversation);
  }

  for (const list of [groups.today, groups.yesterday, groups.previous]) {
    list.sort((a, b) => b.updatedAt - a.updatedAt);
  }
  return groups;
}

/** Clock time for today; a compact date for older conversations. */
export function formatConversationTime(updatedAt: number, now = Date.now()): string {
  if (startOfDay(updatedAt) === startOfDay(now)) return formatClock(updatedAt);
  const date = new Date(updatedAt);
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return `${date.getDate()} ${MONTHS[date.getMonth()]}${sameYear ? '' : ` ${date.getFullYear()}`}`;
}
