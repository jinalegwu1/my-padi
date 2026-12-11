// Run against an Expo web build. Use Chromium's permission controls and fixture weather/chat replies.
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { chromium } = require('playwright-core');

const frontend = process.env.PADI_FRONTEND_URL || 'http://localhost:8081';
const screenshots = process.env.PADI_ONBOARDING_SCREENSHOTS;

async function check(browser, { viewport, outcome, signedIn }) {
  const context = await browser.newContext({
    viewport,
    reducedMotion: outcome === 'later' ? 'reduce' : 'no-preference',
    geolocation: { latitude: 6.52, longitude: 3.38 },
  });
  try {
    await context.grantPermissions(outcome === 'allow' ? ['geolocation'] : [], { origin: frontend });
    await context.addInitScript(signedIn => {
      if (signedIn) sessionStorage.setItem('padi.auth.session.v1', JSON.stringify({
        token: 'onboarding-browser-fixture', expires_at: new Date(Date.now() + 3600000).toISOString(),
        user: { id: 'browser-user', full_name: 'Browser User' },
      }));
      window.locationRequests = 0;
      const getPosition = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
      Object.defineProperty(navigator.geolocation, 'getCurrentPosition', {
        value(...args) {
          window.locationRequests++;
          return getPosition(...args);
        },
      });
    }, signedIn);
    const page = await context.newPage();
    const thread = page.getByLabel('Conversation messages');
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    let country = '';
    await page.route('**/v1/account/country', route => {
      if (route.request().method() === 'PATCH') country = route.request().postDataJSON().country_code;
      return route.fulfill({ json: { country_code: country } });
    });
    const openings = [];
    await page.route('**/v1/chat', route => {
      const request = route.request().postDataJSON();
      if (request.greeting) openings.push(request);
      const reply = request.greeting ? 'My padi, welcome!' : 'The cook has a point.';
      const result = { reply, memory_revision: 0 };
      if (!request.stream) return route.fulfill({ json: result });
      return route.fulfill({ contentType: 'text/event-stream',
        body: 'event: delta\ndata: ' + JSON.stringify({ text: reply }) + '\n\nevent: done\ndata: ' + JSON.stringify(result) + '\n\n' });
    });
    await page.route('**/api.open-meteo.com/**', route => route.fulfill({ json: {
      current: { temperature_2m: 28, apparent_temperature: 28, relative_humidity_2m: 85,
        wind_speed_10m: 3, precipitation: 0, uv_index: 1, weather_code: 1, is_day: 1, time: '2026-11-26T08:00' },
    } }));
    async function capture(screen) {
      if (!screenshots) return;
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({path: screenshots + '/' + viewport.width + '-' + screen + '.png'});
    }
    await page.goto(frontend);
    await page.waitForURL('**/onboarding/welcome');
    const start = page.getByRole('button', { name: 'Get Started', exact: true });
    await start.waitFor();
    await page.getByRole('heading', { name: 'Your everyday companion' }).waitFor();
    assert.equal(await page.getByRole('img', { name: 'PADI in a patterned headwrap' }).count(), viewport.width > 355 ? 1 : 0);
    await capture('welcome');
    await start.click();
    await page.waitForURL('**/onboarding/country');
    await page.getByRole('heading', { name: 'Select your country', exact: true }).waitFor();
    await capture('country');
    const search = page.getByRole('textbox', { name: 'Search countries' });
    await search.fill('no matching country');
    await page.getByText('No matching countries.').waitFor();
    await page.getByRole('button', { name: 'Clear search' }).click();
    await search.fill('niger');
    const nigeria = page.getByRole('button', { name: 'Nigeria', exact: true });
    assert.match(await nigeria.innerText(), /🇳🇬/);
    await nigeria.click();
    if (signedIn) {
      await page.waitForURL('**/chat');
      await thread.getByText('My padi, welcome!', { exact: true }).waitFor();
      assert.equal(openings.length, 1);
      assert.equal(openings[0].delivery, 'text');
    } else {
      await page.waitForURL(url => url.pathname === '/auth');
      await page.getByText('Welcome back', { exact: true }).waitFor();
      const submitted = [];
      await page.route('**/v1/auth/login', route => {
        submitted.push(route.request().postDataJSON());
        return route.fulfill({ status: 401, json: { error: 'invalid_credentials', message: 'The phone number or password is incorrect.' } });
      });
      await page.getByLabel('Phone number', { exact: true }).fill('08012345678');
      const password = page.getByLabel('Password', { exact: true });
      const signIn = page.getByRole('button', { name: 'Sign in', exact: true });
      await password.fill('abcde');
      await signIn.click();
      await page.getByText('Use a password with at least 6 characters.').waitFor();
      assert.equal(submitted.length, 0);
      await password.fill('padi06');
      await signIn.click();
      await page.getByText('The phone number or password is incorrect.').waitFor();
      assert.deepEqual(submitted, [{ phone_number: '+2348012345678', password: 'padi06' }]);
      await page.getByRole('button', { name: 'Forgot password?' }).click();
      await page.getByRole('heading', { name: 'Reset your password' }).waitFor();
      await page.getByLabel('Phone number', { exact: true }).fill('+234 801 234 5678');
      await page.getByLabel('Date of birth', { exact: true }).fill('1990-01-02');
      await page.getByLabel('New password', { exact: true }).fill('reset6');
      await page.getByLabel('Confirm password', { exact: true }).fill('reset6');
      const reset = page.getByRole('button', { name: 'Reset password', exact: true });
      let resetBody;
      await page.route('**/v1/auth/reset-password', route => {
        assert.equal(route.request().headers().authorization, undefined);
        resetBody = route.request().postDataJSON();
        return route.fulfill({ status: 204 });
      });
      await reset.click();
      await page.getByText('Your password has been reset. Sign in with your new password.').waitFor();
      assert.deepEqual(resetBody, { phone_number: '+2348012345678', date_of_birth: '1990-01-02', password: 'reset6' });
      assert.equal(await page.getByLabel('Password', { exact: true }).inputValue(), '');
      await page.goto(frontend + '/chat');
    }
    const toggle = page.getByRole('button', { name: 'Use my location' });
    await toggle.waitFor();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    const prefs = await page.evaluate(() => JSON.parse(localStorage.getItem('app:v1:preferences')));
    assert.equal(prefs.countryCode, 'NG');
    await toggle.click();
    assert.equal(await page.evaluate(() => window.locationRequests), 0);
    await capture('chat-location');
    if (outcome === 'later') {
      await page.getByRole('button', { name: 'Maybe later' }).click();
      assert.equal(await page.evaluate(() => window.locationRequests), 0);
    } else {
      await page.getByRole('button', { name: 'Allow location' }).click();
      assert.equal(await page.evaluate(() => window.locationRequests), 1);
      if (outcome === 'allow') await page.getByText('Good morning! It’s 28°C near you.').waitFor();
    }
    await toggle.waitFor({ state: 'hidden' });
    if (signedIn) {
      await thread.getByText('My padi, welcome!', { exact: true }).waitFor();
      await page.locator('textarea').fill('What about the plantain?');
      await page.locator('textarea').press('Enter');
      await thread.getByText('The cook has a point.', { exact: true }).waitFor();
    } else {
      await page.getByRole('button', { name: 'Continue to sign in' }).waitFor();
    }
    await page.reload();
    if (signedIn) await page.locator('textarea').waitFor();
    else await page.getByRole('button', { name: 'Continue to sign in' }).waitFor();
    assert.equal(await toggle.count(), 0);
    assert.equal(await page.evaluate(() => window.locationRequests), 0);
    assert.deepEqual(errors, []);
    console.log('PASS', viewport.width, 'px, location:', outcome, 'signed in:', signedIn);
  } finally { await context.close(); }
}

(async () => {
  if (screenshots) mkdirSync(screenshots, { recursive: true });
  const browser = await chromium.launch({
    ...(process.env.PADI_BROWSER_EXECUTABLE ? { executablePath: process.env.PADI_BROWSER_EXECUTABLE } : { channel: 'chrome' }),
    headless: true,
  });
  try {
    await check(browser, { viewport: { width: 390, height: 844 }, outcome: 'deny', signedIn: true });
    await check(browser, { viewport: { width: 1200, height: 850 }, outcome: 'allow', signedIn: true });
    await check(browser, { viewport: { width: 320, height: 568 }, outcome: 'later', signedIn: false });
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
