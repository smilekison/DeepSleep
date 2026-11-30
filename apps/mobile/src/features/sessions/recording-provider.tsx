import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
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

interface RecordingContextValue {
  snapshot: RecordingSnapshot;
  busy: boolean;
  start: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  stop: () => Promise<void>;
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

  const start = useCallback(async () => {
    if (busy || snapshot.status === 'recording' || snapshot.status === 'paused') return;
    setBusy(true);
    setSnapshot((current) => ({ ...current, status: 'preparing', error: null, recordingUri: null }));
    try {
      if (!(await hasCurrentRecordingConsent())) {
        throw new Error('Recording consent is required. Review the recording disclosure before starting.');
      }
      const permission = await AudioModule.getRecordingPermissionsAsync();
      const granted = permission.granted ? permission : await AudioModule.requestRecordingPermissionsAsync();
      if (!granted.granted) throw new Error('Microphone permission is required to record a sleep session.');
      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
        allowsBackgroundRecording: true,
        interruptionMode: 'doNotMix',
      });
      await recorder.prepareToRecordAsync({
        ...RecordingPresets.HIGH_QUALITY,
        directory: 'document',
        isMeteringEnabled: true,
      });
      const startedAtUtc = new Date().toISOString();
      const sessionId = `sleep-${Date.now()}`;
      recorder.record();
      setSnapshot({
        status: 'recording', sessionId, startedAtUtc, endedAtUtc: null,
        durationSeconds: 0, recordingUri: null, error: null,
      });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Unable to start audio recording.';
      setSnapshot((current) => ({ ...current, status: 'failed', error: message }));
      throw cause;
    } finally {
      setBusy(false);
    }
  }, [busy, recorder, snapshot.status]);

  const pause = useCallback(async () => {
    if (busy || snapshot.status !== 'recording') return;
    setBusy(true);
    try {
      recorder.pause();
      setSnapshot((current) => ({ ...current, status: 'paused' }));
    } catch (cause) {
      setSnapshot((current) => ({ ...current, error: cause instanceof Error ? cause.message : 'Unable to pause recording.' }));
      throw cause;
    } finally {
      setBusy(false);
    }
  }, [busy, recorder, snapshot.status]);

  const resume = useCallback(async () => {
    if (busy || snapshot.status !== 'paused') return;
    setBusy(true);
    try {
      if (!(await hasCurrentRecordingConsent())) throw new Error('Recording consent has been withdrawn.');
      const permission = await AudioModule.getRecordingPermissionsAsync();
      if (!permission.granted) throw new Error('Microphone permission is no longer available. Re-enable it before resuming.');
      recorder.record();
      setSnapshot((current) => ({ ...current, status: 'recording', error: null }));
    } catch (cause) {
      setSnapshot((current) => ({ ...current, status: 'interrupted', error: cause instanceof Error ? cause.message : 'Unable to resume recording.' }));
      throw cause;
    } finally {
      setBusy(false);
    }
  }, [busy, recorder, snapshot.status]);

  const stop = useCallback(async () => {
    if (busy || !['recording', 'paused', 'interrupted'].includes(snapshot.status)) return;
    setBusy(true);
    setSnapshot((current) => ({ ...current, status: 'finalising' }));
    try {
      await recorder.stop();
      const endedAtUtc = new Date().toISOString();
      setSnapshot((current) => ({
        ...current,
        status: 'completed',
        endedAtUtc,
        durationSeconds: Math.max(current.durationSeconds, Math.round(recorderState.durationMillis / 1000)),
        recordingUri: recorder.uri ?? null,
        error: null,
      }));
    } catch (cause) {
      setSnapshot((current) => ({ ...current, status: 'failed', error: cause instanceof Error ? cause.message : 'Unable to finalise the recording.' }));
      throw cause;
    } finally {
      setBusy(false);
    }
  }, [busy, recorder, recorderState.durationMillis, snapshot.status]);

  const value = useMemo<RecordingContextValue>(() => ({
    snapshot: {
      ...snapshot,
      durationSeconds: snapshot.status === 'recording' || snapshot.status === 'paused'
        ? Math.max(snapshot.durationSeconds, Math.round(recorderState.durationMillis / 1000))
        : snapshot.durationSeconds,
    },
    busy, start, pause, resume, stop,
  }), [snapshot, recorderState.durationMillis, busy, start, pause, resume, stop]);

  return <RecordingContext.Provider value={value}>{children}</RecordingContext.Provider>;
}

export function useRecordingSession(): RecordingContextValue {
  const value = useContext(RecordingContext);
  if (!value) throw new Error('useRecordingSession must be used inside RecordingProvider.');
  return value;
}
