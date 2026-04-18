import { Platform } from 'react-native';

export const Colors = {
  // Backgrounds — warm healing tones
  bg: '#F9F5F1',
  cardBg: '#FFFFFF',
  inputBg: '#F5F0EB',
  subtleBg: '#F8F4EF',

  // Text
  textPrimary: '#4A4A4A',
  textSecondary: '#6A5F56',
  textTertiary: '#6B5A7E',
  textMuted: '#746A61',
  textPlaceholder: '#B0A3C2',

  // Accent — mystic purple/gold
  accent: '#7B68A6',
  accentLight: 'rgba(123, 104, 166, 0.14)',
  accentMid: 'rgba(123, 104, 166, 0.22)',
  accentSubtle: 'rgba(123, 104, 166, 0.06)',
  gold: '#D4A853',
  goldLight: 'rgba(212, 168, 83, 0.14)',

  // Semantic
  error: '#EF4444',
  errorBg: 'rgba(239, 68, 68, 0.06)',
  errorText: '#B91C1C',
  success: '#10B981',
  successBg: 'rgba(16, 185, 129, 0.1)',
  warning: '#F59E0B',
  warningBg: 'rgba(245, 158, 11, 0.1)',

  // Borders
  border: '#E8E0D8',
  borderMed: '#D4C9BE',

  // Tab bar
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#E8E0D8',

  // Badge
  badgeRed: '#EF4444',

  // Modal
  modalBg: '#FFFFFF',
  overlay: 'rgba(45, 27, 78, 0.5)',
};

export const DarkColors: typeof Colors = {
  bg: '#1A1025',
  cardBg: '#241735',
  inputBg: '#2D1F42',
  subtleBg: '#1F1530',

  textPrimary: '#F0E6FF',
  textSecondary: '#D4C4E8',
  textTertiary: '#B0A0C8',
  textMuted: '#8E7FA3',
  textPlaceholder: '#6B5A7E',

  accent: '#9B8CC4',
  accentLight: 'rgba(155, 140, 196, 0.14)',
  accentMid: 'rgba(155, 140, 196, 0.22)',
  accentSubtle: 'rgba(155, 140, 196, 0.06)',
  gold: '#E8C468',
  goldLight: 'rgba(232, 196, 104, 0.14)',

  error: '#F87171',
  errorBg: 'rgba(248, 113, 113, 0.1)',
  errorText: '#FCA5A5',
  success: '#34D399',
  successBg: 'rgba(52, 211, 153, 0.1)',
  warning: '#FBBF24',
  warningBg: 'rgba(251, 191, 36, 0.1)',

  border: '#3D2B55',
  borderMed: '#4A3666',

  tabBarBg: '#1A1025',
  tabBarBorder: '#2D1F42',

  badgeRed: '#F87171',

  modalBg: '#241735',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

export const Gradients = {
  home: ['#E9DFD2', '#F9F5F1'],
  journal: ['#F9F5F1', '#EDE8E3', '#E8E3E0'],
  tarot: ['#D4C5E8', '#B8E5E8'],
  gratitude: ['#F9F5F1', '#FFEAE2'],
  profile: ['#E6DFEF', '#F0EBF5'],
} as const;
