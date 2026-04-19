import { Platform } from 'react-native';

export const Colors = {
  // Base — warm beige (web: #F9F5F1)
  bg:            '#F9F5F1',
  cardBg:        'rgba(255,255,255,0.80)',
  surfaceSoft:   'rgba(255,255,255,0.70)',

  // Accent - Tarot web parity (lavender-charcoal)
  accent:        '#8B7AA8',
  accentDark:    '#5D4E75',
  accentLight:   'rgba(230,223,239,0.25)',
  accentMid:     'rgba(201,229,233,0.25)',
  accentSubtle:  'rgba(230,223,239,0.12)',
  accentGlow:    'rgba(139,122,168,0.24)',

  // Rose accent (Gratitude screen)
  roseAccent:    '#E54F80',
  roseDark:      '#C4386A',
  roseGlow:      'rgba(229,79,128,0.35)',

  // Text — matches web exactly
  textPrimary:   '#4A4A4A',
  textSecondary: '#7A7A7A',
  textMuted:     '#999999',

  // Borders - web tarot cards use very soft charcoal borders
  border:        'rgba(74,74,74,0.08)',
  borderSubtle:  'rgba(74,74,74,0.05)',

  // Tab bar
  tabBarBg:      'rgba(255,255,255,0.85)',
  tabBarBorder:  'rgba(230,223,239,0.20)',

  // Status / utility
  white:         '#FFFFFF',
  error:         '#EF4444',
  success:       '#06D6A0',

  // Compatibility tokens
  inputBg:           'rgba(230,223,239,0.12)',
  textPlaceholder:   '#BBBBBB',
  surfaceStrong:     'rgba(255,255,255,0.92)',
  surfaceBorderSoft: 'rgba(74,74,74,0.08)',
  surfaceInteractive:'rgba(255,255,255,0.80)',
};

export const DarkColors: typeof Colors = {
  // Base
  bg:            '#0F0F0F',
  cardBg:        'rgba(28,28,28,0.80)',
  surfaceSoft:   'rgba(28,28,28,0.70)',

  // Accent — white on dark (Threads dark mode)
  accent:        '#FFFFFF',
  accentDark:    '#E0E0E0',
  accentLight:   'rgba(255,255,255,0.10)',
  accentMid:     'rgba(255,255,255,0.16)',
  accentSubtle:  'rgba(255,255,255,0.06)',
  accentGlow:    'rgba(255,255,255,0.20)',

  // Rose accent (Gratitude screen)
  roseAccent:    '#F06B96',
  roseDark:      '#E54F80',
  roseGlow:      'rgba(240,107,150,0.35)',

  // Text
  textPrimary:   '#F5F5F5',
  textSecondary: '#A0A0A0',
  textMuted:     '#6B6B6B',

  // Borders
  border:        'rgba(255,255,255,0.12)',
  borderSubtle:  'rgba(255,255,255,0.07)',

  // Tab bar
  tabBarBg:      'rgba(15,15,15,0.92)',
  tabBarBorder:  'rgba(255,255,255,0.12)',

  // Status / utility
  white:         '#FFFFFF',
  error:         '#F87171',
  success:       '#34D399',

  // Compatibility tokens
  inputBg:           'rgba(255,255,255,0.08)',
  textPlaceholder:   '#6B6B6B',
  surfaceStrong:     'rgba(22,22,22,0.95)',
  surfaceBorderSoft: 'rgba(45,45,45,0.92)',
  surfaceInteractive:'rgba(32,32,32,0.85)',
};

export const Gradients = {
  home:      ['#F9F5F1', '#FBE7D5'] as const,
  journal:   ['#F9F5F1', '#EDE8E3'] as const,
  tarot:     ['#F9F5F1', '#E6DFEF'] as const,
  gratitude: ['#FFF5F8', '#FFEEF4', '#FFF0FA'] as const,
  profile:   ['#F9F5F1', '#EDE8E3'] as const,
};

export const AccentGradient = ['#0F0F0F', '#000000'] as const;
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
  sm: 12,
  md: 16,
  lg: 24,
  xl: 28,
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
    shadowOpacity: Platform.OS === 'ios' ? 0.06 : 0,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  medium: {
    shadowOpacity: Platform.OS === 'ios' ? 0.08 : 0,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
} as const;
