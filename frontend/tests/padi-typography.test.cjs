const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTS } = require('./helpers/load-ts.cjs');

const preferences = {
  appearance: 'light',
  textScale: 1,
  highContrast: false,
  responsePresentation: 'standard',
};

const theme = loadTS('src/constants/theme.ts', {
  'react-native': {
    Platform: { select: options => options.web ?? options.default },
    useColorScheme: () => 'light',
  },
  '@/hooks/use-preferences': {
    usePreferences: () => ({ preferences }),
  },
});

const { isStructuredResponse } = loadTS('src/lib/padi-format.ts');

function relativeLuminance(hex) {
  const channels = hex.slice(1).match(/../g)
    .map((value) => Number.parseInt(value, 16) / 255)
    .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground, background) {
  const foregroundLuminance = relativeLuminance(foreground);
  const backgroundLuminance = relativeLuminance(background);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

test('approved Modern Luxury font tokens are the single typography source', () => {
  assert.equal(theme.fonts.heading, 'Manrope_700Bold');
  assert.equal(theme.fonts.regular, 'DMSans_400Regular');
  assert.equal(theme.fonts.semibold, 'DMSans_600SemiBold');
  assert.equal(theme.fonts.italic, 'DMSans_400Regular_Italic');
  assert.equal(theme.fonts.serif, 'Manrope_700Bold');

  const type = theme.useType();
  assert.ok(type.lineHeightRelaxed(type.body) > type.lineHeight(type.body));
  assert.ok(type.lineHeightTight(type.heading) < type.lineHeight(type.heading));
});

test('standard and premium chat palettes resolve for light and dark modes', () => {
  preferences.appearance = 'light';
  preferences.responsePresentation = 'standard';
  assert.equal(theme.useColors('chat').background, '#fbf9f2');
  assert.equal(theme.usePadiPresentation().premium, false);

  preferences.responsePresentation = 'premium';
  const premiumLight = theme.useColors('chat');
  assert.equal(premiumLight.background, '#FAF4E9');
  assert.equal(premiumLight.padiBubble, '#FFFBF2');
  assert.equal(premiumLight.gold, '#B78A3F');
  assert.equal(premiumLight.burgundy, '#59091C');
  assert.equal(theme.usePadiPresentation().premium, true);

  preferences.appearance = 'dark';
  const premiumDark = theme.useColors('chat');
  assert.equal(premiumDark.background, '#0F0C0C');
  assert.equal(premiumDark.padiBubble, '#1F1819');
  assert.equal(premiumDark.gold, '#D9B96F');
  assert.equal(theme.usePadiPresentation().premium, true);

  preferences.appearance = 'light';
  preferences.responsePresentation = 'standard';
});

test('approved chat design tokens resolve for all four Standard and Premium combinations', () => {
  preferences.highContrast = false;

  preferences.appearance = 'light';
  preferences.responsePresentation = 'standard';
  const standardLight = theme.useChatDesign();
  assert.equal(standardLight.premium, false);
  assert.equal(standardLight.background, '#fbf9f2');
  assert.equal(standardLight.header.title, '#261f1f');
  assert.equal(standardLight.userBubble.background, '#5c091a');
  assert.equal(standardLight.padi.background, '#fffdf8');
  assert.equal(standardLight.padi.gradient, null);
  assert.equal(standardLight.composer.surface, '#fffdf8');
  assert.equal(standardLight.nav.activePill, '#5c091a');
  assert.equal(standardLight.card.background, '#fffdf8');
  assert.equal(standardLight.membership.bannerBorder, '#c79e47');

  preferences.appearance = 'dark';
  const standardDark = theme.useChatDesign();
  assert.equal(standardDark.background, '#171211');
  assert.equal(standardDark.header.title, '#fcf8ef');
  assert.equal(standardDark.userBubble.background, '#8c1a35');
  assert.equal(standardDark.padi.background, '#251d1c');
  assert.equal(standardDark.composer.surface, '#211918');
  assert.equal(standardDark.nav.activePill, '#8c1a35');
  assert.equal(standardDark.card.background, '#231c1b');
  assert.equal(standardDark.membership.bannerBorder, '#d8b45c');

  preferences.appearance = 'light';
  preferences.responsePresentation = 'premium';
  const premiumLight = theme.useChatDesign();
  assert.equal(premiumLight.premium, true);
  assert.equal(premiumLight.background, '#faf4e9');
  assert.deepEqual(premiumLight.header.gradient, ['#2e050e', '#681026', '#59091c']);
  assert.equal(premiumLight.header.title, '#fff9ee');
  assert.equal(premiumLight.userBubble.background, '#5b0a1d');
  assert.equal(premiumLight.padi.background, '#fffbf2');
  assert.deepEqual(premiumLight.padi.gradient, ['#fffbf2', '#f8eedc']);
  assert.equal(premiumLight.composer.surface, '#fffbf2');
  assert.equal(premiumLight.nav.activePill, '#6f1129');
  assert.equal(premiumLight.card.border, '#d8b46d');
  assert.equal(premiumLight.membership.cardBorder, '#ead29d');

  preferences.appearance = 'dark';
  const premiumDark = theme.useChatDesign();
  assert.equal(premiumDark.background, '#0f0c0c');
  assert.deepEqual(premiumDark.header.gradient, ['#150b0d', '#4e0d20', '#7b1430']);
  assert.equal(premiumDark.header.title, '#fff9ee');
  assert.equal(premiumDark.userBubble.background, '#5b1025');
  assert.equal(premiumDark.padi.background, '#1f1819');
  assert.deepEqual(premiumDark.padi.gradient, ['#1f1819', '#251c1d']);
  assert.equal(premiumDark.composer.surface, '#201819');
  assert.equal(premiumDark.nav.activePill, '#70122a');
  assert.deepEqual(premiumDark.card.gradient, ['#1b1516', '#251c1d']);
  assert.equal(premiumDark.membership.cardBorder, '#f3dca8');

  preferences.appearance = 'light';
  preferences.responsePresentation = 'standard';
});

test('structured replies are detected without turning short conversation into cards', () => {
  assert.equal(isStructuredResponse('Hey! I’m good, thanks. How was your day?'), false);
  assert.equal(isStructuredResponse('Here is a quick answer with one short paragraph.'), false);
  assert.equal(isStructuredResponse('1. First step\n2. Second step\n3. Third step'), true);
  assert.equal(isStructuredResponse('## A clear heading\n\nSome explanation.'), true);
  assert.equal(isStructuredResponse('- First point\n- Second point'), true);
  assert.equal(isStructuredResponse('> A quoted line'), true);
  assert.equal(isStructuredResponse('```js\nconst answer = 42;\n```'), true);
  assert.equal(isStructuredResponse('| Name | Value |\n| --- | --- |\n| A | 1 |'), true);
  assert.equal(
    isStructuredResponse(`${'A thoughtful explanation with enough detail to need structure. '.repeat(5)}\n\n${'A second paragraph that continues the explanation. '.repeat(5)}`),
    true,
  );
});

test('entry screens resolve the approved light and dark PADI palettes', () => {
  preferences.appearance = 'light';
  preferences.highContrast = false;
  const light = theme.useEntryColors();
  assert.equal(light.background, '#FBF9F2');
  assert.equal(light.primary, '#5C091A');
  assert.equal(light.brandText, '#5C091A');
  assert.equal(light.link, '#5C091A');
  assert.equal(light.focus, '#5C091A');
  assert.equal(light.accent, '#C79E47');
  assert.equal(light.text, '#261F1F');
  assert.equal(light.surfaceMuted, '#F2E8D6');
  assert.equal(light.inputBackground, '#FFFFFF');
  assert.equal(light.inputBorder, '#C79E47');
  assert.equal(light.primaryBorder, '#C79E47');
  assert.equal(light.progressActive, '#5C091A');

  preferences.appearance = 'dark';
  const dark = theme.useEntryColors();
  assert.equal(dark.background, '#171211');
  assert.equal(dark.primary, '#8C1A35');
  assert.equal(dark.brandText, '#E6C379');
  assert.equal(dark.link, '#E6C379');
  assert.equal(dark.focus, '#E6C379');
  assert.equal(dark.accent, '#D8B45C');
  assert.equal(dark.text, '#FCFAF2');
  assert.equal(dark.surfaceMuted, '#241C1B');
  assert.equal(dark.inputBackground, '#241C1B');
  assert.equal(dark.inputBorder, '#5A473E');
  assert.equal(dark.primaryBorder, '#E6C379');
  assert.equal(dark.progressActive, '#D8B45C');
  assert.equal(dark.footer, '#9D9087');

  preferences.appearance = 'light';
  preferences.highContrast = true;
  const highContrast = theme.useEntryColors();
  assert.equal(highContrast.text, '#000000');
  assert.equal(highContrast.inputBorder, '#8C7456');

  preferences.highContrast = false;
});

test('entry foregrounds, links and primary buttons meet WCAG AA contrast', () => {
  preferences.highContrast = false;

  preferences.appearance = 'light';
  const light = theme.useEntryColors();
  assert.ok(contrastRatio(light.brandText, light.background) >= 4.5);
  assert.ok(contrastRatio(light.link, light.background) >= 4.5);
  assert.ok(contrastRatio(light.onPrimary, light.primary) >= 4.5);

  preferences.appearance = 'dark';
  const dark = theme.useEntryColors();
  assert.ok(contrastRatio(dark.brandText, dark.background) >= 4.5);
  assert.ok(contrastRatio(dark.link, dark.background) >= 4.5);
  assert.ok(contrastRatio(dark.link, dark.surfaceMuted) >= 4.5);
  assert.ok(contrastRatio(dark.onPrimary, dark.primary) >= 4.5);

  preferences.appearance = 'light';
});
