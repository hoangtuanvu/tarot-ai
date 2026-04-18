import { describe, expect, it, jest } from '@jest/globals';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  multiRemove: jest.fn(),
}));

jest.mock('./googleSignIn', () => ({
  runGoogleNativeSignIn: jest.fn(),
}));

jest.mock('expo-constants', () => ({
  expoConfig: { extra: {} },
  manifest: undefined,
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

import { buildAgentQueryPayload, buildClarificationPayload } from './api';
import { authApi } from './api';
import { agentApi, readingsApi } from './api';

describe('buildAgentQueryPayload', () => {
  it('adds default deck_id and maps legacy spread key to spread_id', () => {
    expect(
      buildAgentQueryPayload({ question: 'What should I focus on?', spread: 'single' })
    ).toEqual({
      question: 'What should I focus on?',
      deck_id: 1,
      spread_id: 'single-card',
    });
  });

  it('keeps caller deck_id and maps three_card spread', () => {
    expect(
      buildAgentQueryPayload({ question: 'How can I heal?', spread: 'three_card', deck_id: 3 })
    ).toEqual({
      question: 'How can I heal?',
      deck_id: 3,
      spread_id: 'three-card',
    });
  });

  it('prefers explicit spread_id when provided', () => {
    expect(
      buildAgentQueryPayload({
        question: 'Should I pause?',
        spread: 'daily',
        spread_id: 'clarity-three',
      })
    ).toEqual({
      question: 'Should I pause?',
      deck_id: 1,
      spread_id: 'clarity-three',
    });
  });

  it('exposes a dedicated dev sign-in helper for backend-issued JWTs', () => {
    expect(typeof (authApi as unknown as { signInDev?: unknown }).signInDev).toBe('function');
  });

  it('builds clarification payload with explicit spread id', () => {
    expect(
      buildClarificationPayload({
        question: 'What should I clarify?',
        spread_id: 'clarity-three',
      })
    ).toEqual({
      question: 'What should I clarify?',
      deck_id: 1,
      spread_id: 'clarity-three',
    });
  });

  it('builds clarification payload from legacy spread key', () => {
    expect(
      buildClarificationPayload({
        question: 'What should I clarify next?',
        spread: 'three_card',
        deck_id: 5,
      })
    ).toEqual({
      question: 'What should I clarify next?',
      deck_id: 5,
      spread_id: 'three-card',
    });
  });

  it('exposes tarot finalize endpoint helper', () => {
    expect(typeof (agentApi as unknown as { finalize?: unknown }).finalize).toBe('function');
  });

  it('includes spread_object when provided for custom spread query', () => {
    expect(
      buildAgentQueryPayload({
        question: 'Nha toi nen di choi vao ngay mai khong?',
        spread_id: 'custom-go-out',
        spread_object: {
          id: 'custom-go-out',
          name: 'Di choi hay khong',
          description: 'Phan tich quyet dinh di choi.',
          positions: ['Tam trang hien tai', 'Yeu to can nhac', 'Huong hanh dong'],
        },
      }),
    ).toEqual({
      question: 'Nha toi nen di choi vao ngay mai khong?',
      deck_id: 1,
      spread_id: 'custom-go-out',
      spread_object: {
        id: 'custom-go-out',
        name: 'Di choi hay khong',
        description: 'Phan tich quyet dinh di choi.',
        positions: ['Tam trang hien tai', 'Yeu to can nhac', 'Huong hanh dong'],
      },
    });
  });

  it('includes spread_object for clarification payloads', () => {
    expect(
      buildClarificationPayload({
        question: 'Dieu gi minh can lam ro tiep theo?',
        spread_id: 'custom-clarify',
        spread_object: {
          id: 'custom-clarify',
          name: 'Lam ro huong di',
          description: 'Giai ma thong diep va hanh dong.',
          positions: ['Cot loi', 'Buoc tiep', 'Ket qua'],
        },
      }),
    ).toEqual({
      question: 'Dieu gi minh can lam ro tiep theo?',
      deck_id: 1,
      spread_id: 'custom-clarify',
      spread_object: {
        id: 'custom-clarify',
        name: 'Lam ro huong di',
        description: 'Giai ma thong diep va hanh dong.',
        positions: ['Cot loi', 'Buoc tiep', 'Ket qua'],
      },
    });
  });

  it('exposes tarot reveal-card endpoint helper', () => {
    expect(typeof (agentApi as unknown as { revealCard?: unknown }).revealCard).toBe('function');
  });

  it('exposes tarot clarification endpoint helpers', () => {
    expect(typeof (agentApi as unknown as { suggestClarifyQuestions?: unknown }).suggestClarifyQuestions).toBe('function');
    expect(typeof (agentApi as unknown as { suggestClarifySpreads?: unknown }).suggestClarifySpreads).toBe('function');
    expect(typeof (agentApi as unknown as { createClarification?: unknown }).createClarification).toBe('function');
  });

  it('exposes tarot share creation helper on readings API', () => {
    expect(typeof (readingsApi as unknown as { createShare?: unknown }).createShare).toBe('function');
  });
});
