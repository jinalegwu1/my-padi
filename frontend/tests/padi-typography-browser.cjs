// Verifies PADI's Modern Luxury response typography and formatting in the real web app.
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { chromium } = require('playwright-core');

const frontend = process.env.PADI_FRONTEND_URL || 'http://localhost:8081';
const executablePath = process.env.PADI_BROWSER_EXECUTABLE ||
  ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find(existsSync);

const replies = {
  'How are you today?': 'I’m doing well, thanks! How about you?',
  'Explain why the sky looks blue in a long, clear explanation.': `## Why the sky looks blue

Sunlight looks white, but it is really a mix of many colours. When that light enters Earth’s atmosphere, it bumps into tiny gas molecules.

Blue light has a **shorter wavelength** than red light, so it is scattered much more strongly by those molecules. That scattered blue light reaches your eyes from every direction, which makes the sky look blue.

At sunset, sunlight travels through more atmosphere, so more blue light is scattered away before it reaches you. The remaining light looks warm and golden.`,
  'Give me a numbered list for a productive morning.': `Here is a simple morning routine:

1. **Drink water** and stretch for two minutes.
2. Pick **one important task** for the day.
3. Work on that task for 25 minutes before checking messages.`,
  'Teach me the water cycle with headings, a list, a quote, a table and a code block.': `# The water cycle

The water cycle moves water between the Earth and the atmosphere.

## Main stages

- **Evaporation:** the sun warms water and turns it into vapour.
- **Condensation:** vapour cools and forms clouds.
- **Precipitation:** water falls as rain, snow or hail.

> Water is always moving, even when it seems still.

| Stage | What happens |
| --- | --- |
| Evaporation | Water turns into vapour |
| Condensation | Vapour forms clouds |

\`\`\`text
ocean → vapour → clouds → rain → river → ocean
\`\`\`

In short, the cycle keeps freshwater moving and supports life on Earth.`,
};

const combos = [
  { presentation: 'standard', scheme: 'light' },
  { presentation: 'standard', scheme: 'dark' },
  { presentation: 'premium', scheme: 'light' },
  { presentation: 'premium', scheme: 'dark' },
];

const expected = {
  'standard-light': {
    body: 'rgb(44, 34, 34)',
    userBubble: 'rgb(92, 9, 26)',
    padiSurface: 'rgb(255, 253, 248)',
  },
  'standard-dark': {
    body: 'rgb(247, 238, 227)',
    userBubble: 'rgb(140, 26, 53)',
    padiSurface: 'rgb(37, 29, 28)',
  },
  'premium-light': {
    body: 'rgb(43, 32, 32)',
    userBubble: 'rgb(91, 10, 29)',
    padiSurface: 'rgb(255, 251, 242)',
  },
  'premium-dark': {
    body: 'rgb(246, 237, 224)',
    userBubble: 'rgb(91, 16, 37)',
    padiSurface: 'rgb(31, 24, 25)',
  },
};

async function leafStyle(page, text) {
  return page.evaluate((value) => {
    const leaves = [...document.querySelectorAll('*')].filter(node =>
      node.children.length === 0 && node.textContent?.trim() === value,
    );
    const element = leaves.at(-1);
    if (!element) return null;
    const style = getComputedStyle(element);
    let ancestor = element.parentElement;
    let quoteBorder = null;
    while (ancestor && ancestor !== document.body) {
      const current = getComputedStyle(ancestor);
      if (current.borderLeftWidth !== '0px') {
        quoteBorder = current.borderLeft;
        break;
      }
      ancestor = ancestor.parentElement;
    }
    return {
      fontFamily: style.fontFamily,
      fontSize: Number.parseFloat(style.fontSize),
      lineHeight: style.lineHeight === 'normal' ? null : Number.parseFloat(style.lineHeight),
      color: style.color,
      quoteBorder,
    };
  }, text);
}

async function surfaceOfText(page, text) {
  return page.evaluate((value) => {
    const leaves = [...document.querySelectorAll('*')].filter(node =>
      node.children.length === 0 && node.textContent?.trim() === value,
    );
    let element = leaves.at(-1);
    while (element && element !== document.body) {
      const style = getComputedStyle(element);
      if (style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.backgroundImage !== 'none') {
        return {
          backgroundColor: style.backgroundColor,
          backgroundImage: style.backgroundImage,
          border: style.border,
        };
      }
      element = element.parentElement;
    }
    return null;
  }, text);
}

async function counts(page) {
  return page.evaluate(() => ({
    cards: document.querySelectorAll('[data-testid="padi-response-card"]').length,
    bubbles: document.querySelectorAll('[data-testid="padi-response-bubble"]').length,
  }));
}

(async () => {
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
  try {
    for (const combo of combos) {
      const key = `${combo.presentation}-${combo.scheme}`;
      const context = await browser.newContext({ viewport: { width: 430, height: 932 } });
      await context.addInitScript(({ presentation, scheme }) => {
        sessionStorage.setItem('padi.auth.session.v1', JSON.stringify({
          token: `typography-${presentation}-${scheme}`,
          expires_at: '2099-01-01T00:00:00.000Z',
          user: { id: 'typography-user', full_name: 'Typography Tester' },
        }));
        localStorage.setItem('app:v1:preferences', JSON.stringify({
          onboarded: true,
          countryCode: 'NG',
          languageCode: 'en-NG',
          displayName: 'Typography Tester',
          appearance: scheme,
          responsePresentation: presentation,
          chatLocationPromptHandled: true,
          textScale: 1,
          reduceMotion: true,
          highContrast: false,
          notificationsEnabled: false,
          dailyCheckIn: false,
          checkInTime: '08:00',
        }));
        localStorage.setItem('app:v1:chat-messages', '[]');
      }, combo);

      const page = await context.newPage();
      page.setDefaultTimeout(30000);
      page.setDefaultNavigationTimeout(120000);
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));

      await page.route('**/v1/account/country', route => route.fulfill({ json: { country_code: 'NG' } }));
      await page.route('**/v1/account/entitlement', route => route.fulfill({ json: { entitlement: combo.presentation } }));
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
      await page.route('**/v1/chat', async route => {
        const request = route.request().postDataJSON();
        if (request.greeting) {
          return route.fulfill({ json: { reply: 'Good to see you.', memory_revision: 0 } });
        }
        const prompt = request.messages.at(-1)?.content;
        const reply = replies[prompt];
        assert.ok(reply, `Unexpected prompt: ${prompt}`);
        return route.fulfill({ json: { reply, memory_revision: 0 } });
      });

      await page.goto(frontend + '/chat');
      await page.getByText('Good to see you.', { exact: true }).last().waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.evaluate(() => document.fonts.check('16px DMSans_400Regular')), true);
      assert.equal(await page.evaluate(() => document.fonts.check('16px Manrope_700Bold')), true);

      const input = page.locator('textarea').first();
      const send = async (prompt, responseText) => {
        await input.fill(prompt);
        await input.press('Enter');
        await page.waitForFunction(() => document.querySelector('textarea')?.value === '');
        await page.getByText(responseText, { exact: true }).last().waitFor();
      };

      let previous = await counts(page);
      assert.equal(previous.cards, 0);
      assert.equal(previous.bubbles, 1, `${key}: greeting should be a short PADI bubble`);

      // 1. Short conversational question.
      await send('How are you today?', replies['How are you today?']);
      let current = await counts(page);
      assert.equal(current.cards, previous.cards, `${key}: short reply must not become a card`);
      assert.equal(current.bubbles, previous.bubbles + 1);
      const shortStyle = await leafStyle(page, 'I’m doing well, thanks! How about you?');
      assert.match(shortStyle.fontFamily, /DMSans_400Regular/, `${key}: short reply body font`);
      assert.ok(shortStyle.lineHeight / shortStyle.fontSize >= 1.5, `${key}: comfortable body line height`);
      assert.equal(shortStyle.color, expected[key].body);
      previous = current;

      // 2. Long explanation request.
      await send('Explain why the sky looks blue in a long, clear explanation.', 'Why the sky looks blue');
      current = await counts(page);
      if (combo.presentation === 'premium') {
        assert.equal(current.cards, previous.cards + 1, `${key}: long explanation uses a response card`);
      } else {
        assert.equal(current.cards, 0, `${key}: standard keeps a clean bubble`);
        assert.equal(current.bubbles, previous.bubbles + 1);
      }
      const heading = await leafStyle(page, 'Why the sky looks blue');
      assert.match(heading.fontFamily, /Manrope_700Bold/, `${key}: heading font`);
      const longBody = await leafStyle(page, 'Sunlight looks white, but it is really a mix of many colours. When that light enters Earth’s atmosphere, it bumps into tiny gas molecules.');
      assert.match(longBody.fontFamily, /DMSans_400Regular/, `${key}: long explanation body font`);
      assert.ok(longBody.lineHeight / longBody.fontSize >= 1.5, `${key}: long explanation line height`);
      const emphasis = await leafStyle(page, 'shorter wavelength');
      assert.match(emphasis.fontFamily, /DMSans_600SemiBold/, `${key}: emphasis font`);
      previous = current;

      // 3. Numbered-list request.
      await send('Give me a numbered list for a productive morning.', 'Here is a simple morning routine:');
      current = await counts(page);
      if (combo.presentation === 'premium') {
        assert.equal(current.cards, previous.cards + 1, `${key}: numbered list uses a response card`);
      } else {
        assert.equal(current.cards, 0);
        assert.equal(current.bubbles, previous.bubbles + 1);
      }
      const listBody = await leafStyle(page, 'and stretch for two minutes.');
      assert.match(listBody.fontFamily, /DMSans_400Regular/, `${key}: list body font`);
      const listNumber = await leafStyle(page, '1.');
      assert.match(listNumber.fontFamily, /DMSans_600SemiBold/, `${key}: list marker font`);
      const listEmphasis = await leafStyle(page, 'Drink water');
      assert.match(listEmphasis.fontFamily, /DMSans_600SemiBold/, `${key}: list emphasis font`);
      previous = current;

      // 4. Educational question with headings, list, quote, table and code.
      await send(
        'Teach me the water cycle with headings, a list, a quote, a table and a code block.',
        'The water cycle',
      );
      current = await counts(page);
      if (combo.presentation === 'premium') {
        assert.equal(current.cards, previous.cards + 1, `${key}: educational answer uses a response card`);
      } else {
        assert.equal(current.cards, 0);
        assert.equal(current.bubbles, previous.bubbles + 1);
      }
      const eduHeading = await leafStyle(page, 'The water cycle');
      assert.match(eduHeading.fontFamily, /Manrope_700Bold/, `${key}: educational heading font`);
      const eduBody = await leafStyle(page, 'The water cycle moves water between the Earth and the atmosphere.');
      assert.match(eduBody.fontFamily, /DMSans_400Regular/, `${key}: educational body font`);
      const bulletText = await leafStyle(page, 'the sun warms water and turns it into vapour.');
      assert.match(bulletText.fontFamily, /DMSans_400Regular/, `${key}: bullet body font`);
      const quote = await leafStyle(page, 'Water is always moving, even when it seems still.');
      assert.match(quote.fontFamily, /DMSans_400Regular/, `${key}: quote font`);
      assert.match(quote.quoteBorder, /3px solid/, `${key}: quote accent border`);
      const tableText = await leafStyle(page, 'Water turns into vapour');
      assert.match(tableText.fontFamily, /DMSans_400Regular/, `${key}: table cell font`);
      const code = await leafStyle(page, 'ocean → vapour → clouds → rain → river → ocean');
      assert.match(code.fontFamily, /mono/i, `${key}: code block font`);

      const card = await page.locator('[data-testid="padi-response-card"]').last().evaluate((element) => {
        const style = getComputedStyle(element);
        return { backgroundImage: style.backgroundImage, backgroundColor: style.backgroundColor };
      }).catch(() => null);
      if (combo.presentation === 'premium') {
        assert.ok(card, `${key}: premium card exists`);
        assert.match(card.backgroundImage, /linear-gradient/, `${key}: premium card gradient`);
        assert.ok(card.backgroundImage.includes(expected[key].padiSurface), `${key}: premium card surface tone`);
      }

      const userSurface = await surfaceOfText(page, 'How are you today?');
      assert.equal(userSurface.backgroundColor, expected[key].userBubble, `${key}: user bubble palette`);
      const padiSurface = await surfaceOfText(page, 'Good to see you.');
      if (combo.presentation === 'premium') {
        assert.match(padiSurface.backgroundImage, /linear-gradient/, `${key}: premium short reply gradient`);
      } else {
        assert.equal(padiSurface.backgroundColor, expected[key].padiSurface, `${key}: standard PADI bubble palette`);
      }

      assert.deepEqual(pageErrors, [], `${key}: no uncaught browser errors`);
      await page.screenshot({ path: `/tmp/padi-typography-${key}.png`, fullPage: false });
      console.log(`PASS: ${key} — short, long, numbered and educational replies use Modern Luxury typography.`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
