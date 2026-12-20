// End-to-end acceptance checks for PADI's approved onboarding and authentication flow.
// Run against Expo web: node tests/onboarding-browser.cjs
const assert = require('node:assert/strict');
const { existsSync, mkdirSync } = require('node:fs');
const { chromium } = require('playwright-core');

const frontend = process.env.PADI_FRONTEND_URL || 'http://localhost:8081';
const screenshots = process.env.PADI_ONBOARDING_SCREENSHOTS;
const executablePath = process.env.PADI_BROWSER_EXECUTABLE ||
  ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find(existsSync);

const FOOTER = 'HONORING OUR ROOTS. BUILDING OUR FUTURE.';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
};

function session(token, id, fullName, entitlement = 'standard') {
  return {
    token,
    expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    user: { id, full_name: fullName, entitlement },
  };
}

async function json(route, body, status = 200) {
  return route.fulfill({
    status,
    headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    body: JSON.stringify(body),
  });
}

async function empty(route, status = 204) {
  return route.fulfill({ status, headers: CORS });
}

async function preflight(route) {
  if (route.request().method() !== 'OPTIONS') return false;
  await empty(route, 204);
  return true;
}

async function waitUntil(check, message = 'condition', timeout = 8000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`Timed out waiting for ${message}.`);
}

async function capture(page, name) {
  if (!screenshots) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${screenshots}/${name}.png`, fullPage: false });
}

async function backgroundColorOf(locator) {
  return locator.evaluate((element) => {
    let node = element;
    while (node && node !== document.documentElement) {
      const background = getComputedStyle(node).backgroundColor;
      if (background && background !== 'rgba(0, 0, 0, 0)') return background;
      node = node.parentElement;
    }
    return null;
  });
}

async function boxOf(locator) {
  const box = await locator.boundingBox();
  assert.ok(box, 'Expected a visible element with a bounding box.');
  return box;
}

function assertClose(actual, expected, tolerance, label) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: expected ${expected} ±${tolerance}, received ${actual}`,
  );
}

async function visibleWatermark(page) {
  return page.evaluate(() => {
    const images = [...document.querySelectorAll('img')].filter((image) => {
      const rect = image.getBoundingClientRect();
      return rect.width > 200 && rect.height > 200 && image.currentSrc.includes('padi-lion-transparent');
    });
    const image = images.sort((left, right) =>
      right.getBoundingClientRect().width - left.getBoundingClientRect().width)[0];
    if (!image) return null;
    const rect = image.getBoundingClientRect();
    let opacity = 1;
    let node = image;
    while (node && node !== document.documentElement) {
      const value = Number.parseFloat(getComputedStyle(node).opacity);
      if (Number.isFinite(value)) opacity *= value;
      node = node.parentElement;
    }
    return {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
      opacity,
    };
  });
}

async function assertEntryChrome(page, scheme, { headerLogo = false } = {}) {
  const light = scheme === 'light';
  const expectedBackground = light ? 'rgb(251, 249, 242)' : 'rgb(23, 18, 17)';
  const expectedHeading = light ? 'rgb(38, 31, 31)' : 'rgb(252, 250, 242)';
  const expectedFooter = light ? 'rgb(110, 99, 92)' : 'rgb(157, 144, 135)';
  const expectedAccent = light ? 'rgb(199, 158, 71)' : 'rgb(216, 180, 92)';

  const footer = page.getByText(FOOTER, { exact: true }).last();
  await footer.waitFor();
  assert.equal(await footer.evaluate((element) => getComputedStyle(element).color), expectedFooter);
  assertClose((await boxOf(footer)).y, 785, 1, `${scheme}: footer text y`);

  const footerLine = page.getByTestId('entry-footer-line').last();
  await footerLine.waitFor();
  assert.equal(
    await footerLine.evaluate((element) => getComputedStyle(element).backgroundColor),
    expectedAccent,
    `${scheme}: footer accent line colour`,
  );
  const footerLineBox = await boxOf(footerLine);
  assertClose(footerLineBox.width, 28, 1, `${scheme}: footer line width`);
  assertClose(footerLineBox.height, 1, 1, `${scheme}: footer line height`);
  assertClose(footerLineBox.y, 764, 1, `${scheme}: footer line y`);

  const heading = page.getByRole('heading').last();
  await heading.waitFor();
  assert.equal(await heading.evaluate((element) => getComputedStyle(element).textAlign), 'center');
  assert.equal(await heading.evaluate((element) => getComputedStyle(element).color), expectedHeading);
  assert.equal(await backgroundColorOf(heading), expectedBackground);
  if (headerLogo) {
    const logoBox = await boxOf(page.getByTestId('entry-header-logo').last().locator('img'));
    assertClose(logoBox.x, 157, 1, `${scheme}: header logo x`);
    assertClose(logoBox.y, 8, 1, `${scheme}: header logo y`);
    assertClose(logoBox.width, 76, 1, `${scheme}: header logo width`);
    assertClose(logoBox.height, 76, 1, `${scheme}: header logo height`);
  }
  const visibleLogos = await page.evaluate(() => [...document.querySelectorAll('img')].filter((image) => {
    const rect = image.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && image.currentSrc.includes('padi-lion-transparent');
  }).length);
  assert.ok(visibleLogos >= 2, `${scheme}: original PADI logo and watermark must both be visible`);

  const watermark = await visibleWatermark(page);
  assert.ok(watermark, `${scheme}: centred background watermark must be present`);
  assertClose(watermark.width, 304, 1, `${scheme}: watermark width`);
  assertClose(watermark.x + watermark.width / 2, 195, 1, `${scheme}: watermark horizontal centre`);
  assertClose(watermark.y + watermark.height / 2, 422, 2, `${scheme}: watermark vertical centre`);
  assert.ok(watermark.opacity > 0.02 && watermark.opacity < 0.2, `${scheme}: watermark opacity ${watermark.opacity}`);
}

/**
 * Install deterministic API fixtures. Tests can replace any handler to exercise
 * loading, validation, or backend error states while retaining CORS support.
 */
async function installApiMocks(page, options = {}) {
  const state = {
    country: options.country ?? '',
    entitlement: options.entitlement ?? 'standard',
    calls: { country: [], entitlement: [], register: [], login: [], reset: [], chat: [] },
    registerHandler: options.register || (async (route) =>
      json(route, session('register-token', 'new-user', 'Ada Obi', state.entitlement))),
    loginHandler: options.login || (async (route) =>
      json(route, session('login-token', 'returning-user', 'Chidi', state.entitlement))),
    resetHandler: options.reset || (async (route) => empty(route, 204)),
    chatHandler: options.chat || (async (route, body) =>
      json(route, { reply: body.greeting ? 'My padi, welcome!' : 'The cook has a point.', memory_revision: 0 })),
  };

  await page.route('**/v1/account/country', async (route) => {
    if (await preflight(route)) return;
    const request = route.request();
    const method = request.method();
    const body = method === 'PATCH' ? request.postDataJSON() : undefined;
    state.calls.country.push({ method, body, authorization: request.headers().authorization });
    if (method === 'PATCH' && (!body.only_if_missing || !state.country)) {
      state.country = body.country_code;
    }
    return json(route, { country_code: state.country });
  });

  await page.route('**/v1/account/entitlement', async (route) => {
    if (await preflight(route)) return;
    state.calls.entitlement.push({ authorization: route.request().headers().authorization });
    return json(route, { entitlement: state.entitlement });
  });

  await page.route('**/v1/auth/register', async (route) => {
    if (await preflight(route)) return;
    const body = route.request().postDataJSON();
    state.calls.register.push({ body, authorization: route.request().headers().authorization });
    return state.registerHandler(route, body, state);
  });

  await page.route('**/v1/auth/login', async (route) => {
    if (await preflight(route)) return;
    const body = route.request().postDataJSON();
    state.calls.login.push({ body, authorization: route.request().headers().authorization });
    return state.loginHandler(route, body, state);
  });

  await page.route('**/v1/auth/reset-password', async (route) => {
    if (await preflight(route)) return;
    const body = route.request().postDataJSON();
    state.calls.reset.push({ body, authorization: route.request().headers().authorization });
    return state.resetHandler(route, body, state);
  });

  await page.route('**/v1/chat', async (route) => {
    if (await preflight(route)) return;
    const body = route.request().postDataJSON();
    state.calls.chat.push({ body, authorization: route.request().headers().authorization });
    return state.chatHandler(route, body, state);
  });

  const checkInPreferences = {
    morning_enabled: false,
    morning_time: '08:00',
    afternoon_enabled: false,
    afternoon_time: '13:00',
    evening_enabled: false,
    evening_time: '20:00',
    timezone: 'UTC',
    quiet_hours_enabled: false,
    quiet_hours_start: '22:00',
    quiet_hours_end: '07:00',
  };
  await page.route('**/v1/check-ins/preferences', async (route) => {
    if (await preflight(route)) return;
    if (route.request().method() === 'PATCH') Object.assign(checkInPreferences, route.request().postDataJSON());
    return json(route, checkInPreferences);
  });

  await page.route('**/v1/memory', async (route) => {
    if (await preflight(route)) return;
    return json(route, { enabled: true, revision: 0, items: [] });
  });

  return state;
}

async function checkVisualDesign(browser) {
  for (const scheme of ['light', 'dark']) {
    const expectedBrandText = scheme === 'light' ? 'rgb(92, 9, 26)' : 'rgb(230, 195, 121)';
    const expectedLink = scheme === 'light' ? 'rgb(92, 9, 26)' : 'rgb(230, 195, 121)';
    const expectedInputBackground = scheme === 'light' ? 'rgb(255, 255, 255)' : 'rgb(36, 28, 27)';
    const expectedInputBorder = scheme === 'light' ? 'rgb(199, 158, 71)' : 'rgb(90, 71, 62)';
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      colorScheme: scheme,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await installApiMocks(page);

    try {
      await page.goto(frontend);
      await page.waitForURL('**/onboarding/welcome');

      const welcomeHeading = page.getByRole('heading', { name: /A good friend/ });
      await welcomeHeading.waitFor();
      await assertEntryChrome(page, scheme);
      assert.match(await page.locator('body').innerText(), /IDOMA\s+•\s+NIGERIA/);
      assert.match(await page.locator('body').innerText(), /YOUR PERSONAL DIGITAL BEST FRIEND/);
      assert.equal(
        await page.getByText(/IDOMA/).evaluate((element) => getComputedStyle(element).color),
        expectedBrandText,
        `${scheme}: welcome cultural identity contrast`,
      );
      assert.equal(
        await page.getByText('YOUR PERSONAL DIGITAL BEST FRIEND', { exact: true })
          .evaluate((element) => getComputedStyle(element).color),
        expectedBrandText,
        `${scheme}: welcome eyebrow contrast`,
      );

      const logo = page.getByAltText('PADI lion emblem', { exact: true });
      const logoBox = await boxOf(logo);
      assertClose(logoBox.width, 224, 1, `${scheme}: logo width`);
      assertClose(logoBox.height, 224, 1, `${scheme}: logo height`);
      assertClose(logoBox.x, 83, 1, `${scheme}: logo x`);
      assertClose(logoBox.y, 84, 1, `${scheme}: logo y`);

      const getStarted = page.getByRole('button', { name: 'Get started', exact: true });
      const signIn = page.getByRole('button', { name: 'I already have an account', exact: true });
      const primary = await boxOf(getStarted);
      const secondary = await boxOf(signIn);
      assertClose(primary.x, 28, 1, `${scheme}: primary button x`);
      assertClose(primary.width, 334, 1, `${scheme}: primary button width`);
      assertClose(primary.y, 582, 2, `${scheme}: primary button y`);
      assertClose(primary.height, 58, 1, `${scheme}: primary button height`);
      assertClose(secondary.y, 654, 2, `${scheme}: secondary button y`);
      assertClose(secondary.height, 54, 1, `${scheme}: secondary button height`);
      assert.equal(
        await getStarted.evaluate((element) => getComputedStyle(element).backgroundColor),
        scheme === 'light' ? 'rgb(92, 9, 26)' : 'rgb(140, 26, 53)',
      );
      assert.equal(
        await getStarted.evaluate((element) => getComputedStyle(element).borderColor),
        scheme === 'light' ? 'rgb(199, 158, 71)' : 'rgb(230, 195, 121)',
        `${scheme}: primary button border`,
      );
      assert.equal(
        await signIn.evaluate((element) => getComputedStyle(element).backgroundColor),
        scheme === 'light' ? 'rgb(242, 232, 214)' : 'rgb(36, 28, 27)',
        `${scheme}: secondary button background`,
      );
      assert.equal(
        await signIn.evaluate((element) => getComputedStyle(element).borderColor),
        expectedInputBorder,
        `${scheme}: secondary button border`,
      );
      assert.equal(
        await page.getByText('I already have an account', { exact: true })
          .evaluate((element) => getComputedStyle(element).color),
        expectedLink,
        `${scheme}: welcome sign-in action contrast`,
      );
      await capture(page, `${scheme}-01-welcome`);

      await getStarted.click();
      await page.waitForURL((url) => url.pathname === '/onboarding/country');
      await page.getByRole('heading', { name: /Where are you based/ }).waitFor();
      await assertEntryChrome(page, scheme, { headerLogo: true });
      assert.equal(
        await page.getByText('COUNTRY', { exact: true }).evaluate((element) => getComputedStyle(element).color),
        expectedBrandText,
        `${scheme}: country label contrast`,
      );
      assert.equal(
        await page.getByText('STEP 1 OF 2', { exact: true }).evaluate((element) => getComputedStyle(element).textAlign),
        'center',
      );
      const continueButton = page.getByRole('button', { name: 'Continue', exact: true });
      const continueBox = await boxOf(continueButton);
      assertClose(continueBox.x, 28, 1, `${scheme}: country continue x`);
      assertClose(continueBox.width, 334, 1, `${scheme}: country continue width`);
      assertClose(continueBox.y, 584, 2, `${scheme}: country continue y`);

      const selector = page.getByRole('button', { name: /^Nigeria, \+234$/ });
      const selectorBox = await boxOf(selector);
      assertClose(selectorBox.y, 392, 1, `${scheme}: country selector y`);
      assertClose(selectorBox.height, 76, 1, `${scheme}: country selector height`);
      assert.equal(
        await selector.evaluate((element) => getComputedStyle(element).backgroundColor),
        expectedInputBackground,
        `${scheme}: country selector background`,
      );
      assert.equal(
        await selector.evaluate((element) => getComputedStyle(element).borderColor),
        expectedInputBorder,
        `${scheme}: country selector border`,
      );
      await selector.click();
      await page.getByText('Choose your country', { exact: true }).waitFor();
      await page.getByRole('textbox', { name: 'Search countries' }).fill('Kenya');
      await page.getByRole('button', { name: 'Kenya', exact: true }).click();
      await page.getByRole('button', { name: /^Kenya, \+254$/ }).waitFor();
      await capture(page, `${scheme}-02-country`);
      await continueButton.click();
      await page.waitForURL((url) => url.pathname === '/auth');
      await page.getByRole('heading', { name: /Let’s get to know/ }).waitFor();
      await assertEntryChrome(page, scheme, { headerLogo: true });
      assert.equal(
        await page.getByText('FULL NAME', { exact: true }).evaluate((element) => getComputedStyle(element).color),
        expectedBrandText,
        `${scheme}: registration label contrast`,
      );
      assert.equal(
        await page.getByText('Show', { exact: true }).evaluate((element) => getComputedStyle(element).color),
        expectedLink,
        `${scheme}: password visibility action contrast`,
      );
      assert.equal(
        await page.getByText(/Already have an account\?/).evaluate((element) => getComputedStyle(element).color),
        expectedLink,
        `${scheme}: registration sign-in link contrast`,
      );
      await page.getByRole('button', { name: /^Kenya, \+254$/ }).click();
      await page.getByText('Choose country code', { exact: true }).waitFor();
      await page.getByRole('textbox', { name: 'Search countries' }).fill('Nigeria');
      await page.getByRole('button', { name: 'Nigeria', exact: true }).click();
      await page.getByRole('button', { name: /^Nigeria, \+234$/ }).waitFor();

      const fullNameShell = page.getByLabel('Full name', { exact: true }).locator('..');
      const fullNameShellBox = await boxOf(fullNameShell);
      assertClose(fullNameShellBox.y, 270, 1, `${scheme}: full name input y`);
      assertClose(fullNameShellBox.height, 46, 1, `${scheme}: full name input height`);
      assert.equal(
        await fullNameShell.evaluate((element) => getComputedStyle(element).borderColor),
        expectedInputBorder,
        `${scheme}: full name input border`,
      );

      const createAccount = page.getByRole('button', { name: 'Create account', exact: true });
      const createBox = await boxOf(createAccount);
      assertClose(createBox.x, 28, 1, `${scheme}: create account x`);
      assertClose(createBox.width, 334, 1, `${scheme}: create account width`);
      assertClose(createBox.y, 584, 2, `${scheme}: create account y`);
      await capture(page, `${scheme}-03-create-account`);

      await page.goto(frontend + '/auth?mode=login');
      await page.getByRole('heading', { name: /Good to see you/ }).waitFor();
      await assertEntryChrome(page, scheme, { headerLogo: true });
      assert.equal(
        await page.getByText('PHONE NUMBER', { exact: true }).evaluate((element) => getComputedStyle(element).color),
        expectedBrandText,
        `${scheme}: sign-in label contrast`,
      );
      assert.equal(
        await page.getByText('Forgot password?', { exact: true }).evaluate((element) => getComputedStyle(element).color),
        expectedLink,
        `${scheme}: forgot-password link contrast`,
      );
      assert.equal(
        await page.getByText(/New to PADI\?/).evaluate((element) => getComputedStyle(element).color),
        expectedLink,
        `${scheme}: create-account link contrast`,
      );
      const loginButton = page.getByRole('button', { name: 'Sign in', exact: true });
      const loginBox = await boxOf(loginButton);
      assertClose(loginBox.x, 28, 1, `${scheme}: sign in x`);
      assertClose(loginBox.width, 334, 1, `${scheme}: sign in width`);
      assertClose(loginBox.y, 584, 2, `${scheme}: sign in y`);
      assertClose(loginBox.height, 58, 1, `${scheme}: sign in height`);
      assert.equal(
        await loginButton.evaluate((element) => getComputedStyle(element).borderColor),
        scheme === 'light' ? 'rgb(199, 158, 71)' : 'rgb(230, 195, 121)',
        `${scheme}: sign in button border`,
      );
      const passwordShell = page.getByLabel('Password', { exact: true }).locator('..');
      const passwordShellBox = await boxOf(passwordShell);
      assertClose(passwordShellBox.y, 410, 1, `${scheme}: password input y`);
      assertClose(passwordShellBox.height, 54, 1, `${scheme}: password input height`);
      assert.equal(
        await passwordShell.evaluate((element) => getComputedStyle(element).borderColor),
        expectedInputBorder,
        `${scheme}: password input border`,
      );
      await capture(page, `${scheme}-04-sign-in`);
      assert.deepEqual(errors, []);
      console.log(`PASS visual design: ${scheme} welcome, country, create account and sign in`);
    } finally {
      await context.close();
    }
  }
}

async function checkRegistrationJourney(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const api = await installApiMocks(page, {
    chat: async (route, body) => json(route, {
      reply: body.greeting ? 'My padi, welcome!' : '## Morning plan\n\n- Wake up\n- Drink water',
      memory_revision: 0,
    }),
  });

  try {
    await page.goto(frontend);
    await page.waitForURL('**/onboarding/welcome');
    await page.getByRole('button', { name: 'Get started', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/onboarding/country');

    await page.getByRole('button', { name: /^Nigeria, \+234$/ }).click();
    await page.getByRole('textbox', { name: 'Search countries' }).fill('Ghana');
    await page.getByRole('button', { name: 'Ghana', exact: true }).click();
    await page.getByRole('button', { name: /^Ghana, \+233$/ }).waitFor();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/auth' && url.searchParams.get('mode') === 'register');
    await page.getByRole('heading', { name: /Let’s get to know/ }).waitFor();
    await page.getByRole('button', { name: /^Ghana, \+233$/ }).waitFor();

    const fullName = page.getByLabel('Full name', { exact: true });
    const dob = page.getByLabel('Date of birth', { exact: true });
    const phone = page.getByLabel('Phone number', { exact: true });
    const password = page.getByLabel('Password', { exact: true });
    const submit = page.getByRole('button', { name: 'Create account', exact: true });

    await submit.click();
    await page.getByRole('alert').filter({ hasText: 'Enter your full name.' }).waitFor();

    await fullName.fill('Ada Obi');
    await dob.fill('31/02/1990');
    await phone.fill('123');
    await password.fill('short');
    await submit.click();
    await page.getByRole('alert').filter({ hasText: 'Enter a valid date of birth' }).waitFor();

    await dob.fill('02/01/1990');
    await submit.click();
    await page.getByRole('alert').filter({ hasText: 'Enter a valid phone number for the selected country code.' }).waitFor();

    await phone.fill('0201234567');
    await submit.click();
    await page.getByRole('alert').filter({ hasText: 'Use a password with at least 8 characters.' }).waitFor();
    assert.equal(api.calls.register.length, 0);

    await password.fill('padi-pass8');
    api.registerHandler = async (route) => json(route, {
      error: 'account_exists',
      message: 'An account already uses this phone number. Sign in instead.',
    }, 409);
    await submit.click();
    await page.getByRole('alert').filter({ hasText: 'An account already uses this phone number. Sign in instead.' }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/auth');

    let registerStarted = false;
    let releaseRegister;
    api.registerHandler = async (route) => {
      registerStarted = true;
      await new Promise((resolve) => { releaseRegister = resolve; });
      return json(route, session('register-token', 'new-user', 'Ada Obi', 'standard'));
    };
    await submit.click();
    await waitUntil(() => registerStarted, 'registration request');
    const createBusy = await submit.evaluate((element) =>
      element.getAttribute('aria-busy') === 'true' ||
      element.getAttribute('aria-disabled') === 'true' ||
      element.disabled,
    );
    assert.equal(createBusy, true, 'Create account should show a busy state while registering.');
    releaseRegister();
    await page.waitForURL((url) => url.pathname === '/chat');

    assert.deepEqual(api.calls.register.at(-1).body, {
      full_name: 'Ada Obi',
      date_of_birth: '1990-01-02',
      phone_number: '+233201234567',
      password: 'padi-pass8',
    });
    assert.deepEqual(
      api.calls.country.map(({ method, body }) => ({ method, body })),
      [{ method: 'PATCH', body: { country_code: 'GH', only_if_missing: false } }],
    );
    assert.equal(api.calls.country[0].authorization, 'Bearer register-token');
    assert.equal(api.calls.entitlement.at(-1).authorization, 'Bearer register-token');

    const thread = page.getByLabel('Conversation messages');
    await thread.getByText('My padi, welcome!', { exact: true }).waitFor();
    const preferences = await page.evaluate(() => JSON.parse(localStorage.getItem('app:v1:preferences')));
    const storedSession = await page.evaluate(() => JSON.parse(sessionStorage.getItem('padi.auth.session.v1')));
    assert.equal(preferences.countryCode, 'GH');
    assert.equal(preferences.responsePresentation, 'standard');
    assert.equal(preferences.onboarded, true);
    assert.equal(storedSession.user.entitlement, 'standard');

    await page.locator('textarea').first().fill('Give me a morning plan.');
    await page.locator('textarea').first().press('Enter');
    await thread.getByText('Morning plan', { exact: true }).waitFor();
    assert.equal(await page.locator('[data-testid="padi-response-card"]').count(), 0);
    assert.ok(await page.locator('[data-testid="padi-response-bubble"]').count() >= 2);
    assert.deepEqual(errors, []);
    console.log('PASS registration journey: Welcome -> Country -> Create Account -> Standard PADI');
  } finally {
    await context.close();
  }
}

async function checkReturningSignIn(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
  await context.addInitScript(() => {
    localStorage.setItem('app:v1:preferences', JSON.stringify({
      onboarded: true,
      countryCode: 'NG',
      countryOwner: 'returning-user',
      countrySyncPending: false,
      responsePresentation: 'standard',
    }));
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const api = await installApiMocks(page, {
    country: 'KE',
    entitlement: 'premium',
    chat: async (route, body) => json(route, {
      reply: body.greeting ? 'Welcome back to PADI.' : '## Premium morning plan\n\n- Wake up\n- Drink water',
      memory_revision: 0,
    }),
  });

  try {
    await page.goto(frontend);
    await page.waitForURL('**/onboarding/welcome');
    await page.getByRole('button', { name: 'I already have an account', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/auth');
    await page.getByRole('heading', { name: /Good to see you/ }).waitFor();

    const phone = page.getByLabel('Phone number', { exact: true });
    const password = page.getByLabel('Password', { exact: true });
    const submit = page.getByRole('button', { name: 'Sign in', exact: true });

    await submit.click();
    await page.getByRole('alert').filter({ hasText: 'Enter your phone number.' }).waitFor();
    await phone.fill('123');
    await password.fill('abcdef');
    await submit.click();
    await page.getByRole('alert').filter({ hasText: 'Enter a valid phone number for the selected country code.' }).waitFor();
    await phone.fill('08012345678');
    await password.fill('abc');
    await submit.click();
    await page.getByRole('alert').filter({ hasText: 'Use a password with at least 6 characters.' }).waitFor();
    assert.equal(api.calls.login.length, 0);

    api.loginHandler = async (route) => json(route, {
      error: 'invalid_credentials',
      message: 'The phone number or password is incorrect.',
    }, 401);
    await password.fill('wrong6');
    await submit.click();
    await page.getByRole('alert').filter({ hasText: 'The phone number or password is incorrect.' }).waitFor();
    assert.equal(api.calls.login.length, 1);
    assert.equal(new URL(page.url()).pathname, '/auth');

    let loginStarted = false;
    let releaseLogin;
    api.loginHandler = async (route) => {
      loginStarted = true;
      await new Promise((resolve) => { releaseLogin = resolve; });
      // Deliberately stale login payload: the entitlement endpoint must be authoritative.
      return json(route, session('login-token', 'returning-user', 'Chidi', 'standard'));
    };
    await password.fill('right6');
    await submit.click();
    await waitUntil(() => loginStarted, 'sign-in request');
    const loginBusy = await submit.evaluate((element) =>
      element.getAttribute('aria-busy') === 'true' ||
      element.getAttribute('aria-disabled') === 'true' ||
      element.disabled,
    );
    assert.equal(loginBusy, true, 'Sign in should show a busy state while authenticating.');
    releaseLogin();
    await page.waitForURL((url) => url.pathname === '/chat');

    assert.deepEqual(api.calls.login.at(-1).body, {
      phone_number: '+2348012345678',
      password: 'right6',
    });
    assert.ok(api.calls.country.length >= 1);
    assert.ok(api.calls.country.every(({ method }) => method === 'GET'), 'Returning sign-in must not PATCH over the server country.');
    assert.ok(api.calls.entitlement.length >= 1);
    assert.equal(api.calls.entitlement.at(-1).authorization, 'Bearer login-token');

    const thread = page.getByLabel('Conversation messages');
    await thread.getByText('Welcome back to PADI.', { exact: true }).waitFor();
    const preferences = await page.evaluate(() => JSON.parse(localStorage.getItem('app:v1:preferences')));
    const storedSession = await page.evaluate(() => JSON.parse(sessionStorage.getItem('padi.auth.session.v1')));
    assert.equal(preferences.countryCode, 'KE');
    assert.equal(preferences.responsePresentation, 'premium');
    assert.equal(preferences.countryOwner, 'returning-user');
    assert.equal(storedSession.user.entitlement, 'premium');

    await page.locator('textarea').first().fill('Give me a premium morning plan.');
    await page.locator('textarea').first().press('Enter');
    await thread.getByText('Premium morning plan', { exact: true }).waitFor();
    assert.equal(await page.locator('[data-testid="padi-response-card"]').count(), 1);
    assert.deepEqual(errors, []);
    console.log('PASS returning user: Welcome -> Sign In -> Premium PADI, server country preserved');
  } finally {
    await context.close();
  }
}

async function checkPasswordRecovery(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const api = await installApiMocks(page);

  try {
    await page.goto(frontend);
    await page.waitForURL('**/onboarding/welcome');
    await page.getByRole('button', { name: 'I already have an account', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/auth');
    await page.getByRole('button', { name: 'Forgot password?', exact: true }).click();
    await page.getByRole('heading', { name: 'Forgot your password?' }).waitFor();

    const phone = page.getByLabel('Phone number', { exact: true });
    const dob = page.getByLabel('Date of birth', { exact: true });
    const continueButton = page.getByRole('button', { name: 'Continue', exact: true });
    const alert = () => page.getByRole('alert').last();

    await continueButton.click();
    await alert().filter({ hasText: 'Enter your phone number.' }).waitFor();
    await phone.fill('08012345678');
    await dob.fill('31/02/1990');
    await continueButton.click();
    await alert().filter({ hasText: 'Enter a valid date of birth in DD/MM/YYYY format.' }).waitFor();

    await dob.fill('02/01/1990');
    await continueButton.click();
    await page.getByRole('heading', { name: /Choose a new password/ }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/auth');

    const newPassword = page.getByLabel('New password', { exact: true });
    const confirmPassword = page.getByLabel('Confirm password', { exact: true });
    const resetButton = page.getByRole('button', { name: 'Reset password', exact: true });
    await resetButton.click();
    await alert().filter({ hasText: 'Enter your password.' }).waitFor();
    await newPassword.fill('short');
    await confirmPassword.fill('short');
    await resetButton.click();
    await alert().filter({ hasText: 'Use a password with at least 8 characters.' }).waitFor();
    await newPassword.fill('reset-pass8');
    await confirmPassword.fill('different8');
    await resetButton.click();
    await alert().filter({ hasText: 'Your passwords do not match.' }).waitFor();
    assert.equal(api.calls.reset.length, 0);

    api.resetHandler = async (route) => json(route, {
      error: 'recovery_mismatch',
      message: 'Check the phone number and date of birth you used to register.',
    }, 401);
    await confirmPassword.fill('reset-pass8');
    await resetButton.click();
    await alert().filter({ hasText: 'Check the phone number and date of birth you used to register.' }).waitFor();
    assert.equal(api.calls.reset.length, 1);
    assert.equal(api.calls.reset[0].authorization, undefined);

    let resetStarted = false;
    let releaseReset;
    api.resetHandler = async (route) => {
      resetStarted = true;
      await new Promise((resolve) => { releaseReset = resolve; });
      return empty(route, 204);
    };
    await resetButton.click();
    await waitUntil(() => resetStarted, 'password reset request');
    const resetBusy = await resetButton.evaluate((element) =>
      element.getAttribute('aria-busy') === 'true' ||
      element.getAttribute('aria-disabled') === 'true' ||
      element.disabled,
    );
    assert.equal(resetBusy, true, 'Reset password should show a busy state while saving.');
    releaseReset();
    await page.getByRole('heading', { name: 'You’re all set.' }).waitFor();
    assert.deepEqual(api.calls.reset.at(-1).body, {
      phone_number: '+2348012345678',
      date_of_birth: '1990-01-02',
      password: 'reset-pass8',
    });
    assert.equal(api.calls.reset.at(-1).authorization, undefined);

    await page.getByRole('button', { name: 'Back to sign in', exact: true }).last().click();
    await page.getByRole('heading', { name: /Good to see you/ }).waitFor();
    await page.getByText('Your password has been reset. Sign in with your new password.').waitFor();
    assert.equal(await page.getByLabel('Password', { exact: true }).inputValue(), '');
    assert.deepEqual(errors, []);
    console.log('PASS password recovery: phone + date of birth -> new password -> sign in');
  } finally {
    await context.close();
  }
}

(async () => {
  if (screenshots) mkdirSync(screenshots, { recursive: true });
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
  try {
    await checkVisualDesign(browser);
    await checkRegistrationJourney(browser);
    await checkReturningSignIn(browser);
    await checkPasswordRecovery(browser);
    console.log('PASS all onboarding, authentication, recovery, entitlement and main-app browser checks.');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
