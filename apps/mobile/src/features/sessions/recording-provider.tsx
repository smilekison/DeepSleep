import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { loadLatestSession, saveSessionRecord } from '@/services/session-store';
import { withdrawRecordingConsent } from '@/services/recording-consent';
import { loadPreferences } from '@/services/preferences';
import type { ReactNode } from 'react';
import { hasCurrentRecordingConsent } from '@/services/recording-consent';

export type RecordingStatus = 'idle' | 'preparing' | 'recording' | 'paused' | 'interrupted' | 'finalising' | 'completed' | 'failed';

export interface RecordingSnapshot {
  status: RecordingStatus;
  sessionId: string | null;
  startedAtUtc: string | null;
  endedAtUtc: string | null;
  durationSeconds: number;
  recordingUri: string | null;
  error: string | null;
}

export interface RecordingPreferences {
  maxSessionDurationHours: number;
}

interface RecordingContextValue {
  snapshot: RecordingSnapshot;
  busy: boolean;
  start: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  stop: () => Promise<void>;
  withdrawConsent: () => Promise<void>;
  preferences: RecordingPreferences;
  updateRecordingPreferences: (next: RecordingPreferences) => void;
}

const initialSnapshot: RecordingSnapshot = {
  status: 'idle',
  sessionId: null,
  startedAtUtc: null,
  endedAtUtc: null,
  durationSeconds: 0,
  recordingUri: null,
  error: null,
};

const RecordingContext = createContext<RecordingContextValue | null>(null);

/**
 * Owns the recorder above the navigation stack so screen changes do not dispose it.
 * Native recording continues in the background only where the OS permits it.
 */
export function RecordingProvider({ children }: { children: ReactNode }) {
  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    directory: 'document',
    isMeteringEnabled: true,
  });
  const recorderState = useAudioRecorderState(recorder, 1000);
  const [snapshot, setSnapshot] = useState<RecordingSnapshot>(initialSnapshot);
  const [busy, setBusy] = useState(false);
  const [preferences, setPreferences] = useState<RecordingPreferences>({ maxSessionDurationHours: 10 });
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Restore the last saved report after process death. An unfinished capture is
  // marked interrupted; it is never silently resumed without a permission check.
  useEffect(() => {
    let active = true;
    void loadPreferences().then((saved) => {
      if (active) setPreferences({ maxSessionDurationHours: saved.maxSessionDurationHours });
    }).catch(() => undefined);
    void loadLatestSession().then((saved) => {
      if (!active || !saved) return;
      setSnapshot({
        status: saved.status === 'recording' || saved.status === 'paused' ? 'interrupted' : saved.status,
        sessionId: saved.id,
        startedAtUtc: saved.startedAtUtc,
        endedAtUtc: saved.endedAtUtc,
        durationSeconds: saved.durationSeconds,
        recordingUri: saved.recordingUri,
        error: saved.status === 'recording' || saved.status === 'paused'
          ? 'The previous recording was interrupted when the app closed. Review the session before starting again.'
          : null,
      });
    }).catch(() => {
      // A database read failure must not block a new consented recording.
    });
    return () => { active = false; };
  }, []);

  const clearAutoStop = useCallback(() => {
    if (autoStopRef.current) clearTimeout(autoStopRef.current);
    autoStopRef.current = null;
  }, []);

  const withdrawConsent = useCallback(async () => {
    clearAutoStop();
    // Persist consent withdrawal before finalising the current capture.
    await withdrawRecordingConsent(new Date().toISOString());
    if (['recording', 'paused', 'interrupted'].includes(snapshot.status)) await stop();
  }, [snapshot.status, stop, clearAutoStop]);

  const value = useMemo<RecordingContextValue>(() => ({
    snapshot: {
      ...snapshot,
      durationSeconds: snapshot.status === 'recording' || snapshot.status === 'paused'
        ? Math.max(snapshot.durationSeconds, Math.round(recorderState.durationMillis / 1000))
        : snapshot.durationSeconds,
    },
    busy, start, pause, resume, stop, withdrawConsent,
    preferences,
    updateRecordingPreferences,
  } as RecordingContextValue), [snapshot, recorderState.durationMillis, busy, start, pause, resume, stop, withdrawConsent, preferences, updateRecordingPreferences]);

  return <RecordingContext.Provider value={value}>{children}</RecordingContext.Provider>;
}

export function useRecordingSession(): RecordingContextValue {
  const value = useContext(RecordingContext);
  if (!value) throw new Error('useRecordingSession must be used inside RecordingProvider.');
  return value;
}
