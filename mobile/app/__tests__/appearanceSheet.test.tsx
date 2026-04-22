import React from 'react';
import { Pressable } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { AppearanceSheet } from '../../components/AppearanceSheet';

const mockSetMode = jest.fn();
const mockOnClose = jest.fn();

jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    mode: 'auto',
    isDark: false,
    setMode: mockSetMode,
    colors: {
      cardBg: '#ffffff',
      border: 'rgba(74,74,74,0.08)',
      borderSubtle: 'rgba(74,74,74,0.05)',
      textPrimary: '#4a4a4a',
      textMuted: '#999999',
      accent: '#8479C8',
      accentLight: 'rgba(162,152,210,0.18)',
    },
    gradients: {
      home: ['#F9F5F1', '#FBE7D5'],
      journal: ['#F9F5F1', '#EDE8E3'],
      tarot: ['#F5F0FF', '#EBF6FF'],
      gratitude: ['#FFF0F8', '#F5EDFF', '#EBF6FF'],
      profile: ['#F9F5F1', '#EDE8E3'],
    },
  }),
}));

describe('AppearanceSheet', () => {
  beforeEach(() => {
    mockSetMode.mockClear();
    mockOnClose.mockClear();
  });

  it('renders all 3 mode options when visible', () => {
    let renderer: TestRenderer.ReactTestRenderer;
    act(() => {
      renderer = TestRenderer.create(<AppearanceSheet visible={true} onClose={mockOnClose} />);
    });
    const output = JSON.stringify(renderer!.toJSON());
    expect(output).toContain('Light');
    expect(output).toContain('Dark');
    expect(output).toContain('Use System');
  });

  it('calls setMode("light") and onClose when Light is pressed', () => {
    let renderer: TestRenderer.ReactTestRenderer;
    act(() => {
      renderer = TestRenderer.create(<AppearanceSheet visible={true} onClose={mockOnClose} />);
    });
    // Pressable[0] = backdrop, [1] = Light, [2] = Dark, [3] = Auto
    const pressables = renderer!.root.findAllByType(Pressable);
    act(() => { pressables[1].props.onPress(); });
    expect(mockSetMode).toHaveBeenCalledWith('light');
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('calls setMode("dark") and onClose when Dark is pressed', () => {
    let renderer: TestRenderer.ReactTestRenderer;
    act(() => {
      renderer = TestRenderer.create(<AppearanceSheet visible={true} onClose={mockOnClose} />);
    });
    const pressables = renderer!.root.findAllByType(Pressable);
    act(() => { pressables[2].props.onPress(); });
    expect(mockSetMode).toHaveBeenCalledWith('dark');
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('calls setMode("auto") and onClose when Use System is pressed', () => {
    let renderer: TestRenderer.ReactTestRenderer;
    act(() => {
      renderer = TestRenderer.create(<AppearanceSheet visible={true} onClose={mockOnClose} />);
    });
    const pressables = renderer!.root.findAllByType(Pressable);
    act(() => { pressables[3].props.onPress(); });
    expect(mockSetMode).toHaveBeenCalledWith('auto');
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });
});
