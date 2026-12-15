import { selectSessionsForAudioCleanup, type DeepSleepPreferences } from '@deepsleep/domain';
import { nativeCapture } from '@/platform/audio/native-capture';
import { listFinishedSessions } from './session-store';

export interface AudioCleanupResult {
  /** Sessions whose audio was removed (or confirmed already absent). */
  readonly cleaned: string[];
  /** Sessions left for the next run because deletion failed. */
  readonly failed: string[];
}

let running: Promise<AudioCleanupResult> | null = null;

/**
 * Enforce the user's raw-audio retention period. Only encrypted audio is removed; session
 * records, the sound-event timeline and reports are kept. Failures are retried on the next run.
 * Concurrent calls share one run so two triggers cannot race on the same files.
 */
export function enforceAudioRetention(
  preferences: Pick<DeepSleepPreferences, 'rawAudioRetentionDays'>,
  now: Date = new Date(),
): Promise<AudioCleanupResult> {
  running ??= (async () => {
    const result = { cleaned: [] as string[], failed: [] as string[] };
    const due = selectSessionsForAudioCleanup(
      await listFinishedSessions(),
      preferences.rawAudioRetentionDays,
      now.toISOString(),
    );
    for (const id of due) {
      try {
        await nativeCapture.deleteSessionAudio(id);
        result.cleaned.push(id);
      } catch {
        result.failed.push(id);
      }
    }
    return result;
  })().finally(() => {
    running = null;
  });
  return running;
}
