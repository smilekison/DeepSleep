import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { loadLatestSession, saveCaptureSegment, saveSessionRecord } from '@/services/session-store';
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

export interface RecordingContextValue {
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
  const segmentStartedAtRef = useRef<string | null>(null);
  const segmentIdRef = useRef<string | null>(null);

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

  const updateRecordingPreferences = useCallback((next: RecordingPreferences) => {
    const safeHours = Number.isFinite(next.maxSessionDurationHours)
      ? Math.min(12, Math.max(1, Math.floor(next.maxSessionDurationHours)))
      : 8;
    setPreferences({ maxSessionDurationHours: safeHours });
  }, []);

  const start = useCallback(async () => {
    if (busy || ['preparing', 'recording', 'paused', 'finalising'].includes(snapshot.status)) return;
    setBusy(true);
    setSnapshot((current) => ({ ...current, status: 'preparing', error: null, recordingUri: null }));
    try {
      // Recheck in-app consent and OS microphone access on every new session.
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
      const preparing: RecordingSnapshot = {
        status: 'preparing', sessionId, startedAtUtc, endedAtUtc: null,
        durationSeconds: 0, recordingUri: null, error: null,
      };

      // Write metadata before activating the microphone. If persistence fails,
      // there must be no untracked recording.
      await saveSessionRecord(preparing);
      segmentStartedAtRef.current = startedAtUtc;
      segmentIdRef.current = `segment-${sessionId}-1`;
      recorder.record();

      const recording = { ...preparing, status: 'recording' as const };
      try {
        await saveSessionRecord(recording);
      } catch (persistenceError) {
        // Do not leave the microphone running when the final state cannot be stored.
        await recorder.stop();
        throw persistenceError;
      }
      setSnapshot(recording);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Unable to start audio recording.';
      try {
        // A persistence or recorder failure after prepare must leave the mic idle.
        if (recorderState.isRecording) await recorder.stop();
      } catch {
        // The primary failure remains the useful error; native cleanup is best effort.
      }
      setSnapshot((current) => ({ ...current, status: 'failed', error: message }));
      throw cause;
    } finally {
      setBusy(false);
    }
  }, [busy, recorder, recorderState.isRecording, snapshot.status]);

  const pause = useCallback(async () => {
    if (busy || snapshot.status !== 'recording') return;
    setBusy(true);
    try {
      // Commit the pause transition before asking native audio to pause.
      const paused = { ...snapshot, status: 'paused' as const };
      await saveSessionRecord(paused);
      if (snapshot.sessionId && segmentStartedAtRef.current && segmentIdRef.current) {
        const endedAtUtc = new Date().toISOString();
        const seconds = Math.max(0, Math.round((Date.parse(endedAtUtc) - Date.parse(segmentStartedAtRef.current)) / 1000));
        await saveCaptureSegment({
          id: segmentIdRef.current,
          sessionId: snapshot.sessionId,
          startedAtUtc: segmentStartedAtRef.current,
          endedAtUtc,
          capturedSeconds: seconds,
          status: 'paused',
          gapBeforeSeconds: 0,
          recordingUri: null,
        });
        segmentStartedAtRef.current = null;
        segmentIdRef.current = null;
      }
      recorder.pause();
      setSnapshot(paused);
    } catch (cause) {
      setSnapshot((current) => ({
        ...current,
        status: recorderState.isRecording ? 'recording' : 'interrupted',
        error: cause instanceof Error ? cause.message : 'Unable to pause recording.',
      }));
      throw cause;
    } finally {
      setBusy(false);
    }
  }, [busy, recorder, recorderState.isRecording, snapshot]);

  const resume = useCallback(async () => {
    if (busy || snapshot.status !== 'paused') return;
    setBusy(true);
    try {
      // Resume is a new capture boundary: consent and OS permission are rechecked.
      if (!(await hasCurrentRecordingConsent())) throw new Error('Recording consent has been withdrawn.');
      const permission = await AudioModule.getRecordingPermissionsAsync();
      if (!permission.granted) throw new Error('Microphone permission is no longer available. Re-enable it before resuming.');

      const resumed = { ...snapshot, status: 'recording' as const, error: null };
      const nowUtc = new Date().toISOString();
      await saveSessionRecord(resumed);
      if (snapshot.sessionId) {
        segmentStartedAtRef.current = nowUtc;
        segmentIdRef.current = `segment-${snapshot.sessionId}-${Date.now()}`;
      }
      recorder.record();
      setSnapshot(resumed);
    } catch (cause) {
      setSnapshot((current) => ({
        ...current,
        status: 'interrupted',
        error: cause instanceof Error ? cause.message : 'Unable to resume recording.',
      }));
      throw cause;
    } finally {
      setBusy(false);
    }
  }, [busy, recorder, snapshot]);

  const stop = useCallback(async () => {
    if (busy || !['recording', 'paused', 'interrupted'].includes(snapshot.status)) return;
    setBusy(true);
    setSnapshot((current) => ({ ...current, status: 'finalising' }));
    try {
      clearAutoStop();
      await recorder.stop();
      const endedAtUtc = new Date().toISOString();
      if (snapshot.sessionId && segmentStartedAtRef.current && segmentIdRef.current) {
        const seconds = Math.max(0, Math.round((Date.parse(endedAtUtc) - Date.parse(segmentStartedAtRef.current)) / 1000));
        await saveCaptureSegment({
          id: segmentIdRef.current,
          sessionId: snapshot.sessionId,
          startedAtUtc: segmentStartedAtRef.current,
          endedAtUtc,
          capturedSeconds: seconds,
          status: 'completed',
          gapBeforeSeconds: 0,
          recordingUri: recorder.uri ?? null,
        });
        segmentStartedAtRef.current = null;
        segmentIdRef.current = null;
      }
      const completed: RecordingSnapshot = {
        ...snapshot,
        status: 'completed',
        endedAtUtc,
        durationSeconds: Math.max(snapshot.durationSeconds, Math.round(recorderState.durationMillis / 1000)),
        recordingUri: recorder.uri ?? null,
        error: null,
      };
      await saveSessionRecord(completed);
      setSnapshot(completed);
    } catch (cause) {
      setSnapshot((current) => ({
        ...current,
        status: 'failed',
        error: cause instanceof Error ? cause.message : 'Unable to finalise the recording.',
      }));
      throw cause;
    } finally {
      setBusy(false);
    }
  }, [busy, recorder, recorderState.durationMillis, snapshot, clearAutoStop]);

  // Enforce the configured cap while the foreground app is alive. Native
  // background-safe enforcement remains a release gate and is not implied here.
  useEffect(() => {
    clearAutoStop();
    if (snapshot.status !== 'recording' || !snapshot.startedAtUtc) return;
    const elapsed = Math.max(0, Date.now() - Date.parse(snapshot.startedAtUtc));
    const remaining = Math.max(0, preferences.maxSessionDurationHours * 60 * 60 * 1000 - elapsed);
    autoStopRef.current = setTimeout(() => { void stop(); }, remaining);
    return clearAutoStop;
  }, [snapshot.status, snapshot.startedAtUtc, preferences.maxSessionDurationHours, stop, clearAutoStop]);

  useEffect(() => clearAutoStop, [clearAutoStop]);

  const withdrawConsent = useCallback(async () => {
    clearAutoStop();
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
