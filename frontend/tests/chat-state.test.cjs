const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { create, act } = require('react-test-renderer');
const { loadTS } = require('./helpers/load-ts.cjs');
const context = loadTS('src/lib/chat-context.ts', { './greeting': loadTS('src/lib/greeting.ts') });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };

async function fixture(initialMessages = []) {
  let session = { token: 'a-token', user: { id: 'a' } };
  const listeners = new Set();
  const calls = [];
  let backend = async () => ({ reply: 'Real reply 😊', memory_revision: 7 });
  const feedbackCalls = [];
  const api = {
    APIError: class extends Error {},
    sendChat: async (...args) => { calls.push(args); return backend(...args); },
    streamChat: async (...args) => {
      calls.push(args);
      const response = await backend(...args);
      args[4](response.reply);
      return response;
    },
    submitResponseFeedback: async (...args) => { feedbackCalls.push(args); },
  };
  let id = 0;
  const exported = loadTS('src/state/chat-context.tsx', {
    '@/data/mock-conversations': { WELCOME_MESSAGE: 'Welcome', nextId: prefix => `${prefix}-${++id}` },
    '@/hooks/use-persistent-state': { usePersistentState: () => { const [items, update] = React.useState(initialMessages); return [items, update, 'ready']; } },
    '@/lib/api': api, '@/lib/config': { hasBackend: true }, '@/lib/chat-context': context,
    '@/lib/greeting': loadTS('src/lib/greeting.ts'),
    '@/lib/session': {
      readSession: async () => session,
      subscribeSession: fn => { listeners.add(fn); return () => listeners.delete(fn); },
      clearSession: async () => { session = null; listeners.forEach(fn => fn()); },
    },
  });
  let text, root;
  function TextProbe() { text = exported.useChat(); return null; }
  await act(async () => { root = create(React.createElement(exported.ChatProvider, null, React.createElement(TextProbe))); });
  return {
    calls, feedbackCalls, api, get text() { return text; },
    backend: fn => { backend = fn; },
    switchAccount: async () => act(async () => { session = { token: 'b-token', user: { id: 'b' } }; listeners.forEach(fn => fn()); }),
    close: async () => act(async () => root.unmount()),
  };
}

test('streamed text follows the previous turn and its memory revision', async () => {
  const f = await fixture();
  try {
    await act(async () => { assert.equal(await f.text.send('Our project is PADI', 'a'), 'sent'); });
    const deltas = [];
    await act(async () => {
      const result = await f.text.sendStreamingText('What is our project?', 'a', new AbortController().signal, delta => deltas.push(delta));
      assert.equal(result.status, 'sent');
    });
    assert.deepEqual(deltas, ['Real reply 😊']);
    assert.deepEqual(f.calls[1][1], [
      { role: 'user', content: 'Our project is PADI' }, { role: 'assistant', content: 'Real reply 😊' },
      { role: 'user', content: 'What is our project?' },
    ]);
    assert.equal(f.calls[1][2], 7);
    assert.equal(f.text.messages.length, 4);
    assert.equal(f.text.messages[3].backendUserID, 'a');
  } finally { await f.close(); }
});

test('first text greeting uses real chat guidance without displaying a synthetic user turn', async () => {
  const f = await fixture();
  try {
    f.backend(async () => ({ reply: 'Hey! Good to see you. What has your day been up to?', memory_revision: 0 }));
    await act(async () => { assert.equal((await f.text.greet('a', 'fr-FR')).status, 'sent'); });
    assert.equal(f.calls[0][4], 'fr-FR');
    assert.ok(JSON.parse(f.calls[0][1][0].content.split('\n')[1]).gist_seed);
    assert.equal(f.text.messages.length, 1);
    assert.equal(f.text.messages[0].role, 'padi');
    assert.equal(f.text.messages[0].backendUserID, 'a');
    await act(async () => { await f.text.send('My day is going well.', 'a'); });
    assert.equal(f.calls[1][1][0].content, f.calls[0][1][0].content);
    assert.equal(f.calls[1][1][1].content, 'Hey! Good to see you. What has your day been up to?');
    assert.equal(f.calls[1][1].length, 3);
  } finally { await f.close(); }
});

test('fresh check-ins rotate public cues, isolate accounts, and reopen the exact conversation', async () => {
  const f = await fixture();
  const readCue = () => JSON.parse(f.calls.at(-1)[1].at(-1).content.split('\n')[1]);
  try {
    const firstID = f.text.conversationID;
    f.backend(async () => ({ reply: 'My padi! Welcome back.', memory_revision: 0 }));
    await act(async () => { await f.text.greet('a'); });
    const first = readCue();
    await act(async () => { await f.text.send('Private interview details', 'a'); });
    await act(async () => { f.text.newChat(); });
    assert.equal(f.text.messages.length, 0);
    await act(async () => { await f.text.greet('a'); });
    const second = readCue();
    assert.notEqual(second.gist_seed, first.gist_seed);
    assert.ok(second.recent_topics.includes(first.gist_seed));
    assert.ok(second.recent_welcomes.includes('my padi'));
    assert.equal(f.calls.at(-1)[1].length, 1);
    assert.doesNotMatch(JSON.stringify(second), /interview/i);
    assert.equal(f.text.historyFor('a').length, 2);
    await act(async () => { f.text.selectConversation(firstID); });
    assert.equal(f.text.messages.find(m => m.role === 'user').text, 'Private interview details');
    await act(async () => { await f.text.send('Continue', 'a'); });
    assert.ok(f.calls.at(-1)[1].some(m => m.content === 'Private interview details'));
    await f.switchAccount();
    await act(async () => { await f.text.greet('b'); });
    assert.deepEqual(readCue().recent_topics, []);
    assert.deepEqual(readCue().recent_welcomes, []);
    assert.equal(f.text.historyFor('b').length, 1);
  } finally { await f.close(); }
});

test('earlier unthreaded messages can be reopened after a fresh launch', async () => {
  const f = await fixture([{ id: 'old', role: 'user', text: 'My first message', backendChat: true,
    backendUserID: 'a', createdAt: 10 }]);
  try {
    assert.deepEqual(f.text.messages, []);
    const [previous] = f.text.historyFor('a');
    assert.equal(previous.title, 'My first message');
    await act(async () => { f.text.selectConversation(previous.id); });
    await act(async () => { await f.text.send('I am back', 'a'); });
    assert.equal(f.calls[0][1][0].content, 'My first message');
    assert.equal(f.text.historyFor('a').length, 1);
  } finally { await f.close(); }
});

test('switching threads while a request is pending cannot deliver the late reply into either chat', async () => {
  const f = await fixture();
  const held = deferred();
  try {
    f.backend(() => held.promise);
    let sending;
    await act(async () => { sending = f.text.send('Old turn', 'a'); });
    await act(async () => { f.text.newChat(); });
    f.backend(async () => ({ reply: 'New reply', memory_revision: 0 }));
    await act(async () => { await f.text.send('Fresh turn', 'a'); });
    await act(async () => { held.resolve({reply: 'Late old reply', memory_revision: 0}); await sending; });
    assert.deepEqual(f.text.messages.map(m => m.text), ['Fresh turn', 'New reply']);
    assert.equal(f.text.historyFor('a').length, 1);
  } finally { await f.close(); }
});

test('cancelled or stale greetings cannot appear in the next conversation', async () => {
  const f = await fixture();
  const pending = deferred();
  try {
    f.backend(() => pending.promise);
    const controller = new AbortController();
    let greeting;
    await act(async () => { greeting = f.text.greet('a', 'en-NG', controller.signal); });
    await act(async () => { controller.abort(); pending.resolve({ reply: 'Late greeting', memory_revision: 0 }); await greeting; });
    assert.equal(f.text.messages.length, 0);
    assert.equal(f.text.isThinking, false);
    await f.switchAccount();
    await act(async () => { assert.equal((await f.text.greet('a')).status, 'ignored'); });
    assert.equal(f.text.messages.length, 0);
  } finally { await f.close(); }
});

test('an incomplete streamed text reply stays visible and is excluded from future context', async () => {
  const f = await fixture();
  try {
    await act(async () => { await f.text.send('My project is PADI.', 'a'); });
    f.backend(async (_token, _messages, _revision, _signal, onText) => {
      onText('Part of the reply');
      throw new Error('Stream interrupted');
    });
    await act(async () => {
      const result = await f.text.sendStreamingText('Tell me more.', 'a', new AbortController().signal, () => {});
      assert.equal(result.status, 'failed');
    });
    const partial = f.text.messages.at(-1);
    assert.equal(partial.text, 'Part of the reply');
    assert.equal(partial.partial, true);
    assert.equal(partial.memoryRevision, 7);
    f.backend(async () => ({ reply: 'Another reply.', memory_revision: 7 }));
    await act(async () => { await f.text.send('Try again.', 'a'); });
    assert.deepEqual(f.calls.at(-1)[1].map(item => item.content), ['My project is PADI.', 'Real reply 😊', 'Try again.']);
  } finally { await f.close(); }
});

test('a text send returns the committed reply and its message ID', async () => {
  const f = await fixture();
  try {
    let result;
    await act(async () => { result = await f.text.sendWithResponse('Question', 'a'); });
    assert.equal(result.status, 'sent');
    assert.equal(result.reply, 'Real reply 😊');
    assert.equal(f.text.messages.at(-1).id, result.messageID);
    assert.equal(f.text.messages.at(-1).text, result.reply);
  } finally { await f.close(); }
});

test('a pending streamed reply blocks competing sends and cancellation removes both pending messages', async () => {
  const f = await fixture();
  const pending = deferred();
  f.backend(() => pending.promise);
  const controller = new AbortController();
  try {
    let sending;
    await act(async () => { sending = f.text.sendStreamingText('Question', 'a', controller.signal, () => {}); });
    await act(async () => { assert.equal(await f.text.send('Competing', 'a'), 'ignored'); });
    assert.equal(f.calls.length, 1);
    await act(async () => { controller.abort(); pending.resolve({ reply: 'Late private answer', memory_revision: 7 }); assert.equal((await sending).status, 'ignored'); });
    assert.equal(f.text.messages.length, 0);
    assert.equal(f.text.isThinking, false);
  } finally { await f.close(); }
});

test('stale expired response cannot sign out the next account or reuse old context', async () => {
  const f = await fixture();
  const pending = deferred();
  f.backend(() => pending.promise);
  try {
    let sending;
    await act(async () => { sending = f.text.send('A private question', 'a'); });
    await f.switchAccount();
    await act(async () => { pending.resolve(Promise.reject(Object.assign(new f.api.APIError('Expired'), { status: 401 }))); assert.equal(await sending, 'ignored'); });
    f.backend(async () => ({ reply: 'B reply', memory_revision: 0 }));
    await act(async () => { assert.equal(await f.text.send('B question', 'b'), 'sent'); });
    assert.equal(f.calls.at(-1)[0], 'b-token');
    assert.deepEqual(f.calls.at(-1)[1], [{ role: 'user', content: 'B question' }]);
  } finally { await f.close(); }
});

test('response feedback sends only a rating for the owning account and updates its reply', async () => {
  const f = await fixture();
  try {
    let replyID;
    await act(async () => { replyID = (await f.text.send('Hello', 'a')); });
    const messageID = f.text.messages.at(-1).id;
    await act(async () => { await f.text.rateResponse(messageID, 'liked_humour'); });
    assert.deepEqual(f.feedbackCalls, [['a-token', messageID, 'liked_humour']]);
    assert.equal(f.text.messages.at(-1).responseFeedback, 'liked_humour');
    await f.switchAccount();
    await assert.rejects(f.text.rateResponse(messageID, 'not_helpful'), /Sign in to rate/);
    assert.equal(f.feedbackCalls.length, 1);
    assert.equal(replyID, 'sent');
  } finally { await f.close(); }
});
