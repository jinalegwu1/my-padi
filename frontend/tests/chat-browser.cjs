// Run with the isolated browser-session harness and controlled chat replies.
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { chromium } = require('playwright-core');

const session = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const frontend = process.env.PADI_FRONTEND_URL || 'http://localhost:8081';
const executablePath = process.env.PADI_BROWSER_EXECUTABLE ||
  ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find(existsSync);

(async () => {
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
  try {
    const context = await browser.newContext();
    await context.addInitScript(session => {
      sessionStorage.setItem('padi.auth.session.v1', JSON.stringify(session));
      localStorage.setItem('app:v1:preferences', JSON.stringify({
        onboarded: true, countryCode: 'NG', languageCode: 'en-NG', displayName: 'Keyboard verification',
        appearance: 'light', textScale: 1, reduceMotion: true, highContrast: false,
        notificationsEnabled: false, dailyCheckIn: false,
        checkInTime: '08:00',
      }));
      if (!localStorage.getItem('app:v1:chat-messages')) localStorage.setItem('app:v1:chat-messages', '[]');
    }, session);
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.setDefaultNavigationTimeout(120000);
    await page.route('**/v1/account/country', route => route.fulfill({ json: { country_code: 'NG' } }));
    await page.route('**/v1/account/entitlement', route => route.fulfill({ json: { entitlement: session.user.entitlement || 'standard' } }));
    await page.route('**/v1/memory', route => route.fulfill({ json: { enabled: true, revision: 0, items: [] } }));
    const checkInPreferences = {
      morning_enabled: false, morning_time: '08:00',
      afternoon_enabled: false, afternoon_time: '13:00',
      evening_enabled: false, evening_time: '20:00',
      timezone: 'UTC', quiet_hours_enabled: false,
      quiet_hours_start: '22:00', quiet_hours_end: '07:00',
    };
    await page.route('**/v1/check-ins/preferences', async route => {
      if (route.request().method() === 'PATCH') Object.assign(checkInPreferences, route.request().postDataJSON());
      return route.fulfill({ json: checkInPreferences });
    });
    const thread = page.getByLabel('Conversation messages');
    const sends = [];
    const openings = [];
    const turns = [];
    let hold = false, release, fail = false;
    await page.route('**/v1/chat', async route => {
      const request = route.request().postDataJSON();
      if (request.greeting) {
        openings.push({ language: request.language, messageCount: request.messages.length });
        return route.fulfill({ json: { reply: 'Check-in ' + openings.length, memory_revision: 0 } });
      }
      turns.push(request.messages);
      sends.push(request.messages.at(-1).content);
      if (hold) await new Promise(resolve => { release = resolve; });
      await route.fulfill({ status: fail ? 503 : 200, contentType: 'application/json', body: JSON.stringify(fail
        ? { error: 'controlled_test_failure', message: 'The test service is unavailable.' }
        : { reply: 'Keyboard test reply.', memory_revision: 0 }) });
    });
    await page.goto(frontend + '/chat');
    await thread.getByText('Check-in 1', { exact: true }).waitFor();
    const input = page.locator('textarea').first();
    await input.fill('Enter sends this message');
    await input.press('Enter');
    await page.waitForFunction(() => document.querySelector('textarea')?.value === '');
    assert.deepEqual(sends, ['Enter sends this message']);

    await input.fill('First line');
    await input.press('Shift+Enter');
    await input.pressSequentially('Second line');
    assert.equal(await input.inputValue(), 'First line\nSecond line');
    assert.equal(sends.length, 1);
    await input.press('Enter');
    await page.waitForFunction(() => document.querySelector('textarea')?.value === '');
    assert.equal(sends[1], 'First line\nSecond line');

    hold = true;
    await input.fill('Pending message');
    await input.press('Enter');
    while (!release) await new Promise(resolve => setTimeout(resolve, 20));
    await input.fill('Next draft');
    await input.press('Enter');
    assert.equal(sends.length, 3);
    hold = false; release();
    await page.waitForFunction(() => !JSON.parse(localStorage.getItem('app:v1:chat-messages') || '[]').some(message => message.pending));
    assert.equal(await input.inputValue(), 'Next draft');

    fail = true;
    await input.press('Enter');
    await page.getByRole('alert').filter({ hasText: 'The test service is unavailable.' }).waitFor();
    assert.equal(await input.inputValue(), 'Next draft');
    fail = false;
    const menu = () => page.getByRole('button', { name: 'Open PADI menu' }).click();
    await menu();
    await page.getByRole('button', { name: /New chat/ }).click();
    await thread.getByText('Check-in 2', { exact: true }).waitFor();
    assert.equal(openings.length, 2);
    assert.equal(openings[1].messageCount, 0, 'A fresh greeting must not forward the previous conversation.');
    assert.equal(openings[1].language, 'en-NG');
    assert.equal(await thread.getByText('Enter sends this message', {exact:true}).count(), 0);
    await page.reload();
    await thread.getByText('Check-in 3', { exact: true }).waitFor();
    await menu();
    await page.getByRole('button', { name: /Enter sends this message/ }).click();
    await thread.getByText('First line\nSecond line', { exact: true }).waitFor();
    await input.fill('Back in the original chat');
    await input.press('Enter');
    await page.waitForFunction(() => document.querySelector('textarea')?.value === '');
    assert.ok(turns.at(-1).some(m => m.content === 'Enter sends this message'));
    assert.ok(!turns.at(-1).some(m => m.content === 'Check-in 2'));
    console.log('PASS: fresh greetings, reopening history after reload and isolated thread context.');
    console.log('PASS: browser Enter sends once, Shift+Enter adds a line, and pending/failed sends preserve the draft.');
    await context.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
