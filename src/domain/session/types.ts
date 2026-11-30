export type SessionStatus =
  | 'draft'
  | 'preparing'
  | 'recording'
  | 'paused'
  | 'interrupted'
  | 'finalising'
  | 'completed'
  | 'failed'
  | 'deleted';

export type InterruptionReason =
  | 'phone_call'
  | 'audio_route_change'
  | 'microphone_unavailable'
  | 'permission_revoked'
  | 'process_recovery'
  | 'low_storage'
  | 'thermal'
  | 'unknown';

export interface SleepSession {
  readonly id: string;
  readonly status: SessionStatus;
  readonly startedAtUtc: string | null;
  readonly endedAtUtc: string | null;
  readonly timezoneId: string;
  readonly consentVersion: string;
  readonly lastCommittedAudioAtUtc: string | null;
  readonly capturedSeconds: number;
  readonly gapCount: number;
  readonly failureReason: string | null;
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string;
}

export type SessionCommand =
  | { readonly type: 'PREPARE' }
  | { readonly type: 'START'; readonly atUtc: string }
  | { readonly type: 'PAUSE' }
  | { readonly type: 'RESUME'; readonly atUtc: string }
  | { readonly type: 'INTERRUPT'; readonly reason: InterruptionReason }
  | { readonly type: 'RECOVER'; readonly atUtc: string }
  | { readonly type: 'STOP' }
  | { readonly type: 'FINALISE' }
  | { readonly type: 'COMPLETE'; readonly atUtc: string }
  | { readonly type: 'FAIL'; readonly reason: string }
  | { readonly type: 'DELETE' };

export class InvalidSessionTransitionError extends Error {
  constructor(status: SessionStatus, command: SessionCommand['type']) {
    super(`Cannot apply ${command} while session is ${status}`);
    this.name = 'InvalidSessionTransitionError';
  }
}
