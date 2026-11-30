import { canTransition, isTerminalSessionStatus, transitionSession } from './session-machine';
import type { SessionCommand, SessionStatus } from './types';

describe('session lifecycle', () => {
  it('supports a regular overnight session', () => {
    expect(transitionSession('draft', { type: 'PREPARE' })).toBe('preparing');
    expect(transitionSession('preparing', { type: 'START', atUtc: '2026-01-01T22:00:00Z' })).toBe('recording');
    expect(transitionSession('recording', { type: 'PAUSE' })).toBe('paused');
    expect(transitionSession('paused', { type: 'RESUME', atUtc: '2026-01-01T23:00:00Z' })).toBe('recording');
    expect(transitionSession('recording', { type: 'STOP' })).toBe('finalising');
    expect(transitionSession('finalising', { type: 'COMPLETE', atUtc: '2026-01-02T06:00:00Z' })).toBe('completed');
  });

  it.each([
    ['recording', { type: 'INTERRUPT', reason: 'phone_call' }, 'interrupted'],
    ['interrupted', { type: 'RECOVER', atUtc: '2026-01-02T01:00:00Z' }, 'recording'],
    ['preparing', { type: 'FAIL', reason: 'permission denied' }, 'failed'],
    ['completed', { type: 'DELETE' }, 'deleted'],
    ['failed', { type: 'DELETE' }, 'deleted'],
  ] as Array<[SessionStatus, SessionCommand, SessionStatus]>)('%s -> %s', (from, command, target) => {
    expect(transitionSession(from, command)).toBe(target);
  });

  it('rejects every command after deletion', () => {
    const commands: SessionCommand[] = [
      { type: 'PREPARE' }, { type: 'START', atUtc: '2026-01-01T00:00:00Z' },
      { type: 'PAUSE' }, { type: 'RESUME', atUtc: '2026-01-01T00:00:00Z' },
      { type: 'INTERRUPT', reason: 'unknown' }, { type: 'RECOVER', atUtc: '2026-01-01T00:00:00Z' },
      { type: 'STOP' }, { type: 'COMPLETE', atUtc: '2026-01-01T00:00:00Z' },
      { type: 'FAIL', reason: 'x' }, { type: 'DELETE' },
    ];
    for (const command of commands) {
      expect(canTransition('deleted', command.type)).toBe(false);
      expect(() => transitionSession('deleted', command)).toThrow();
    }
  });

  it('identifies terminal states explicitly', () => {
    expect(isTerminalSessionStatus('completed')).toBe(true);
    expect(isTerminalSessionStatus('failed')).toBe(true);
    expect(isTerminalSessionStatus('deleted')).toBe(true);
    expect(isTerminalSessionStatus('interrupted')).toBe(false);
  });
});
