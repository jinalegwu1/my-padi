const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTS } = require('./helpers/load-ts.cjs');

const history = loadTS('src/lib/history.ts', {
  '@/lib/date': {
    formatClock: (timestamp) => {
      const date = new Date(timestamp);
      return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    },
  },
});

function at(year, month, day, hour = 10, minute = 0) {
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}

test('conversations are grouped into Today, Yesterday and Previous newest first', () => {
  const now = at(2026, 12, 20, 12, 0);
  const conversations = [
    { id: 'old', updatedAt: at(2026, 12, 5) },
    { id: 'today-early', updatedAt: at(2026, 12, 20, 8) },
    { id: 'yesterday', updatedAt: at(2026, 12, 19, 23) },
    { id: 'today-late', updatedAt: at(2026, 12, 20, 11, 30) },
  ];

  const groups = history.groupConversationsByDay(conversations, now);
  assert.deepEqual(groups.today.map((item) => item.id), ['today-late', 'today-early']);
  assert.deepEqual(groups.yesterday.map((item) => item.id), ['yesterday']);
  assert.deepEqual(groups.previous.map((item) => item.id), ['old']);
});

test('history time labels use clock time today and compact dates for older conversations', () => {
  const now = at(2026, 12, 20, 12, 0);
  assert.equal(history.formatConversationTime(at(2026, 12, 20, 9, 41), now), '09:41');
  assert.equal(history.formatConversationTime(at(2026, 12, 19, 21, 15), now), '19 Dec');
  assert.equal(history.formatConversationTime(at(2026, 12, 5), now), '5 Dec');
  assert.equal(history.formatConversationTime(at(2025, 12, 5), now), '5 Dec 2025');
});
