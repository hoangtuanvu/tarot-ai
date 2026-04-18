import { Platform } from 'react-native';

export const Colors = {
  // Base
  bg:            '#F5F3FF',
  cardBg:        'rgba(255,255,255,0.72)',
  surfaceSoft:   'rgba(255,255,255,0.65)',

  // Accent — vibrant purple
  accent:        '#9D4EDD',
  accentDark:    '#7B2CBF',
  accentLight:   'rgba(157,78,221,0.12)',
  accentMid:     'rgba(157,78,221,0.22)',
  accentSubtle:  'rgba(157,78,221,0.06)',
  accentGlow:    'rgba(157,78,221,0.4)',

  // Rose accent (Gratitude screen)
  roseAccent:    '#E54F80',
  roseDark:      '#C4386A',
  roseGlow:      'rgba(229,79,128,0.35)',

  // Text
  textPrimary:   '#2D1B4E',
  textSecondary: '#64748b',
  textMuted:     '#94a3b8',

  // Borders
  border:        'rgba(157,78,221,0.15)',
  borderSubtle:  'rgba(157,78,221,0.08)',

  // Tab bar
  tabBarBg:      'rgba(255,255,255,0.72)',
  tabBarBorder:  'rgba(157,78,221,0.18)',

  // Status / utility
  white:         '#FFFFFF',
  error:         '#EF4444',
  success:       '#06D6A0',

  // Compatibility tokens (used by existing screens — will be migrated per-screen)
  inputBg:           'rgba(157,78,221,0.06)',
  textPlaceholder:   '#94a3b8',
  surfaceStrong:     'rgba(255,255,255,0.88)',
  surfaceBorderSoft: 'rgba(157,78,221,0.12)',
  surfaceInteractive:'rgba(255,255,255,0.76)',
};

export const DarkColors: typeof Colors = {
  // Base
  bg:            '#1A0A2E',
  cardBg:        'rgba(45,23,66,0.72)',
  surfaceSoft:   'rgba(45,23,66,0.65)',

  // Accent — vibrant purple (slightly lighter for dark)
  accent:        '#B76FEC',
  accentDark:    '#9D4EDD',
  accentLight:   'rgba(183,111,236,0.12)',
  accentMid:     'rgba(183,111,236,0.22)',
  accentSubtle:  'rgba(183,111,236,0.06)',
  accentGlow:    'rgba(183,111,236,0.4)',

  // Rose accent (Gratitude screen)
  roseAccent:    '#F06B96',
  roseDark:      '#E54F80',
  roseGlow:      'rgba(240,107,150,0.35)',

  // Text
  textPrimary:   '#F0E6FF',
  textSecondary: '#C4B8D8',
  textMuted:     '#8E7FA3',

  // Borders
  border:        'rgba(183,111,236,0.2)',
  borderSubtle:  'rgba(183,111,236,0.1)',

  // Tab bar
  tabBarBg:      'rgba(26,10,46,0.88)',
  tabBarBorder:  'rgba(183,111,236,0.22)',

  // Status / utility
  white:         '#FFFFFF',
  error:         '#F87171',
  success:       '#34D399',

  // Compatibility tokens
  inputBg:           'rgba(183,111,236,0.1)',
  textPlaceholder:   '#8E7FA3',
  surfaceStrong:     'rgba(36,23,53,0.9)',
  surfaceBorderSoft: 'rgba(90,66,120,0.92)',
  surfaceInteractive:'rgba(52,38,72,0.82)',
};

export const Gradients = {
  home:      ['#F5F3FF', '#EEF0FF', '#F0FDFA'] as const,
  journal:   ['#F5F3FF', '#EEF0FF', '#F5FFFE'] as const,
  tarot:     ['#1A0A2E', '#2D1B4E', '#0F3460'] as const,
  gratitude: ['#FFF5F8', '#FFEEF4', '#FFF0FA'] as const,
  profile:   ['#F0EEFF', '#F5F3FF', '#EEF5FF'] as const,
};

export const AccentGradient = ['#9D4EDD', '#7B2CBF'] as const;
export const RoseGradient   = ['#E54F80', '#C4386A'] as const;

export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

export const FontSizes = {
  caption: 11,
  overline: 12,
  bodySm: 13,
  body: 14,
  bodyLg: 16,
  titleSm: 18,
  title: 20,
  titleLg: 24,
  display: 28,
} as const;

export const LineHeights = {
  tight: 16,
  bodySm: 20,
  body: 22,
  title: 28,
  display: 36,
} as const;

export const Shadows = {
  subtle: {
    shadowOpacity: Platform.OS === 'ios' ? 0.08 : 0,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  medium: {
    shadowOpacity: Platform.OS === 'ios' ? 0.12 : 0,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
} as const;
