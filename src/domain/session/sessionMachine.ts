import {
  InvalidSessionTransitionError,
  type SessionCommand,
  type SessionStatus,
} from './types';

const transitions: Record<SessionStatus, readonly SessionCommand['type'][]> = {
  draft: ['PREPARE', 'DELETE'],
  preparing: ['START', 'FAIL', 'DELETE'],
  recording: ['PAUSE', 'INTERRUPT', 'STOP', 'FAIL', 'DELETE'],
  paused: ['RESUME', 'STOP', 'INTERRUPT', 'DELETE'],
  interrupted: ['RECOVER', 'STOP', 'FAIL', 'DELETE'],
  finalising: ['COMPLETE', 'FAIL', 'DELETE'],
  completed: ['DELETE'],
  failed: ['DELETE'],
  deleted: [],
};

export function canTransition(
  status: SessionStatus,
  command: SessionCommand['type'],
): boolean {
  return transitions[status].includes(command);
}

export function transitionSession(
  status: SessionStatus,
  command: SessionCommand,
): SessionStatus {
  if (!canTransition(status, command.type)) {
    throw new InvalidSessionTransitionError(status, command.type);
  }

  switch (command.type) {
    case 'PREPARE':
      return 'preparing';
    case 'START':
    case 'RESUME':
    case 'RECOVER':
      return 'recording';
    case 'PAUSE':
      return 'paused';
    case 'INTERRUPT':
      return 'interrupted';
    case 'STOP':
      return 'finalising';
    case 'FINALISE':
      return 'finalising';
    case 'COMPLETE':
      return 'completed';
    case 'FAIL':
      return 'failed';
    case 'DELETE':
      return 'deleted';
    default: {
      const exhaustive: never = command;
      return exhaustive;
    }
  }
}

export function isTerminalSessionStatus(status: SessionStatus): boolean {
  return status === 'completed' || status === 'failed' || status === 'deleted';
}
