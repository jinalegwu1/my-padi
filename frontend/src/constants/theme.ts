import { Platform, useColorScheme, type ViewStyle } from 'react-native';

import { usePreferences } from '@/hooks/use-preferences';
import type { ResponsePresentation } from '@/types';

// Colours from PADI's original welcome screen and conversation panel.
export const brand = {
  forest: '#102e29',
  gold: '#e3bc77',
  cream: '#faf8f1',
  ink: '#15392f',
  mist: '#c7d5ca',
  rule: '#456358',
  panel: '#123c32',
  panelText: '#f2f5e9',
  panelMuted: '#ccdccf',
  panelGold: '#efd3a0',
};

export type ColorScheme = 'light' | 'dark';

// These are the standard Expo screens' colours. Text chat uses the published
// conversation palette below, and the entry screens use the PADI brand colours.
const light = {
  scheme: 'light' as ColorScheme,
  background: '#F8FAFC',
  backgroundAlt: '#F1F4FA',
  card: '#FFFFFF',
  cardMuted: '#F4F6FC',
  elevated: '#FFFFFF',
  text: '#101828',
  textSecondary: '#475467',
  muted: '#667085',
  border: '#E4E8F2',
  borderStrong: '#D0D7E6',
  primary: '#536DFE',
  primaryPressed: '#3F55D8',
  onPrimary: '#FFFFFF',
  primarySoft: '#EDF0FF',
  accent: '#8B6BF3',
  accentSoft: '#F2EDFF',
  gold: '#B78A3F',
  goldSoft: '#F5E9CF',
  burgundy: '#59091C',
  burgundySoft: '#F2E0E5',
  userBubble: '#536DFE',
  userBubbleText: '#FFFFFF',
  padiBubble: '#FFFFFF',
  padiBubbleText: '#101828',
  danger: '#D92D20',
  dangerSoft: '#FEF3F2',
  success: '#0E9F6E',
  successSoft: '#E7F8F1',
  warning: '#B54708',
  warningSoft: '#FFF6E8',
  overlay: 'rgba(16, 24, 40, 0.45)',
  scrim: 'rgba(16, 24, 40, 0.06)',
  focus: '#536DFE',
  orbCore: '#536DFE',
  orbGlow: '#A78BFA',
  tabBar: '#FFFFFF',
  inputBackground: '#F4F6FC',
};

const dark: typeof light = {
  scheme: 'dark' as ColorScheme,
  background: '#0A0F1E',
  backgroundAlt: '#0E1526',
  card: '#141B2D',
  cardMuted: '#1A2236',
  elevated: '#1B2438',
  text: '#F8FAFC',
  textSecondary: '#C3CBDA',
  muted: '#98A2B3',
  border: '#25304A',
  borderStrong: '#33405E',
  primary: '#7C8CFF',
  primaryPressed: '#6A7BF5',
  onPrimary: '#0A0F1E',
  primarySoft: '#1B2340',
  accent: '#B9A2FF',
  accentSoft: '#241E3D',
  gold: '#D9B96F',
  goldSoft: '#3B2D1B',
  burgundy: '#9B203E',
  burgundySoft: '#321923',
  userBubble: '#4C63F0',
  userBubbleText: '#FFFFFF',
  padiBubble: '#141B2D',
  padiBubbleText: '#F8FAFC',
  danger: '#FF7B72',
  dangerSoft: '#2A1618',
  success: '#4ADE9B',
  successSoft: '#10261F',
  warning: '#FDB022',
  warningSoft: '#2A2010',
  overlay: 'rgba(3, 6, 14, 0.7)',
  scrim: 'rgba(255, 255, 255, 0.06)',
  focus: '#A5B2FF',
  orbCore: '#6C7DFF',
  orbGlow: '#B9A2FF',
  tabBar: '#0E1526',
  inputBackground: '#1A2236',
};

export const palette: Record<ColorScheme, typeof light> = { light, dark };

export type Colors = typeof light;

/**
 * Stronger text, borders and accents for the accessibility "Higher contrast"
 * setting. Only the keys that affect legibility are overridden.
 */
const highContrastOverrides: Record<ColorScheme, Partial<Colors>> = {
  light: {
    text: '#000000',
    textSecondary: '#1D2939',
    muted: '#344054',
    border: '#98A2B3',
    borderStrong: '#667085',
    primary: '#2E45C9',
    primaryPressed: '#22349B',
    accent: '#5B3FD1',
    userBubble: '#2E45C9',
    padiBubbleText: '#000000',
    danger: '#B42318',
    success: '#05603A',
    warning: '#7A2E0E',
  },
  dark: {
    text: '#FFFFFF',
    textSecondary: '#E4E7EC',
    muted: '#C3CBDA',
    border: '#4A5878',
    borderStrong: '#667085',
    primary: '#A5B2FF',
    primaryPressed: '#8E9DFF',
    accent: '#D6C7FF',
    userBubble: '#3B4FD8',
    padiBubbleText: '#FFFFFF',
    danger: '#FF9C94',
    success: '#6EE7B7',
    warning: '#FDB022',
  },
};

const chatLight = {
  ...light,
  scheme: 'light' as ColorScheme,
  background: '#faf9f4',
  backgroundAlt: '#f1f3ea',
  card: '#fffefa',
  cardMuted: '#eaf0e5',
  elevated: '#fffefa',
  text: '#19372f',
  textSecondary: '#405b4f',
  muted: '#53675f',
  border: '#d6ddd2',
  borderStrong: '#b1c1b7',
  primary: '#245943',
  primaryPressed: '#193f30',
  onPrimary: '#ffffff',
  primarySoft: '#eaf0e5',
  accent: '#785522',
  accentSoft: '#f4ead3',
  userBubble: '#eaf0e5',
  userBubbleText: '#19372f',
  padiBubble: '#fffefa',
  padiBubbleText: '#19372f',
  danger: '#9a342c',
  dangerSoft: '#fef3f2',
  success: '#246448',
  successSoft: '#e7f3e8',
  warning: '#894b12',
  warningSoft: '#fff6e8',
  overlay: 'rgba(11,32,27,0.45)',
  scrim: 'rgba(25,55,47,0.06)',
  focus: '#946a2d',
  tabBar: '#fffefa',
  inputBackground: '#fffdf7',
};

const chatDark: typeof light = {
  ...dark,
  scheme: 'dark',
  background: '#14251f',
  backgroundAlt: '#192c24',
  card: '#1e322a',
  cardMuted: '#2b4436',
  elevated: '#263d31',
  text: '#f0f3e8',
  textSecondary: '#cfdfd1',
  muted: '#bed0c1',
  border: '#3d5449',
  borderStrong: '#647e70',
  primary: '#b2d8b7',
  primaryPressed: '#99c5a0',
  onPrimary: '#143526',
  primarySoft: '#2b4436',
  accent: brand.gold,
  accentSoft: '#463d2c',
  userBubble: '#2b4436',
  userBubbleText: '#f0f3e8',
  padiBubble: '#1e322a',
  padiBubbleText: '#f0f3e8',
  danger: '#ffb4a6',
  dangerSoft: '#43271e',
  success: '#a6d8b2',
  successSoft: '#193b2a',
  warning: '#edc072',
  warningSoft: '#402e1c',
  overlay: 'rgba(6,18,13,0.7)',
  scrim: 'rgba(255,255,255,0.06)',
  focus: '#efd3a0',
  tabBar: '#192c24',
  inputBackground: '#1e322a',
};

export const chatPalette: Record<ColorScheme, Colors> = { light: chatLight, dark: chatDark };

// Premium keeps the warm paper-and-ink feel but shifts the conversation into
// PADI's burgundy and gold palette for a more refined response presentation.
const premiumChatLight: Colors = {
  ...chatLight,
  scheme: 'light',
  background: '#FAF4E9',
  backgroundAlt: '#F4E8D4',
  card: '#FFFBF2',
  cardMuted: '#F8EEDC',
  elevated: '#FFFBF2',
  text: '#281C1D',
  textSecondary: '#3B2D2D',
  muted: '#7D6A5E',
  border: '#E3D0B2',
  borderStrong: '#C9AE7D',
  primary: '#59091C',
  primaryPressed: '#430611',
  onPrimary: '#FFF9EE',
  primarySoft: '#F2E0E5',
  accent: '#B78A3F',
  accentSoft: '#F7ECD6',
  gold: '#B78A3F',
  goldSoft: '#F7ECD6',
  burgundy: '#59091C',
  burgundySoft: '#F2E0E5',
  userBubble: '#59091C',
  userBubbleText: '#FFF9EF',
  padiBubble: '#FFFBF2',
  padiBubbleText: '#2B2020',
  danger: '#9A342C',
  dangerSoft: '#FEF3F2',
  success: '#246448',
  successSoft: '#E7F3E8',
  warning: '#894B12',
  warningSoft: '#FFF6E8',
  overlay: 'rgba(40, 20, 15, 0.5)',
  scrim: 'rgba(89, 9, 28, 0.06)',
  focus: '#B78A3F',
  orbCore: '#59091C',
  orbGlow: '#D8B46D',
  tabBar: '#FFFBF2',
  inputBackground: '#FFFBF2',
};

const premiumChatDark: Colors = {
  ...chatDark,
  scheme: 'dark',
  background: '#0F0C0C',
  backgroundAlt: '#171213',
  card: '#1B1516',
  cardMuted: '#251C1D',
  elevated: '#251C1D',
  text: '#FBF5E9',
  textSecondary: '#EEE2D3',
  muted: '#B7A596',
  border: '#3B2C25',
  borderStrong: '#5A4538',
  primary: '#D9B96F',
  primaryPressed: '#C7A85C',
  onPrimary: '#2B1C0D',
  primarySoft: '#3B2D1B',
  accent: '#D9B96F',
  accentSoft: '#3B2D1B',
  gold: '#D9B96F',
  goldSoft: '#3B2D1B',
  burgundy: '#7B1430',
  burgundySoft: '#321923',
  userBubble: '#7B1430',
  userBubbleText: '#FFF9EE',
  padiBubble: '#1B1516',
  padiBubbleText: '#FBF5E9',
  danger: '#FFB4A6',
  dangerSoft: '#43271E',
  success: '#A6D8B2',
  successSoft: '#193B2A',
  warning: '#EDC072',
  warningSoft: '#402E1C',
  overlay: 'rgba(0, 0, 0, 0.72)',
  scrim: 'rgba(255, 255, 255, 0.06)',
  focus: '#F3DCA8',
  orbCore: '#9B203E',
  orbGlow: '#D9B96F',
  tabBar: '#1B1516',
  inputBackground: '#1B1516',
};

export const premiumChatPalette: Record<ColorScheme, Colors> = {
  light: premiumChatLight,
  dark: premiumChatDark,
};

const chatHighContrast: Record<ColorScheme, Partial<Colors>> = {
  light: {
    text: '#0c2119', textSecondary: '#19372f', muted: '#203f30',
    border: '#53675f', borderStrong: '#405b4f', primary: '#143d2a',
    padiBubbleText: '#0c2119', userBubbleText: '#0c2119',
  },
  dark: {
    text: '#ffffff', textSecondary: '#f0f3e8', muted: '#e0ebe2',
    border: '#bed0c1', borderStrong: '#cfdfd1', primary: '#d1f0d5',
    padiBubbleText: '#ffffff', userBubbleText: '#ffffff',
  },
};

/** Resolves the active palette from the user's appearance preference. */
export function useColors(surface?: 'chat'): Colors {
  const system = useColorScheme();
  const { preferences } = usePreferences();
  const mode = preferences.appearance;
  const scheme: ColorScheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  const base = surface === 'chat'
    ? preferences.responsePresentation === 'premium'
      ? premiumChatPalette[scheme]
      : chatPalette[scheme]
    : palette[scheme];
  if (!preferences.highContrast) return base;
  return { ...base, ...(surface === 'chat' ? chatHighContrast : highContrastOverrides)[scheme] };
}

export type PadiPresentation = {
  mode: ResponsePresentation;
  premium: boolean;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  muted: string;
  heading: string;
  emphasis: string;
  codeBackground: string;
  codeBorder: string;
  quoteBackground: string;
  quoteBorder: string;
  link: string;
  cardShadow: ViewStyle | null;
};

/** Resolved visual tokens for PADI's generated responses. */
export function usePadiPresentation(): PadiPresentation {
  const colors = useColors('chat');
  const { preferences } = usePreferences();
  const premium = preferences.responsePresentation === 'premium';

  if (premium) {
    const light = colors.scheme === 'light';
    const heading = preferences.highContrast ? colors.text : light ? colors.burgundy : colors.gold;
    return {
      mode: 'premium',
      premium: true,
      accent: preferences.highContrast ? colors.primary : colors.gold,
      accentStrong: heading,
      accentSoft: colors.goldSoft,
      surface: colors.padiBubble,
      surfaceAlt: colors.cardMuted,
      border: preferences.highContrast ? colors.borderStrong : light ? '#DFC595' : colors.borderStrong,
      text: colors.padiBubbleText,
      muted: colors.muted,
      heading,
      emphasis: heading,
      codeBackground: light ? '#F8EEDC' : '#120E0E',
      codeBorder: preferences.highContrast ? colors.borderStrong : light ? colors.border : colors.border,
      quoteBackground: light ? '#F7ECD6' : '#241A1A',
      quoteBorder: preferences.highContrast ? colors.primary : colors.gold,
      link: preferences.highContrast ? colors.primary : heading,
      cardShadow: light
        ? { shadowColor: '#2A160F', shadowOpacity: 0.16, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 3 }
        : { shadowColor: '#000000', shadowOpacity: 0.4, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 4 },
    };
  }

  return {
    mode: 'standard',
    premium: false,
    accent: colors.accent,
    accentStrong: colors.primary,
    accentSoft: colors.accentSoft,
    surface: colors.padiBubble,
    surfaceAlt: colors.cardMuted,
    border: colors.border,
    text: colors.padiBubbleText,
    muted: colors.muted,
    heading: colors.text,
    emphasis: colors.text,
    codeBackground: colors.cardMuted,
    codeBorder: colors.border,
    quoteBackground: colors.cardMuted,
    quoteBorder: colors.accent,
    link: colors.primary,
    cardShadow: null,
  };
}

/** Colours for an explicit scheme (used by the appearance preview swatches). */
export function colorsFor(scheme: ColorScheme): Colors {
  return palette[scheme];
}

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 28,
  xxl: 36,
  xxxl: 48,
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
};

export const fonts = {
  heading: 'Manrope_700Bold',
  headingSemi: 'Manrope_600SemiBold',
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semibold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
  extrabold: 'Manrope_700Bold',
  serif: 'Manrope_700Bold',
  italic: 'DMSans_400Regular_Italic',
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    web: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    default: 'monospace',
  }),
};

export type TypeScale = {
  display: number;
  title: number;
  heading: number;
  subheading: number;
  body: number;
  bodySmall: number;
  caption: number;
  micro: number;
  lineHeight: (size: number) => number;
  lineHeightTight: (size: number) => number;
  lineHeightRelaxed: (size: number) => number;
};

/** Font sizes multiplied by the user's accessibility text scale. */
export function useType(): TypeScale {
  const { preferences } = usePreferences();
  const s = preferences.textScale;
  return {
    display: Math.round(30 * s),
    title: Math.round(23 * s),
    heading: Math.round(19 * s),
    subheading: Math.round(16.5 * s),
    body: Math.round(15.5 * s),
    bodySmall: Math.round(14 * s),
    caption: Math.round(12.5 * s),
    micro: Math.round(11 * s),
    lineHeight: (size: number) => Math.round(size * 1.45),
    lineHeightTight: (size: number) => Math.round(size * 1.3),
    lineHeightRelaxed: (size: number) => Math.round(size * 1.58),
  };
}

export const shadow = {
  card: {
    shadowColor: '#101828',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  floating: {
    shadowColor: '#101828',
    shadowOpacity: 0.14,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
};
