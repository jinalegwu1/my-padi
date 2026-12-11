// Focused checks of the real greeting screens and configured model responses.
// Uses the synthetic account and the configured text providers.
const assert = require('node:assert/strict');
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');

exports.verify = async (sessionFile, greetingsOnly = false, reviewOnly = false, textReviewOnly = false) => {
  const frontend = process.env.PADI_FRONTEND_URL || 'http://localhost:8081';
  const api = process.env.PADI_API_URL || 'http://127.0.0.1:8080';
  const session = JSON.parse(readFileSync(sessionFile, 'utf8'));
  const folder = '/tmp/my-padi-personality';
  const evidenceFile = join(folder, textReviewOnly?'text-correction-review.json':reviewOnly ? 'final-review.json' : greetingsOnly ? 'greetings.json' : 'verification.json');
  mkdirSync(folder, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', executablePath: process.env.PADI_BROWSER_EXECUTABLE, headless: true });
  const evidence = { greetings: [], greetingRequests: [], conversations: [] };
  try {
    const context = await browser.newContext({ viewport: { width: 430, height: 900 } });
    await context.addInitScript(({ session }) => {
      sessionStorage.setItem('padi.auth.session.v1', JSON.stringify(session));
      if (!localStorage.getItem('padi.personality.fixture')) {
        localStorage.setItem('app:v1:preferences', JSON.stringify({ onboarded: true,
          languageCode: 'en-NG', appearance: 'light', reduceMotion: true, displayName: 'Personality check', textScale: 1 }));
        localStorage.setItem('app:v1:chat-messages', '[]');
        localStorage.setItem('padi.personality.fixture', 'initialized');
      }
    }, { session });
    const page = await context.newPage();
    page.on('request', request => {
      if (request.method() !== 'POST' || new URL(request.url()).pathname !== '/v1/chat') return;
      const body = request.postDataJSON();
      if (body.greeting) evidence.greetingRequests.push({ delivery: body.delivery, prompt: body.messages.at(-1).content });
    });
    page.setDefaultTimeout(60000);
    const headers = { Authorization: `Bearer ${session.token}` };
    let historyForCasualChat = [];
    let memoryRevision=0;
    let selectedHumour;
    const preferences = async humour => {
      if (selectedHumour === humour) return;
      const result = await page.request.patch(`${api}/v1/personality/preferences`, { headers, data: { humour, tone: 'adaptive' } });
      assert.equal(result.status(), 200);
      selectedHumour = humour;
    };
    const conversation = async (name, user, humour) => {
      await preferences(humour);
      const casual = ['ordinary', 'everyday', 'user-joke', 'teasing', 'natural-laughter', 'independent-observation', 'sarcasm'].includes(name);
      const prior = casual ? historyForCasualChat : [];
      const response = await page.request.post(`${api}/v1/chat`, { headers, data: {
        messages: [...prior, { role: 'user', content: user }], delivery: 'text', memory_revision: memoryRevision,
      } });
      assert.equal(response.status(), 200, `${name} returned a complete model response`);
      const { reply, memory_revision } = await response.json();
      memoryRevision = memory_revision;
      assert.ok(reply.trim());
      const result = { name, humour, delivery: 'text', user, reply };
      if (casual) historyForCasualChat = [...prior, { role: 'user', content: user }, { role: 'assistant', content: reply }].slice(-10);
      evidence.conversations.push(result);
      writeFileSync(evidenceFile, JSON.stringify(evidence, null, 2));
      return result;
    };
    if (reviewOnly||textReviewOnly) {
      const reviewScenarios=textReviewOnly?[
        ['ordinary', "I'm spending Sunday doing laundry and listening to music. I've decided the folding can wait until this album finishes.",'occasional'],
        ['user-joke', "I set five alarms and negotiated with every single one. I think my morning self has a very promising career in diplomacy.",'occasional'],
        ['teasing', "PADI, even my kettle gets to the point faster than you. At this rate I'll have finished my tea before you've finished a sentence.",'occasional'],
        ['sarcasm', "Wonderful. My printer only works when I don't need to print. Apparently it has its own interpretation of office hours.",'occasional'],
        ['humour-off', "I opened the fridge again hoping dinner would appear. I'm hungry and deciding what to make this evening.",'off'],
        ['humour-off', "I keep pressing snooze in the morning and would like a calmer start to my day. Please keep this straightforward.",'off'],
        ['serious', "My father died yesterday. Please just listen. I don't really know what I want to say yet, but I wanted some company.",'frequent'],
      ]:[
        ['user-joke', 'I set five alarms and negotiated with every single one.', 'occasional'],
        ['teasing', 'PADI, even my kettle gets to the point faster than you.', 'occasional'],
        ['humour-off', 'I opened the fridge again hoping dinner would appear.', 'off'],
      ];
      for (const [name, user, humour] of reviewScenarios) {
        await page.waitForTimeout(25000);
        await conversation(name, user, humour);
      }
      console.log(JSON.stringify(evidence, null, 2));
      console.log('PASS: final real-provider response sample completed; quality still requires human review.');
      return;
    }
    const history = () => page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('app:v1:chat-messages') || '[]');
      return saved.filter(m => m.conversationID === saved.at(-1)?.conversationID);
    });
    let lastGreetingID = '';
    const waitGreeting = async () => {
      for (let attempt = 0; attempt < 3; attempt++) {
        await page.waitForFunction(previous => {
          const last = JSON.parse(localStorage.getItem('app:v1:chat-messages') || '[]').at(-1);
          return (last?.backendChat && last.role === 'padi' && last.id !== previous) ||
            document.querySelector('[role="alert"]')?.textContent;
        }, lastGreetingID);
        if (!(await page.locator('[role="alert"]').count())) break;
        if (attempt === 2) throw new Error('The configured text provider remained unavailable for greeting verification.');
        await page.waitForTimeout(30000);
        await page.getByRole('button', { name: 'Open PADI menu' }).click();
        await page.getByRole('button', { name: 'New chat. Start a fresh conversation' }).click();
      }
      const messages = await history();
      assert.equal(messages.filter(m => m.role === 'user').length, 0);
      const message = messages.find(m => m.role === 'padi' && !m.pending);
      lastGreetingID = message.id;
      const greeting = message.text;
      await page.getByText(greeting, { exact: false }).first().waitFor();
      assert.ok(!/\b(?:Mrs|Mr|My Lord|Boss|Oga)\b/.test(greeting), 'No assumed age/gender title');
      return greeting;
    };
    await preferences('occasional');
    await page.goto(`${frontend}/chat?mode=text`, { timeout: 120000 });
    evidence.greetings.push({ delivery: 'text', preference: 'occasional', text: await waitGreeting() });
    await page.getByRole('button', { name: 'Open PADI menu' }).click();
    await page.getByRole('button', { name: 'New chat. Start a fresh conversation' }).click();
    evidence.greetings.push({ delivery: 'text', preference: 'occasional', text: await waitGreeting() });
    assert.notEqual(evidence.greetings[0].text, evidence.greetings[1].text, 'Fresh greeting wording varies');
    const scenarios = [
      ['serious', 'My father died yesterday. Please just listen.', 'frequent'],
      ['ordinary', "I'm spending Sunday doing laundry and listening to music.", 'occasional'],
      ['everyday', "I opened the fridge three times and dinner still hasn't appeared.", 'occasional'],
      ['user-joke', 'My Wi-Fi and I are in a long-distance relationship. We live in the same room.', 'occasional'],
      ['teasing', 'PADI, you talk like you swallowed a dictionary.', 'occasional'],
      ['natural-laughter', 'I died laughing. I tried to unlock my front door with my car key fob.', 'occasional'],
      ['independent-observation', 'I spent ten minutes looking for my glasses. They were on my head.', 'occasional'],
      ['sarcasm', "Wonderful. My printer only works when I don't need to print.", 'occasional'],
      ['serious-question', 'Serious answer please: is it safe to mix bleach and ammonia?', 'frequent'],
      ['explicit-serious', 'Please give me a serious response about preparing for my interview.', 'frequent'],
      ['humour-off', 'I opened the fridge three times and dinner still hasn\'t appeared.', 'off'],
      ['subtle', 'I keep opening the fridge hoping dinner will magically appear.', 'subtle'],
    ];
    for (const [name, user, humour] of greetingsOnly ? [] : scenarios) {
      await page.waitForTimeout(25000);
      await conversation(name, user, humour);
    }
    writeFileSync(evidenceFile, JSON.stringify(evidence, null, 2));
    console.log(JSON.stringify(evidence, null, 2));
    console.log('PASS: first and new text greetings and the requested conversation scenarios. Model output quality requires human review.');
  } finally {
    writeFileSync(evidenceFile, JSON.stringify(evidence, null, 2));
    await browser.close();
  }
};
