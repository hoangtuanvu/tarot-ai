import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeProvider, useTheme } from '../../constants/ThemeContext';
import { Gradients, DarkGradients } from '../../constants/theme';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
}));

let capturedTheme: ReturnType<typeof useTheme>;

function TestConsumer() {
  capturedTheme = useTheme();
  return null;
}

function renderWithProvider() {
  TestRenderer.create(
    <ThemeProvider>
      <TestConsumer />
    </ThemeProvider>
  );
}

describe('useTheme gradients', () => {
  it('exposes gradients property', () => {
    act(() => { renderWithProvider(); });
    expect(capturedTheme.gradients).toBeDefined();
  });

  it('returns light Gradients when mode is light', async () => {
    act(() => { renderWithProvider(); });
    await act(async () => { capturedTheme.setMode('light'); });
    expect(capturedTheme.gradients.home).toEqual(Gradients.home);
  });

  it('returns DarkGradients when mode is dark', async () => {
    act(() => { renderWithProvider(); });
    await act(async () => { capturedTheme.setMode('dark'); });
    expect(capturedTheme.gradients.home).toEqual(DarkGradients.home);
  });
});

