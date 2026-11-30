import { canTransition, transitionSession } from './sessionMachine';
import type { SessionCommand, SessionStatus } from './types';

describe('all supported session transitions', () => {
  const cases: Array<[SessionStatus, SessionCommand, SessionStatus]> = [
    ['draft', { type: 'PREPARE' }, 'preparing'],
    ['preparing', { type: 'START', atUtc: '2026-01-01T20:00:00.000Z' }, 'recording'],
    ['preparing', { type: 'FAIL', reason: 'permission denied' }, 'failed'],
    ['recording', { type: 'PAUSE' }, 'paused'],
    ['recording', { type: 'INTERRUPT', reason: 'phone_call' }, 'interrupted'],
    ['recording', { type: 'STOP' }, 'finalising'],
    ['recording', { type: 'FAIL', reason: 'storage failure' }, 'failed'],
    ['paused', { type: 'RESUME', atUtc: '2026-01-01T21:00:00.000Z' }, 'recording'],
    ['paused', { type: 'INTERRUPT', reason: 'audio_route_change' }, 'interrupted'],
    ['paused', { type: 'STOP' }, 'finalising'],
    ['interrupted', { type: 'RECOVER', atUtc: '2026-01-01T22:00:00.000Z' }, 'recording'],
    ['interrupted', { type: 'STOP' }, 'finalising'],
    ['interrupted', { type: 'FAIL', reason: 'not recoverable' }, 'failed'],
    ['finalising', { type: 'COMPLETE', atUtc: '2026-01-02T06:00:00.000Z' }, 'completed'],
    ['finalising', { type: 'FAIL', reason: 'manifest invalid' }, 'failed'],
    ['completed', { type: 'DELETE' }, 'deleted'],
    ['failed', { type: 'DELETE' }, 'deleted'],
    ['draft', { type: 'DELETE' }, 'deleted'],
  ];

  it.each(cases)('%s + %s transitions to %s', (from, command, expected) => {
    expect(canTransition(from, command.type)).toBe(true);
    expect(transitionSession(from, command)).toBe(expected);
  });

  it('rejects every unsupported transition from deleted', () => {
    const commands: SessionCommand[] = [
      { type: 'PREPARE' },
      { type: 'START', atUtc: '2026-01-01T20:00:00.000Z' },
      { type: 'PAUSE' },
      { type: 'RESUME', atUtc: '2026-01-01T20:00:00.000Z' },
      { type: 'INTERRUPT', reason: 'unknown' },
      { type: 'RECOVER', atUtc: '2026-01-01T20:00:00.000Z' },
      { type: 'STOP' },
      { type: 'COMPLETE', atUtc: '2026-01-01T20:00:00.000Z' },
      { type: 'FAIL', reason: 'failure' },
      { type: 'DELETE' },
    ];
    for (const command of commands) {
      expect(canTransition('deleted', command.type)).toBe(false);
      expect(() => transitionSession('deleted', command)).toThrow();
    }
  });
});
