import type { AudioEvent } from '../events/types';
import type { SleepSession } from '../session/types';

export interface MorningReport {
  readonly sessionId: string;
  readonly startedAtUtc: string | null;
  readonly endedAtUtc: string | null;
  readonly elapsedSeconds: number;
  readonly capturedSeconds: number;
  readonly gapCount: number;
  readonly snoringCandidateCount: number;
  readonly snoringCandidateDurationSeconds: number;
  readonly reviewedEventCount: number;
}

/** Build factual session totals without treating recording time as sleep time. */
export function buildMorningReport(session: SleepSession, events: readonly AudioEvent[]): MorningReport {
  const sessionEvents = events.filter((event) => event.sessionId === session.id);
  const elapsedSeconds = session.startedAtUtc && session.endedAtUtc
    ? Math.max(0, Math.floor((Date.parse(session.endedAtUtc) - Date.parse(session.startedAtUtc)) / 1000))
    : 0;
  return {
    sessionId: session.id,
    startedAtUtc: session.startedAtUtc,
    endedAtUtc: session.endedAtUtc,
    elapsedSeconds,
    capturedSeconds: session.capturedSeconds,
    gapCount: session.gapCount,
    snoringCandidateCount: sessionEvents.length,
    snoringCandidateDurationSeconds: Math.round(sessionEvents.reduce((sum, event) => sum + event.durationMs, 0) / 1000),
    reviewedEventCount: sessionEvents.filter((event) => event.reviewState !== 'unreviewed').length,
  };
}
