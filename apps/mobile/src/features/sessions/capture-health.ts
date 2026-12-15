export type HealthLevel = 'good' | 'attention' | 'problem' | 'neutral';

export interface CaptureHealthInput {
  readonly status: string;
  readonly startedAtUtc: string | null;
  readonly capturedSeconds: number;
  readonly lastCommittedAudioAtUtc: string | null;
  readonly gapCount: number;
  readonly detectionStatus: 'ready' | 'unavailable' | null;
  readonly nowMs: number;
}

export interface CaptureHealth {
  readonly level: HealthLevel;
  readonly headline: string;
  readonly detail: string;
  /** Captured audio as a share of time since start, 0-1; null when it cannot be known. */
  readonly coverage: number | null;
}

/** Audio is committed every ten seconds; this much silence while recording means something is wrong. */
export const STALE_AFTER_SECONDS = 60;

/**
 * Plain-language answer to "is it really recording?" Never claims sleep, only captured audio.
 * A recording whose audio has stopped advancing is reported as a problem, not as healthy.
 */
export function describeCaptureHealth(input: CaptureHealthInput): CaptureHealth {
  const started = input.startedAtUtc ? Date.parse(input.startedAtUtc) : NaN;
  const elapsed = Number.isFinite(started) ? Math.max(0, (input.nowMs - started) / 1000) : 0;
  const coverage = elapsed >= 60 ? Math.min(1, input.capturedSeconds / elapsed) : null;

  switch (input.status) {
    case 'preparing':
      return { level: 'neutral', headline: 'Getting ready', detail: 'Starting the microphone.', coverage: null };
    case 'paused':
      return { level: 'attention', headline: 'Paused', detail: 'Nothing is being heard until you resume.', coverage };
    case 'finalising':
      return { level: 'neutral', headline: 'Saving your night', detail: 'Please keep the app open for a moment.', coverage };
    case 'interrupted':
      return { level: 'problem', headline: 'Listening stopped unexpectedly', detail: 'Your phone interrupted the recording. What was captured is saved. Start again when you can.', coverage };
    case 'failed':
      return { level: 'problem', headline: 'Recording failed', detail: 'The recording could not continue. Check storage space and microphone access, then try again.', coverage };
    case 'recording': {
      const last = input.lastCommittedAudioAtUtc ? Date.parse(input.lastCommittedAudioAtUtc) : NaN;
      const sinceLast = Number.isFinite(last) ? (input.nowMs - last) / 1000 : elapsed;
      if (sinceLast > STALE_AFTER_SECONDS && elapsed > STALE_AFTER_SECONDS) {
        return { level: 'problem', headline: 'Audio has stopped saving', detail: 'No new audio was saved for over a minute. Stop and start a new session.', coverage };
      }
      if (input.gapCount > 0) {
        return { level: 'attention', headline: 'Listening, with gaps', detail: `${input.gapCount} interruption${input.gapCount === 1 ? '' : 's'} so far. Your report will show where audio is missing.`, coverage };
      }
      if (input.detectionStatus === 'unavailable') {
        return { level: 'attention', headline: 'Listening, without sound analysis', detail: 'Audio is being captured, but snoring detection is unavailable on this device.', coverage };
      }
      return { level: 'good', headline: 'Listening', detail: 'Audio is saving normally and stays on this phone.', coverage };
    }
    case 'completed':
      return { level: 'good', headline: 'Saved', detail: 'Your night is stored on this phone.', coverage };
    default:
      return { level: 'neutral', headline: 'Ready', detail: 'Start when you are in bed.', coverage: null };
  }
}

export function formatCoverage(coverage: number | null): string {
  if (coverage === null) return 'Measuring…';
  return `${Math.round(coverage * 100)}% of the night captured so far`;
}
