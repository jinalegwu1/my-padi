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
  assert.equal(theme.useColors('chat').background, '#faf9f4');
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
  assert.equal(premiumDark.padiBubble, '#1B1516');
  assert.equal(premiumDark.gold, '#D9B96F');
  assert.equal(theme.usePadiPresentation().premium, true);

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
