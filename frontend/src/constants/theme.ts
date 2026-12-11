import { Platform, useColorScheme } from 'react-native';

import { usePreferences } from '@/hooks/use-preferences';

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
  const base = surface === 'chat' ? chatPalette[scheme] : palette[scheme];
  if (!preferences.highContrast) return base;
  return { ...base, ...(surface === 'chat' ? chatHighContrast : highContrastOverrides)[scheme] };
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
  serif: Platform.select({ ios: 'Georgia', web: 'Georgia, "Times New Roman", serif', default: 'serif' }),
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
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
