import {
  canTransition,
  isTerminalSessionStatus,
  transitionSession,
} from './sessionMachine';
import { InvalidSessionTransitionError } from './types';

describe('session state machine', () => {
  it('allows the normal recording lifecycle', () => {
    expect(transitionSession('draft', { type: 'PREPARE' })).toBe('preparing');
    expect(transitionSession('preparing', {
      type: 'START',
      atUtc: '2026-01-01T21:00:00.000Z',
    })).toBe('recording');
    expect(transitionSession('recording', { type: 'PAUSE' })).toBe('paused');
    expect(transitionSession('paused', {
      type: 'RESUME',
      atUtc: '2026-01-01T22:00:00.000Z',
    })).toBe('recording');
    expect(transitionSession('recording', { type: 'STOP' })).toBe('finalising');
    expect(transitionSession('finalising', {
      type: 'COMPLETE',
      atUtc: '2026-01-02T06:00:00.000Z',
    })).toBe('completed');
  });

  it('does not allow capture to restart after completion', () => {
    expect(canTransition('completed', 'START')).toBe(false);
    expect(() => transitionSession('completed', {
      type: 'START',
      atUtc: '2026-01-02T06:00:00.000Z',
    })).toThrow(InvalidSessionTransitionError);
  });

  it('makes terminal status explicit', () => {
    expect(isTerminalSessionStatus('completed')).toBe(true);
    expect(isTerminalSessionStatus('failed')).toBe(true);
    expect(isTerminalSessionStatus('deleted')).toBe(true);
    expect(isTerminalSessionStatus('interrupted')).toBe(false);
  });
});
