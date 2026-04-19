import React from 'react';
import { Text, TextInput, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

const mockEmotionChip = jest.fn(
  ({ label }: { label: string; onPress?: () => void; selected?: boolean }) => (
    <View testID="emotion-chip"><Text>{label}</Text></View>
  ),
);
const mockHealingButton = jest.fn(
  ({ title }: { title?: string; onPress?: () => void; disabled?: boolean }) => (
    <View testID="healing-button">{title ? <Text>{title}</Text> : null}</View>
  ),
);

const mockUseQuery = jest.fn();
const mockUseMutation = jest.fn();
const mockMutate = jest.fn();

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      if (key.startsWith('journal.emotions.')) {
        return `LOC_${key.split('.').pop()?.toUpperCase()}`;
      }
      if (key === 'numerology.birthDateInvalid') {
        return 'Invalid birth date format';
      }
      return key;
    },
    i18n: {
      language: 'en',
    },
  }),
}));

jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      bg: '#f9f5f1',
      cardBg: '#ffffff',
      inputBg: '#f5f0eb',
      subtleBg: '#f8f4ef',
      border: '#e8e0d8',
      borderMed: '#d4c9be',
      textPrimary: '#4a4a4a',
      textSecondary: '#6a5f56',
      textMuted: '#746a61',
      textPlaceholder: '#b0a3c2',
      accent: '#7c3aed',
      accentLight: 'rgba(124, 58, 237, 0.14)',
      error: '#ef4444',
    },
  }),
}));

jest.mock('../../components/GradientScreen', () => ({
  GradientScreen: ({ children }: { children: React.ReactNode }) => {
    const React = require('react');
    const { View } = require('react-native');
    return React.createElement(View, null, children);
  },
}));

jest.mock('../../components/HealingCard', () => ({
  HealingCard: ({ children }: { children: React.ReactNode }) => {
    const React = require('react');
    const { View } = require('react-native');
    return React.createElement(View, null, children);
  },
}));

jest.mock('../../components/EmotionChip', () => ({
  EmotionChip: (props: { label: string; onPress?: () => void; selected?: boolean }) => mockEmotionChip(props),
}));

jest.mock('../../components/HealingButton', () => ({
  HealingButton: (props: { title?: string; onPress?: () => void; disabled?: boolean }) => mockHealingButton(props),
}));

jest.mock('../../components/ScreenHeader', () => ({
  ScreenHeader: ({ title }: { title: string }) => {
    const React = require('react');
    const { Text } = require('react-native');
    return React.createElement(Text, null, title);
  },
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => {
    const React = require('react');
    const { View } = require('react-native');
    return React.createElement(View, null, children);
  },
}));

jest.mock('@tanstack/react-query', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
  useMutation: (...args: unknown[]) => mockUseMutation(...args),
  useQueryClient: () => ({
    invalidateQueries: jest.fn().mockResolvedValue(undefined),
  }),
}));

jest.mock('../../services/api', () => ({
  journalApi: {
    list: jest.fn(),
    create: jest.fn(),
  },
  numerologyApi: {
    getProfile: jest.fn(),
    createProfile: jest.fn(),
    getDailyReading: jest.fn(),
  },
}));

describe('journal and numerology behavior', () => {
  beforeEach(() => {
    mockEmotionChip.mockClear();
    mockHealingButton.mockClear();
    mockUseQuery.mockReset();
    mockUseMutation.mockReset();
    mockMutate.mockReset();
  });

  it('submits guided reflection with a stable emotion key and composed note', () => {
    mockUseQuery.mockReturnValue({
      data: { entries: [], total: 0, today_count: 0 },
      isLoading: false,
      isError: false,
      error: null,
      refetch: jest.fn(),
    });
    mockUseMutation.mockReturnValue({
      mutate: mockMutate,
      isPending: false,
      isError: false,
      error: null,
    });

    const JournalScreen = require('../(tabs)/journal').default;

    const renderer = TestRenderer.create(<JournalScreen />);

    const overwhelmedChipCall = mockEmotionChip.mock.calls.find(
      (call) => call?.[0]?.label === 'LOC_OVERWHELMED',
    );
    expect(overwhelmedChipCall).toBeDefined();

    act(() => {
      overwhelmedChipCall?.[0]?.onPress?.();
    });

    const startReflectionCalls = mockHealingButton.mock.calls.filter(
      (call) => call?.[0]?.title === 'journal.startReflection',
    );
    const startReflectionCall = startReflectionCalls[startReflectionCalls.length - 1];
    expect(startReflectionCall).toBeDefined();

    act(() => {
      startReflectionCall?.[0]?.onPress?.();
    });

    const stepOneInput = renderer.root.findAllByType(TextInput)[0];
    act(() => {
      stepOneInput?.props?.onChangeText?.('I feel pressure from work today.');
    });

    const continueCalls = mockHealingButton.mock.calls.filter(
      (call) => call?.[0]?.title === 'journal.continue',
    );
    const continueCall = continueCalls[continueCalls.length - 1];
    expect(continueCall).toBeDefined();

    act(() => {
      continueCall?.[0]?.onPress?.();
    });

    const stepInputs = renderer.root.findAllByType(TextInput);
    act(() => {
      stepInputs[0]?.props?.onChangeText?.('I can control my next small action.');
      stepInputs[1]?.props?.onChangeText?.('Take a short walk at noon.');
    });

    const saveButtonCalls = mockHealingButton.mock.calls.filter(
      (call) => call?.[0]?.title === 'journal.saveEntry',
    );
    const saveButtonCall = saveButtonCalls[saveButtonCalls.length - 1];
    expect(saveButtonCall).toBeDefined();

    act(() => {
      saveButtonCall?.[0]?.onPress?.();
    });

    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        emotion_label: 'overwhelmed',
        note: expect.stringContaining('I feel pressure from work today.'),
      }),
    );
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        note: expect.stringContaining('I can control my next small action.'),
      }),
    );
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        note: expect.stringContaining('Take a short walk at noon.'),
      }),
    );
  });

  it('exposes full web emotion set for journal selection', () => {
    mockUseQuery.mockReturnValue({
      data: { entries: [], total: 0, today_count: 0 },
      isLoading: false,
      isError: false,
      error: null,
      refetch: jest.fn(),
    });
    mockUseMutation.mockReturnValue({
      mutate: mockMutate,
      isPending: false,
      isError: false,
      error: null,
    });

    const JournalScreen = require('../(tabs)/journal').default;
    TestRenderer.create(<JournalScreen />);

    expect(mockEmotionChip).toHaveBeenCalledTimes(12);
    const labels = mockEmotionChip.mock.calls.map((call) => call?.[0]?.label);
    expect(labels).toContain('LOC_PEACEFUL');
    expect(labels).toContain('LOC_OVERWHELMED');
    expect(labels).toContain('LOC_SERENE');
  });

  it('blocks numerology submit when birth date format is invalid', () => {
    mockUseQuery.mockImplementation(({ queryKey }: { queryKey: string[] }) => {
      if (queryKey[0] === 'numerologyProfile') {
        return {
          data: null,
          isLoading: false,
          isError: false,
          error: null,
          refetch: jest.fn(),
        };
      }

      return {
        data: null,
        isLoading: false,
        isError: false,
        error: null,
        refetch: jest.fn(),
      };
    });
    mockUseMutation.mockReturnValue({
      mutate: mockMutate,
      isPending: false,
      isError: false,
      error: null,
    });

    const NumerologyScreen = require('../numerology/index').default;

    const renderer = TestRenderer.create(<NumerologyScreen />);
    const inputs = renderer.root.findAllByType(TextInput);

    act(() => {
      inputs[0]?.props?.onChangeText?.('Taylor Moon');
      inputs[1]?.props?.onChangeText?.('04/18/2026');
    });

    const createProfileButtonCalls = mockHealingButton.mock.calls.filter(
      (call) => call?.[0]?.title === 'numerology.createProfile',
    );
    const createProfileButtonCall = createProfileButtonCalls[createProfileButtonCalls.length - 1];
    expect(createProfileButtonCall).toBeDefined();

    act(() => {
      createProfileButtonCall?.[0]?.onPress?.();
    });

    expect(mockMutate).not.toHaveBeenCalled();
    const allText = renderer.root
      .findAllByType(Text)
      .map((node: { props: { children: unknown } }) => node.props.children)
      .flat();
    expect(allText).toContain('Invalid birth date format');
  });
});
