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
 * Approved PADI entry/authentication palette from the Figma frames.
 * Light values are taken directly from the exported design; dark values use
 * the approved burgundy, soft gold, warm ivory and deep charcoal families.
 */
export type EntryColors = {
  scheme: ColorScheme;
  background: string;
  surface: string;
  surfaceMuted: string;
  elevated: string;
  text: string;
  textSecondary: string;
  muted: string;
  placeholder: string;
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  brandText: string;
  link: string;
  focus: string;
  accent: string;
  accentSoft: string;
  border: string;
  borderStrong: string;
  primaryBorder: string;
  inputBackground: string;
  inputBorder: string;
  progressActive: string;
  halo: string;
  haloOpacity: number;
  footer: string;
  watermarkOpacity: number;
  shadow: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  overlay: string;
  scrim: string;
};

export const entryPalette: Record<ColorScheme, EntryColors> = {
  light: {
    scheme: 'light',
    background: '#FBF9F2',
    surface: '#FFFFFF',
    surfaceMuted: '#F2E8D6',
    elevated: '#FFFFFF',
    text: '#261F1F',
    textSecondary: '#6E635C',
    muted: '#8B7D73',
    placeholder: '#6E635C',
    primary: '#5C091A',
    primaryPressed: '#460611',
    onPrimary: '#FCFAF2',
    brandText: '#5C091A',
    link: '#5C091A',
    focus: '#5C091A',
    accent: '#C79E47',
    accentSoft: '#E1CB9C',
    border: '#C79E47',
    borderStrong: '#B08A3A',
    primaryBorder: '#C79E47',
    inputBackground: '#FFFFFF',
    inputBorder: '#C79E47',
    progressActive: '#5C091A',
    halo: '#C79E47',
    haloOpacity: 0.1,
    footer: '#6E635C',
    watermarkOpacity: 0.1,
    shadow: '#5C091A',
    danger: '#9B1C2E',
    dangerSoft: '#F8E8EA',
    success: '#7A5B18',
    successSoft: '#F6EEDB',
    overlay: 'rgba(38, 31, 31, 0.45)',
    scrim: 'rgba(92, 9, 26, 0.05)',
  },
  dark: {
    scheme: 'dark',
    background: '#171211',
    surface: '#241C1B',
    surfaceMuted: '#241C1B',
    elevated: '#241C1B',
    text: '#FCFAF2',
    textSecondary: '#C8BBB0',
    muted: '#9D9087',
    placeholder: '#C8BBB0',
    primary: '#8C1A35',
    primaryPressed: '#73152B',
    onPrimary: '#FCFAF2',
    brandText: '#E6C379',
    link: '#E6C379',
    focus: '#E6C379',
    accent: '#D8B45C',
    accentSoft: '#3A2E1C',
    border: '#5A473E',
    borderStrong: '#735B4E',
    primaryBorder: '#E6C379',
    inputBackground: '#241C1B',
    inputBorder: '#5A473E',
    progressActive: '#D8B45C',
    halo: '#8C1A35',
    haloOpacity: 0.24,
    footer: '#9D9087',
    watermarkOpacity: 0.10,
    shadow: '#000000',
    danger: '#FF9C94',
    dangerSoft: '#3A1F20',
    success: '#E1CB9C',
    successSoft: '#332B1C',
    overlay: 'rgba(0, 0, 0, 0.68)',
    scrim: 'rgba(255, 255, 255, 0.05)',
  },
};

const entryHighContrast: Record<ColorScheme, Partial<EntryColors>> = {
  light: {
    text: '#000000',
    textSecondary: '#3A2E28',
    muted: '#4A3D36',
    placeholder: '#5C4F47',
    primary: '#420611',
    brandText: '#420611',
    link: '#420611',
    focus: '#420611',
    border: '#8C7456',
    borderStrong: '#6B563E',
    primaryBorder: '#8C7456',
    inputBorder: '#8C7456',
    progressActive: '#420611',
    danger: '#7A0F20',
  },
  dark: {
    text: '#FFFFFF',
    textSecondary: '#F0E7DA',
    muted: '#D6CABD',
    placeholder: '#C9BEB2',
    primary: '#A52A47',
    brandText: '#FFFFFF',
    link: '#F5D58E',
    focus: '#F5D58E',
    border: '#8A8078',
    borderStrong: '#B5AAA0',
    primaryBorder: '#F5D58E',
    inputBorder: '#8A8078',
    progressActive: '#F5D58E',
    danger: '#FFC2BC',
  },
};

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
  background: '#fbf9f2',
  backgroundAlt: '#f5eddf',
  card: '#fffdf8',
  cardMuted: '#f5eddf',
  elevated: '#fffdf8',
  text: '#261f1f',
  textSecondary: '#3d3131',
  muted: '#7a6b61',
  border: '#e8ddcc',
  borderStrong: '#d7c4a4',
  primary: '#5c091a',
  primaryPressed: '#460611',
  onPrimary: '#fcfaf2',
  primarySoft: '#f0dde2',
  accent: '#c79e47',
  accentSoft: '#f5eddf',
  gold: '#c79e47',
  goldSoft: '#f5eddf',
  burgundy: '#5c091a',
  burgundySoft: '#f0dde2',
  userBubble: '#5c091a',
  userBubbleText: '#fff9ef',
  padiBubble: '#fffdf8',
  padiBubbleText: '#2c2222',
  danger: '#9b1c2e',
  dangerSoft: '#f8e8ea',
  success: '#246448',
  successSoft: '#e7f3e8',
  warning: '#894b12',
  warningSoft: '#fff6e8',
  overlay: 'rgba(38,31,31,0.45)',
  scrim: 'rgba(92,9,26,0.05)',
  focus: '#c79e47',
  orbCore: '#5c091a',
  orbGlow: '#c79e47',
  tabBar: '#fffdf8',
  inputBackground: '#fffdf8',
};

const chatDark: typeof light = {
  ...dark,
  scheme: 'dark',
  background: '#171211',
  backgroundAlt: '#211918',
  card: '#251d1c',
  cardMuted: '#2c2321',
  elevated: '#2c2321',
  text: '#fcf8ef',
  textSecondary: '#e6dbd0',
  muted: '#b9a99e',
  border: '#3d302c',
  borderStrong: '#5a463b',
  primary: '#d8b45c',
  primaryPressed: '#c4a04b',
  onPrimary: '#1f1817',
  primarySoft: '#3a2a24',
  accent: '#d8b45c',
  accentSoft: '#2c2321',
  gold: '#d8b45c',
  goldSoft: '#2c2321',
  burgundy: '#8c1a35',
  burgundySoft: '#321923',
  userBubble: '#8c1a35',
  userBubbleText: '#fff8ee',
  padiBubble: '#251d1c',
  padiBubbleText: '#f7eee3',
  danger: '#ffb4a6',
  dangerSoft: '#43271e',
  success: '#a6d8b2',
  successSoft: '#193b2a',
  warning: '#edc072',
  warningSoft: '#402e1c',
  overlay: 'rgba(0,0,0,0.7)',
  scrim: 'rgba(255,255,255,0.06)',
  focus: '#ead08a',
  orbCore: '#8c1a35',
  orbGlow: '#d8b45c',
  tabBar: '#1f1817',
  inputBackground: '#211918',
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
  border: '#DFC595',
  borderStrong: '#D8B46D',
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
  userBubble: '#5B0A1D',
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
  tabBar: '#480817',
  inputBackground: '#FFFBF2',
};

const premiumChatDark: Colors = {
  ...chatDark,
  scheme: 'dark',
  background: '#0F0C0C',
  backgroundAlt: '#171213',
  card: '#1F1819',
  cardMuted: '#251C1D',
  elevated: '#251C1D',
  text: '#F6EDE0',
  textSecondary: '#EEE2D3',
  muted: '#B7A596',
  border: '#4B3827',
  borderStrong: '#7A6037',
  primary: '#D9B96F',
  primaryPressed: '#C7A85C',
  onPrimary: '#2B1C0D',
  primarySoft: '#3B2D1B',
  accent: '#D9B96F',
  accentSoft: '#3B2D1B',
  gold: '#D9B96F',
  goldSoft: '#3B2D1B',
  burgundy: '#9B203E',
  burgundySoft: '#321923',
  userBubble: '#5B1025',
  userBubbleText: '#FFF9EE',
  padiBubble: '#1F1819',
  padiBubbleText: '#F6EDE0',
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
  tabBar: '#120D0E',
  inputBackground: '#201819',
};

export const premiumChatPalette: Record<ColorScheme, Colors> = {
  light: premiumChatLight,
  dark: premiumChatDark,
};

/**
 * Exact approved Figma tokens for the four Chat combinations. These sit on top
 * of the palettes above and cover the pieces a flat palette cannot express:
 * gradients, glass rings, gold accents and the bottom navigation surfaces.
 */
export type ChatDesign = {
  scheme: ColorScheme;
  premium: boolean;
  background: string;
  topAccent: string;
  warmGlow: string;
  warmGlowOpacity: number;
  burgundyGlow: string;
  burgundyGlowOpacity: number;
  watermarkOpacity: number;
  header: {
    gradient: readonly [string, string, string] | null;
    title: string;
    subtitle: string;
    optionsBackground: string;
    optionsBorder: string;
    optionsIcon: string;
    hairline: string;
    logoRing: string | null;
    goldHalo: string;
    glow: string;
  };
  identityPill: { background: string; border: string; text: string; star: string };
  userBubble: {
    background: string;
    gradient: readonly [string, string] | null;
    border: string;
    text: string;
    timestamp: string;
  };
  padi: {
    background: string;
    gradient: readonly [string, string] | null;
    border: string;
    text: string;
    label: string;
    timestamp: string;
    accent: string;
    shadow: ViewStyle | null;
  };
  typing: { dot: string; text: string };
  composer: {
    surface: string;
    border: string;
    placeholder: string;
    inputText: string;
    actionBackground: string;
    actionBorder: string;
    actionIcon: string;
    sendBackground: string;
    sendGradient: readonly [string, string] | null;
    sendBorder: string;
    sendIcon: string;
    sendDisabledBackground: string;
    sendDisabledIcon: string;
  };
  nav: {
    surface: string;
    border: string;
    goldLine: string | null;
    activePill: string;
    activePillBorder: string | null;
    activeText: string;
    activeIcon: string;
    activeDot: string | null;
    inactiveText: string;
    inactiveIcon: string;
    homeIndicator: string;
  };
  card: {
    background: string;
    gradient: readonly [string, string] | null;
    border: string;
    title: string;
    muted: string;
    iconTile: string;
    iconTileGradient: readonly [string, string] | null;
    icon: string;
    goldEdge: string | null;
  };
  membership: {
    bannerGradient: readonly [string, string, string];
    bannerBorder: string;
    bannerTitle: string;
    bannerDetails: string;
    bannerGold: string;
    bannerButtonBackground: string;
    bannerButtonText: string;
    bannerHalo: string;
    heroGradient: readonly [string, string, string];
    cardGradient: readonly [string, string];
    cardBorder: string;
    cardHalo: string;
    cardIconTile: string;
    cardIconTileGradient: readonly [string, string] | null;
    cardIcon: string;
    cardTitle: string;
    cardDetails: string;
    primaryButtonBackground: string;
    primaryButtonText: string;
    secondaryButtonBackground: string;
    secondaryButtonBorder: string;
    secondaryButtonText: string;
  };
  error: { text: string; background: string; border: string };
  empty: { title: string; text: string };
  overlay: string;
};

const standardLightDesign: ChatDesign = {
  scheme: 'light',
  premium: false,
  background: '#fbf9f2',
  topAccent: '#c79e47',
  warmGlow: '#c79e47',
  warmGlowOpacity: 0.08,
  burgundyGlow: '#5c091a',
  burgundyGlowOpacity: 0.05,
  watermarkOpacity: 0.09,
  header: {
    gradient: null,
    title: '#261f1f',
    subtitle: '#7a6b61',
    optionsBackground: '#fffdf8',
    optionsBorder: '#e8ddcc',
    optionsIcon: '#5c091a',
    hairline: '#efe7d9',
    logoRing: null,
    goldHalo: '#c79e47',
    glow: '#5c091a',
  },
  identityPill: { background: '#f5eddf', border: '#e8ddcc', text: '#5c091a', star: '#c79e47' },
  userBubble: { background: '#5c091a', gradient: null, border: '#5c091a', text: '#fff9ef', timestamp: '#7a6b61' },
  padi: {
    background: '#fffdf8',
    gradient: null,
    border: '#e8ddcc',
    text: '#2c2222',
    label: '#5c091a',
    timestamp: '#7a6b61',
    accent: '#c79e47',
    shadow: { shadowColor: '#2a160f', shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  },
  typing: { dot: '#5c091a', text: '#7a6b61' },
  composer: {
    surface: '#fffdf8',
    border: '#e6dac8',
    placeholder: '#8b7b70',
    inputText: '#261f1f',
    actionBackground: '#f5eddf',
    actionBorder: '#e8ddcc',
    actionIcon: '#59091c',
    sendBackground: '#5c091a',
    sendGradient: null,
    sendBorder: '#5c091a',
    sendIcon: '#fcfaf2',
    sendDisabledBackground: '#f0dde2',
    sendDisabledIcon: '#a89a90',
  },
  nav: {
    surface: '#fffdf8',
    border: '#e7dcca',
    goldLine: null,
    activePill: '#5c091a',
    activePillBorder: null,
    activeText: '#fcfaf2',
    activeIcon: '#fcfaf2',
    activeDot: null,
    inactiveText: '#7a6b61',
    inactiveIcon: '#7a6b61',
    homeIndicator: 'rgba(38,31,31,0.28)',
  },
  card: {
    background: '#fffdf8',
    gradient: null,
    border: '#e8ddcc',
    title: '#261f1f',
    muted: '#7a6b61',
    iconTile: '#f0dde2',
    iconTileGradient: null,
    icon: '#5c091a',
    goldEdge: null,
  },
  membership: {
    bannerGradient: ['#430611', '#5c091a', '#7a1028'],
    bannerBorder: '#c79e47',
    bannerTitle: '#fcfaf2',
    bannerDetails: '#d8b46d',
    bannerGold: '#e1be70',
    bannerButtonBackground: '#e1be70',
    bannerButtonText: '#2d1e0f',
    bannerHalo: '#c79e47',
    heroGradient: ['#fffdf8', '#fffdf8', '#fffdf8'],
    cardGradient: ['#fffdf8', '#f5eddf'],
    cardBorder: '#c79e47',
    cardHalo: '#c79e47',
    cardIconTile: '#f5e9cf',
    cardIconTileGradient: null,
    cardIcon: '#5c091a',
    cardTitle: '#261f1f',
    cardDetails: '#7a6b61',
    primaryButtonBackground: '#5c091a',
    primaryButtonText: '#fcfaf2',
    secondaryButtonBackground: '#fffdf8',
    secondaryButtonBorder: '#c79e47',
    secondaryButtonText: '#5c091a',
  },
  error: { text: '#9b1c2e', background: '#f8e8ea', border: '#e7b9c0' },
  empty: { title: '#261f1f', text: '#7a6b61' },
  overlay: 'rgba(38,31,31,0.45)',
};

const standardDarkDesign: ChatDesign = {
  scheme: 'dark',
  premium: false,
  background: '#171211',
  topAccent: '#d8b45c',
  warmGlow: '#d8b45c',
  warmGlowOpacity: 0.1,
  burgundyGlow: '#8c1a35',
  burgundyGlowOpacity: 0.18,
  watermarkOpacity: 0.1,
  header: {
    gradient: null,
    title: '#fcf8ef',
    subtitle: '#b9a99e',
    optionsBackground: '#231c1b',
    optionsBorder: '#3d302c',
    optionsIcon: '#ead08a',
    hairline: '#302522',
    logoRing: null,
    goldHalo: '#d8b45c',
    glow: '#8c1a35',
  },
  identityPill: { background: '#261e1d', border: '#44352f', text: '#d8b45c', star: '#d8b45c' },
  userBubble: { background: '#8c1a35', gradient: null, border: '#8c1a35', text: '#fff8ee', timestamp: '#b9a99e' },
  padi: {
    background: '#251d1c',
    gradient: null,
    border: '#473731',
    text: '#f7eee3',
    label: '#d8b45c',
    timestamp: '#b9a99e',
    accent: '#d8b45c',
    shadow: { shadowColor: '#000000', shadowOpacity: 0.32, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 3 },
  },
  typing: { dot: '#d8b45c', text: '#b9a99e' },
  composer: {
    surface: '#211918',
    border: '#46372f',
    placeholder: '#9f8f84',
    inputText: '#fcf8ef',
    actionBackground: '#2c2321',
    actionBorder: '#3d302c',
    actionIcon: '#d8b45c',
    sendBackground: '#8c1a35',
    sendGradient: null,
    sendBorder: '#8c1a35',
    sendIcon: '#fff9ee',
    sendDisabledBackground: '#3a2a2a',
    sendDisabledIcon: '#8d7e75',
  },
  nav: {
    surface: '#1f1817',
    border: '#372b27',
    goldLine: null,
    activePill: '#8c1a35',
    activePillBorder: null,
    activeText: '#fff9ee',
    activeIcon: '#fff9ee',
    activeDot: null,
    inactiveText: '#b4a498',
    inactiveIcon: '#b4a498',
    homeIndicator: 'rgba(252,248,239,0.28)',
  },
  card: {
    background: '#231c1b',
    gradient: null,
    border: '#3d302c',
    title: '#fcf8ef',
    muted: '#b9a99e',
    iconTile: '#372028',
    iconTileGradient: null,
    icon: '#ead08a',
    goldEdge: null,
  },
  membership: {
    bannerGradient: ['#5f1023', '#8c1a35', '#aa2947'],
    bannerBorder: '#d8b45c',
    bannerTitle: '#fff9ee',
    bannerDetails: '#e8cd92',
    bannerGold: '#ead08a',
    bannerButtonBackground: '#ead08a',
    bannerButtonText: '#2b1c0c',
    bannerHalo: '#d8b45c',
    heroGradient: ['#231c1b', '#231c1b', '#231c1b'],
    cardGradient: ['#231c1b', '#2c2321'],
    cardBorder: '#d8b45c',
    cardHalo: '#d8b45c',
    cardIconTile: '#3a2c1b',
    cardIconTileGradient: null,
    cardIcon: '#ead08a',
    cardTitle: '#fcf8ef',
    cardDetails: '#b9a99e',
    primaryButtonBackground: '#8c1a35',
    primaryButtonText: '#fff9ee',
    secondaryButtonBackground: '#231c1b',
    secondaryButtonBorder: '#d8b45c',
    secondaryButtonText: '#ead08a',
  },
  error: { text: '#ffb4a6', background: '#3a1f20', border: '#6b2a30' },
  empty: { title: '#fcf8ef', text: '#b9a99e' },
  overlay: 'rgba(0,0,0,0.7)',
};

const premiumLightDesign: ChatDesign = {
  scheme: 'light',
  premium: true,
  background: '#faf4e9',
  topAccent: '#ead29d',
  warmGlow: '#b78a3f',
  warmGlowOpacity: 0.08,
  burgundyGlow: '#59091c',
  burgundyGlowOpacity: 0.055,
  watermarkOpacity: 0.09,
  header: {
    gradient: ['#2e050e', '#681026', '#59091c'],
    title: '#fff9ee',
    subtitle: '#e7cb90',
    optionsBackground: '#fff9ee',
    optionsBorder: '#e7cb90',
    optionsIcon: '#b78a3f',
    hairline: 'rgba(183,138,63,0.48)',
    logoRing: '#e7cb90',
    goldHalo: '#ead29d',
    glow: '#b78a3f',
  },
  identityPill: { background: '#f8eedc', border: '#d8b46d', text: '#7b122c', star: '#b78a3f' },
  userBubble: { background: '#5b0a1d', gradient: ['#5b0a1d', '#82142e'], border: '#d8b46d', text: '#fff9ef', timestamp: '#7d6a5e' },
  padi: {
    background: '#fffbf2',
    gradient: ['#fffbf2', '#f8eedc'],
    border: '#dfc595',
    text: '#2b2020',
    label: '#7b122c',
    timestamp: '#7d6a5e',
    accent: '#ead29d',
    shadow: { shadowColor: '#2a160f', shadowOpacity: 0.14, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 4 },
  },
  typing: { dot: '#b78a3f', text: '#7d6a5e' },
  composer: {
    surface: '#fffbf2',
    border: '#d8bc82',
    placeholder: '#8b7768',
    inputText: '#281c1d',
    actionBackground: '#f8eedc',
    actionBorder: '#d8b46d',
    actionIcon: '#59091c',
    sendBackground: '#390611',
    sendGradient: ['#390611', '#7b122c'],
    sendBorder: '#ead29d',
    sendIcon: '#f3d99c',
    sendDisabledBackground: '#f8eedc',
    sendDisabledIcon: '#a89580',
  },
  nav: {
    surface: '#480817',
    border: 'rgba(185,144,73,0.58)',
    goldLine: 'rgba(234,210,157,0.14)',
    activePill: '#6f1129',
    activePillBorder: '#d8b46d',
    activeText: '#f3d99c',
    activeIcon: '#f3d99c',
    activeDot: '#d8b46d',
    inactiveText: '#d7bcba',
    inactiveIcon: '#d7bcba',
    homeIndicator: 'rgba(242,217,156,0.55)',
  },
  card: {
    background: '#fffbf2',
    gradient: ['#fffbf2', '#f8eedc'],
    border: '#d8b46d',
    title: '#281c1d',
    muted: '#7d6a5e',
    iconTile: '#6f1129',
    iconTileGradient: ['#390611', '#7b122c'],
    icon: '#ead29d',
    goldEdge: '#ead29d',
  },
  membership: {
    bannerGradient: ['#390611', '#7b122c', '#59091c'],
    bannerBorder: '#ead29d',
    bannerTitle: '#fffbf2',
    bannerDetails: '#d8b46d',
    bannerGold: '#ead29d',
    bannerButtonBackground: '#fffbf2',
    bannerButtonText: '#59091c',
    bannerHalo: '#ead29d',
    heroGradient: ['#390611', '#7b122c', '#59091c'],
    cardGradient: ['#fffbf2', '#f8eedc'],
    cardBorder: '#ead29d',
    cardHalo: '#ead29d',
    cardIconTile: '#390611',
    cardIconTileGradient: ['#390611', '#7b122c'],
    cardIcon: '#ead29d',
    cardTitle: '#281c1d',
    cardDetails: '#7d6a5e',
    primaryButtonBackground: '#390611',
    primaryButtonText: '#fffbf2',
    secondaryButtonBackground: '#fffbf2',
    secondaryButtonBorder: '#ead29d',
    secondaryButtonText: '#59091c',
  },
  error: { text: '#9b1c2e', background: '#f8e8ea', border: '#e0b5a4' },
  empty: { title: '#281c1d', text: '#7d6a5e' },
  overlay: 'rgba(40,20,15,0.5)',
};

const premiumDarkDesign: ChatDesign = {
  scheme: 'dark',
  premium: true,
  background: '#0f0c0c',
  topAccent: '#f3dca8',
  warmGlow: '#d9b96f',
  warmGlowOpacity: 0.1,
  burgundyGlow: '#7b1430',
  burgundyGlowOpacity: 0.18,
  watermarkOpacity: 0.1,
  header: {
    gradient: ['#150b0d', '#4e0d20', '#7b1430'],
    title: '#fff9ee',
    subtitle: '#e7cb90',
    optionsBackground: '#fff9ee',
    optionsBorder: '#e7cb90',
    optionsIcon: '#d9b96f',
    hairline: 'rgba(217,185,111,0.48)',
    logoRing: '#e7cb90',
    goldHalo: '#f3dca8',
    glow: '#d9b96f',
  },
  identityPill: { background: '#22191a', border: '#5a462c', text: '#e7cb90', star: '#d9b96f' },
  userBubble: { background: '#5b1025', gradient: ['#5b1025', '#8f1d3b'], border: '#7a6037', text: '#fff9ee', timestamp: '#b7a596' },
  padi: {
    background: '#1f1819',
    gradient: ['#1f1819', '#251c1d'],
    border: '#4b3827',
    text: '#f6ede0',
    label: '#e7cb90',
    timestamp: '#b7a596',
    accent: '#f3dca8',
    shadow: { shadowColor: '#000000', shadowOpacity: 0.42, shadowRadius: 26, shadowOffset: { width: 0, height: 12 }, elevation: 5 },
  },
  typing: { dot: '#d9b96f', text: '#b7a596' },
  composer: {
    surface: '#201819',
    border: '#5a462c',
    placeholder: '#a29184',
    inputText: '#f6ede0',
    actionBackground: '#251c1d',
    actionBorder: '#7a6034',
    actionIcon: '#d9b96f',
    sendBackground: '#450a18',
    sendGradient: ['#450a18', '#9b203e'],
    sendBorder: '#f3dca8',
    sendIcon: '#f0d18b',
    sendDisabledBackground: '#2a2020',
    sendDisabledIcon: '#8c7b6f',
  },
  nav: {
    surface: '#120d0e',
    border: 'rgba(90,70,44,0.58)',
    goldLine: 'rgba(243,220,168,0.14)',
    activePill: '#70122a',
    activePillBorder: '#c9a45e',
    activeText: '#f0d18b',
    activeIcon: '#f0d18b',
    activeDot: '#c9a45e',
    inactiveText: '#b7a79a',
    inactiveIcon: '#b7a79a',
    homeIndicator: 'rgba(231,203,144,0.55)',
  },
  card: {
    background: '#1b1516',
    gradient: ['#1b1516', '#251c1d'],
    border: '#7a6034',
    title: '#fbf5e9',
    muted: '#b7a596',
    iconTile: '#70122a',
    iconTileGradient: ['#450a18', '#9b203e'],
    icon: '#f3dca8',
    goldEdge: '#f3dca8',
  },
  membership: {
    bannerGradient: ['#450a18', '#9b203e', '#7b1430'],
    bannerBorder: '#f3dca8',
    bannerTitle: '#fff9ee',
    bannerDetails: '#e7cb90',
    bannerGold: '#f3dca8',
    bannerButtonBackground: '#fff9ee',
    bannerButtonText: '#59091c',
    bannerHalo: '#f3dca8',
    heroGradient: ['#450a18', '#9b203e', '#7b1430'],
    cardGradient: ['#24191a', '#3b101c'],
    cardBorder: '#f3dca8',
    cardHalo: '#f3dca8',
    cardIconTile: '#450a18',
    cardIconTileGradient: ['#450a18', '#9b203e'],
    cardIcon: '#f3dca8',
    cardTitle: '#fbf5e9',
    cardDetails: '#b7a596',
    primaryButtonBackground: '#7b1430',
    primaryButtonText: '#f3dca8',
    secondaryButtonBackground: '#fff9ee',
    secondaryButtonBorder: '#f3dca8',
    secondaryButtonText: '#e7cb90',
  },
  error: { text: '#ffb4a6', background: '#3a1f20', border: '#6b2a30' },
  empty: { title: '#f6ede0', text: '#b7a596' },
  overlay: 'rgba(0,0,0,0.72)',
};

const chatDesigns: Record<ResponsePresentation, Record<ColorScheme, ChatDesign>> = {
  standard: { light: standardLightDesign, dark: standardDarkDesign },
  premium: { light: premiumLightDesign, dark: premiumDarkDesign },
};

export function useChatDesign(): ChatDesign {
  const system = useColorScheme();
  const { preferences } = usePreferences();
  const mode = preferences.appearance;
  const scheme: ColorScheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  const design = chatDesigns[preferences.responsePresentation === 'premium' ? 'premium' : 'standard'][scheme];
  if (!preferences.highContrast) return design;
  return {
    ...design,
    header: { ...design.header, title: scheme === 'dark' ? '#ffffff' : '#000000' },
    userBubble: { ...design.userBubble, text: '#ffffff' },
    padi: { ...design.padi, text: scheme === 'dark' ? '#ffffff' : '#000000' },
    nav: { ...design.nav, inactiveText: scheme === 'dark' ? '#f0e7da' : '#3b2d28', inactiveIcon: scheme === 'dark' ? '#f0e7da' : '#3b2d28' },
    card: { ...design.card, title: scheme === 'dark' ? '#ffffff' : '#000000', muted: scheme === 'dark' ? '#f0e7da' : '#3b2d28' },
    error: { ...design.error, text: scheme === 'dark' ? '#ffd0c8' : '#7a0f20' },
  };
}

const chatHighContrast: Record<ColorScheme, Partial<Colors>> = {
  light: {
    text: '#000000', textSecondary: '#2a2020', muted: '#3a2d28',
    border: '#8c7456', borderStrong: '#6b563e', primary: '#420611',
    padiBubbleText: '#000000', userBubbleText: '#ffffff',
  },
  dark: {
    text: '#ffffff', textSecondary: '#f0e7da', muted: '#d6cabd',
    border: '#8a8078', borderStrong: '#b5aaa0', primary: '#f5d58e',
    padiBubbleText: '#ffffff', userBubbleText: '#ffffff',
  },
};

/**
 * Resolves the active PADI palette from the user's appearance preference.
 * The approved chat/entry visual language is now the app-wide palette so
 * settings, history and profile stay in step with the conversation.
 */
export function useColors(_surface?: 'chat'): Colors {
  const system = useColorScheme();
  const { preferences } = usePreferences();
  const mode = preferences.appearance;
  const scheme: ColorScheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  const base = preferences.responsePresentation === 'premium'
    ? premiumChatPalette[scheme]
    : chatPalette[scheme];
  if (!preferences.highContrast) return base;
  return { ...base, ...chatHighContrast[scheme] };
}

/** Resolves the approved PADI entry/authentication colours for the active theme. */
export function useEntryColors(): EntryColors {
  const system = useColorScheme();
  const { preferences } = usePreferences();
  const mode = preferences.appearance;
  const scheme: ColorScheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  const base = entryPalette[scheme];
  if (!preferences.highContrast) return base;
  return { ...base, ...entryHighContrast[scheme] };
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
  /** User-selected accessibility scale (1 = approved design size). */
  textScale: number;
  cardShadow: ViewStyle | null;
};

/** Resolved visual tokens for PADI's generated responses. */
export function usePadiPresentation(): PadiPresentation {
  const colors = useColors('chat');
  const { preferences } = usePreferences();
  const premium = preferences.responsePresentation === 'premium';
  const light = colors.scheme === 'light';
  const textScale = preferences.textScale ?? 1;

  if (premium) {
    const heading = preferences.highContrast ? colors.text : light ? '#7B122C' : '#E7CB90';
    return {
      mode: 'premium',
      premium: true,
      accent: preferences.highContrast ? colors.primary : light ? '#B78A3F' : '#D9B96F',
      accentStrong: heading,
      accentSoft: light ? '#F8EEDC' : '#251C1D',
      surface: light ? '#FFFBF2' : '#1F1819',
      surfaceAlt: light ? '#F8EEDC' : '#251C1D',
      border: preferences.highContrast ? colors.borderStrong : light ? '#DFC595' : '#4B3827',
      text: preferences.highContrast ? colors.padiBubbleText : light ? '#2B2020' : '#F6EDE0',
      muted: light ? '#7D6A5E' : '#B7A596',
      heading,
      emphasis: heading,
      codeBackground: light ? '#F8EEDC' : '#171213',
      codeBorder: preferences.highContrast ? colors.borderStrong : light ? '#DFC595' : '#4B3827',
      quoteBackground: light ? '#F7ECD6' : '#241A1A',
      quoteBorder: preferences.highContrast ? colors.primary : light ? '#B78A3F' : '#D9B96F',
      link: preferences.highContrast ? colors.primary : heading,
      textScale,
      cardShadow: light
        ? { shadowColor: '#2A160F', shadowOpacity: 0.16, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 3 }
        : { shadowColor: '#000000', shadowOpacity: 0.4, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 4 },
    };
  }

  const heading = preferences.highContrast ? colors.text : light ? '#5C091A' : '#D8B45C';
  return {
    mode: 'standard',
    premium: false,
    accent: light ? '#C79E47' : '#D8B45C',
    accentStrong: heading,
    accentSoft: light ? '#F5EDDF' : '#2C2321',
    surface: light ? '#FFFDF8' : '#251D1C',
    surfaceAlt: light ? '#F5EDDF' : '#2C2321',
    border: preferences.highContrast ? colors.borderStrong : light ? '#E8DDCC' : '#473731',
    text: preferences.highContrast ? colors.padiBubbleText : light ? '#2C2222' : '#F7EEE3',
    muted: light ? '#7A6B61' : '#B9A99E',
    heading,
    emphasis: heading,
    codeBackground: light ? '#F5EDDF' : '#211918',
    codeBorder: light ? '#E8DDCC' : '#473731',
    quoteBackground: light ? '#F5EDDF' : '#211918',
    quoteBorder: light ? '#C79E47' : '#D8B45C',
    link: heading,
    textScale,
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
  dmExtraBold: 'DMSans_800ExtraBold',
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
