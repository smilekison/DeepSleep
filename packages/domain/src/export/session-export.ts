export interface ExportSession {
  readonly id: string;
  readonly status: string;
  readonly startedAtUtc: string | null;
  readonly endedAtUtc: string | null;
  /** Seconds of audio actually captured; not sleep duration. */
  readonly durationSeconds: number;
}

export interface ExportEvent {
  readonly id: string;
  readonly type: string;
  readonly label: string;
  readonly startedAtUtc: string;
  readonly endedAtUtc: string;
  readonly durationMs: number;
  readonly score: number;
  readonly reviewState: string;
  readonly detail?: string | null;
}

export const SESSION_EXPORT_FORMAT = 'deepsleep-local-export/1';

/**
 * Portable local export. Only metadata and sound-event candidates are included: never audio,
 * and never fields beyond the allow-list below, so new internal fields cannot leak by accident.
 */
export function buildSessionExport(
  sessions: readonly ExportSession[],
  eventsBySession: Readonly<Record<string, readonly ExportEvent[]>>,
  exportedAtUtc: string,
) {
  return {
    format: SESSION_EXPORT_FORMAT,
    exportedAtUtc,
    notice:
      'Generated on this device. Contains no audio. Durations are recording coverage, not sleep time. ' +
      'Sound events are classifier candidates and are not a medical diagnosis.',
    sessions: sessions.map((session) => ({
      id: session.id,
      status: session.status,
      startedAtUtc: session.startedAtUtc,
      endedAtUtc: session.endedAtUtc,
      capturedSeconds: session.durationSeconds,
      events: (eventsBySession[session.id] ?? []).map((event) => ({
        id: event.id,
        type: event.type,
        label: event.label,
        startedAtUtc: event.startedAtUtc,
        endedAtUtc: event.endedAtUtc,
        durationMs: event.durationMs,
        score: event.score,
        reviewState: event.reviewState,
        ...(event.detail ? { detail: event.detail } : {}),
      })),
    })),
  };
}
