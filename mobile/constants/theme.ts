import { Platform } from 'react-native';

export const Colors = {
  // Base — warm beige (web: #F9F5F1)
  bg:            '#F9F5F1',
  cardBg:        'rgba(255,255,255,0.80)',
  surfaceSoft:   'rgba(255,255,255,0.70)',

  // Accent - Dreamy Celestial (violet → teal)
  accent:        '#8479C8',
  accentDark:    '#6458A0',
  accentLight:   'rgba(162,152,210,0.18)',
  accentMid:     'rgba(106,196,196,0.22)',
  accentSubtle:  'rgba(162,152,210,0.10)',
  accentGlow:    'rgba(132,121,200,0.28)',

  // Teal accent (progress bars, energy card, badges)
  accentTeal:        '#6AC4C4',
  accentTealGlow:    'rgba(106,196,196,0.28)',
  accentTealSubtle:  'rgba(106,196,196,0.12)',

  // Rose accent (Gratitude screen) — softened
  roseAccent:    '#EC8CAE',
  roseDark:      '#D06A90',
  roseGlow:      'rgba(236,140,174,0.30)',

  // Text — unchanged
  textPrimary:   '#2D2D2D',
  textSecondary: '#555555',
  textMuted:     '#7A7A7A',

  // Borders — unchanged
  border:        'rgba(74,74,74,0.08)',
  borderSubtle:  'rgba(74,74,74,0.05)',

  // Tab bar — unchanged
  tabBarBg:      'rgba(255,255,255,0.85)',
  tabBarBorder:  'rgba(230,223,239,0.20)',

  // Status / utility — unchanged
  white:         '#FFFFFF',
  error:         '#EF4444',
  success:       '#06D6A0',

  // Gold — Numerology feature accent (matches web #B8860B)
  goldAccent:    '#B8860B',
  goldLight:     'rgba(184,134,11,0.13)',
  goldGlow:      'rgba(212,175,55,0.22)',
  goldBorder:    'rgba(184,134,11,0.28)',

  // Solid modal background (fully opaque for readability)
  modalBg:       '#FFFFFF',

  // Compatibility tokens — inputBg updated to match new accentSubtle; others unchanged
  inputBg:           'rgba(162,152,210,0.10)',
  textPlaceholder:   '#BBBBBB',
  surfaceStrong:     'rgba(255,255,255,0.92)',
  surfaceBorderSoft: 'rgba(74,74,74,0.08)',
  surfaceInteractive:'rgba(255,255,255,0.80)',
};

export const DarkColors: typeof Colors = {
  // Base — unchanged
  bg:            '#0F0F0F',
  cardBg:        'rgba(28,28,28,0.80)',
  surfaceSoft:   'rgba(28,28,28,0.70)',

  // Accent — soft periwinkle (not white)
  accent:        '#A49EE0',
  accentDark:    '#8A84C8',
  accentLight:   'rgba(164,158,224,0.16)',
  accentMid:     'rgba(106,196,196,0.20)',
  accentSubtle:  'rgba(164,158,224,0.10)',
  accentGlow:    'rgba(164,158,224,0.28)',

  // Teal accent
  accentTeal:        '#7AD4D4',
  accentTealGlow:    'rgba(122,212,212,0.28)',
  accentTealSubtle:  'rgba(122,212,212,0.12)',

  // Rose accent — softened
  roseAccent:    '#F0A0BE',
  roseDark:      '#D88AAA',
  roseGlow:      'rgba(240,160,190,0.30)',

  // Text — unchanged
  textPrimary:   '#F5F5F5',
  textSecondary: '#C0C0C0',
  textMuted:     '#8E8E8E',

  // Borders — unchanged
  border:        'rgba(255,255,255,0.12)',
  borderSubtle:  'rgba(255,255,255,0.07)',

  // Tab bar — unchanged
  tabBarBg:      'rgba(15,15,15,0.92)',
  tabBarBorder:  'rgba(255,255,255,0.12)',

  // Status / utility — unchanged
  white:         '#FFFFFF',
  error:         '#F87171',
  success:       '#34D399',

  // Gold — Numerology feature accent (lighter for dark mode)
  goldAccent:    '#D4B86A',
  goldLight:     'rgba(212,184,106,0.13)',
  goldGlow:      'rgba(212,184,106,0.22)',
  goldBorder:    'rgba(212,184,106,0.30)',

  // Solid modal background (fully opaque for readability)
  modalBg:       '#1C1C1E',

  // Compatibility tokens — unchanged
  inputBg:           'rgba(255,255,255,0.08)',
  textPlaceholder:   '#6B6B6B',
  surfaceStrong:     'rgba(22,22,22,0.95)',
  surfaceBorderSoft: 'rgba(45,45,45,0.92)',
  surfaceInteractive:'rgba(32,32,32,0.85)',
};

export const AccentGradient = ['#8479C8', '#6AC4C4'] as const;
export const RoseGradient   = ['#EC8CAE', '#D06A90'] as const;
export const GoldGradient   = ['#C9960C', '#D4AF37'] as const;

export const Gradients = {
  home:      ['#F9F5F1', '#FBE7D5'] as const,
  journal:   ['#F9F5F1', '#EDE8E3'] as const,
  tarot:     ['#F5F0FF', '#EBF6FF'] as const,
  gratitude: ['#FFF0F8', '#F5EDFF', '#EBF6FF'] as const,
  profile:   ['#F9F5F1', '#EDE8E3'] as const,
};

export const DarkGradients = {
  home:      ['#0F0F0F', '#1A1530'] as const,
  journal:   ['#0F0F0F', '#141414'] as const,
  tarot:     ['#0D0D1A', '#0F1A1A'] as const,
  gratitude: ['#1A0F18', '#150F1A', '#0F1A1A'] as const,
  profile:   ['#0F0F0F', '#141414'] as const,
} as const;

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
