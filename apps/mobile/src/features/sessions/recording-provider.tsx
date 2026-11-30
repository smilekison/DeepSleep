import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AudioModule } from 'expo-audio';
import type { ReactNode } from 'react';
import { loadLatestSession, saveCaptureSegment, saveSessionRecord } from '@/services/session-store';
import { hasCurrentRecordingConsent, readRecordingConsent, withdrawRecordingConsent } from '@/services/recording-consent';
import { loadPreferences } from '@/services/preferences';
import { nativeCapture } from '@/platform/audio/native-capture';
import type { CaptureSnapshot } from '@/platform/audio/audio-capture';

export type RecordingStatus = 'idle' | 'preparing' | 'recording' | 'paused' | 'interrupted' | 'finalising' | 'completed' | 'failed';
export interface RecordingSnapshot {
  status: RecordingStatus;
  sessionId: string | null;
  startedAtUtc: string | null;
  endedAtUtc: string | null;
  durationSeconds: number;
  recordingUri: string | null;
  error: string | null;
  gapCount: number;
  lastCommittedAudioAtUtc: string | null;
}
export interface RecordingPreferences { maxSessionDurationHours: number; }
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
  status: 'idle', sessionId: null, startedAtUtc: null, endedAtUtc: null,
  durationSeconds: 0, recordingUri: null, error: null, gapCount: 0, lastCommittedAudioAtUtc: null,
};
const RecordingContext = createContext<RecordingContextValue | null>(null);

function fromNativeSnapshot(native: CaptureSnapshot, fallback: RecordingSnapshot): RecordingSnapshot {
  return {
    ...fallback,
    status: native.status === 'unavailable' ? 'failed' : native.status,
    sessionId: native.sessionId ?? fallback.sessionId,
    startedAtUtc: native.startedAtUtc ?? fallback.startedAtUtc,
    durationSeconds: Math.max(fallback.durationSeconds, native.capturedSeconds),
    gapCount: native.gapCount,
    lastCommittedAudioAtUtc: native.lastCommittedAudioAtUtc,
    error: native.reason ?? fallback.error,
  };
}
function isActive(status: RecordingStatus): boolean {
  return status === 'recording' || status === 'paused' || status === 'interrupted';
}
export function RecordingProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<RecordingSnapshot>(initialSnapshot);
  const [busy, setBusy] = useState(false);
  const [preferences, setPreferences] = useState<RecordingPreferences>({ maxSessionDurationHours: 8 });
  const snapshotRef = useRef(snapshot);
  const commandLock = useRef(false);
  const startedAtMsRef = useRef<number | null>(null);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { snapshotRef.current = snapshot; }, [snapshot]);

  const clearAutoStop = useCallback(() => {
    if (autoStopRef.current) clearTimeout(autoStopRef.current);
    autoStopRef.current = null;
  }, []);
  const updateRecordingPreferences = useCallback((next: RecordingPreferences) => {
    const hours = Number.isFinite(next.maxSessionDurationHours)
      ? Math.min(12, Math.max(1, Math.floor(next.maxSessionDurationHours))) : 8;
    setPreferences({ maxSessionDurationHours: hours });
  }, []);

  // Reconcile native lifecycle state with the durable SQLite session before rendering.
  useEffect(() => {
    let mounted = true;
    const hydrate = async () => {
      const [saved, native, settings] = await Promise.all([loadLatestSession(), nativeCapture.getSnapshot(), loadPreferences()]);
      if (!mounted) return;
      setPreferences({ maxSessionDurationHours: settings.maxSessionDurationHours });
      if (native.status === 'recording' || native.status === 'paused' || native.status === 'interrupted') {
        const matchingSavedSession = saved?.id === native.sessionId ? saved : null;
        const fallback: RecordingSnapshot = {
          ...initialSnapshot,
          sessionId: matchingSavedSession?.id ?? native.sessionId,
          startedAtUtc: matchingSavedSession?.startedAtUtc ?? native.startedAtUtc,
          durationSeconds: matchingSavedSession?.durationSeconds ?? 0,
        };
        const restored = fromNativeSnapshot(native, fallback);
        if (!matchingSavedSession || !restored.sessionId || restored.sessionId !== native.sessionId) {
          setSnapshot({ ...restored, status: 'interrupted', error: 'Native capture does not match the stored SQLite session. It has not been resumed.' });
          return;
        }
        await saveSessionRecord({ ...restored, status: restored.status, endedAtUtc: null, recordingUri: null });
        startedAtMsRef.current = restored.startedAtUtc ? Date.parse(restored.startedAtUtc) : null;
        setSnapshot(restored);
        return;
      }
      if (saved) {
        const unfinished = ['preparing', 'recording', 'paused', 'finalising'].includes(saved.status);
        setSnapshot({
          ...initialSnapshot,
          status: unfinished ? 'interrupted' : saved.status,
          sessionId: saved.id,
          startedAtUtc: saved.startedAtUtc,
          endedAtUtc: saved.endedAtUtc,
          durationSeconds: saved.durationSeconds,
          recordingUri: saved.recordingUri,
          error: unfinished ? (native.reason ?? 'The previous capture is no longer running. Review its saved data before starting again.') : null,
        });
      }
    };
    void hydrate().catch((error) => {
      if (mounted) setSnapshot({ ...initialSnapshot, status: 'failed', error: error instanceof Error ? error.message : 'Unable to restore the session.' });
    });
    const unsubscribe = nativeCapture.subscribe((native) => {
      setSnapshot((current) => {
        const next = fromNativeSnapshot(native, current);
        if (native.status === 'interrupted' || native.status === 'failed') return { ...next, error: native.reason ?? 'Native capture was interrupted.' };
        return next;
      });
    });
    return () => { mounted = false; unsubscribe(); };
  }, []);

  const start = useCallback(async () => {
    if (commandLock.current || isActive(snapshotRef.current.status) || snapshotRef.current.status === 'preparing' || snapshotRef.current.status === 'finalising') return;
    commandLock.current = true;
    setBusy(true);
    const preparing: RecordingSnapshot = { ...initialSnapshot, status: 'preparing', sessionId: 'sleep-' + Date.now(), startedAtUtc: new Date().toISOString() };
    setSnapshot(preparing);
    try {
      if (!(await hasCurrentRecordingConsent())) throw new Error('Recording consent is required. Review the recording disclosure before starting.');
      const permission = await AudioModule.getRecordingPermissionsAsync();
      const granted = permission.granted ? permission : await AudioModule.requestRecordingPermissionsAsync();
      if (!granted.granted) throw new Error('Microphone permission is required to record a sleep session.');
      const consent = await readRecordingConsent();
      if (!consent?.granted || !consent.consentVersion) throw new Error('Current recording consent could not be verified.');
      await saveSessionRecord({ ...preparing, recordingUri: null });
      await nativeCapture.start(preparing.sessionId!, consent.consentVersion);
      const native = await nativeCapture.getSnapshot();
      if (native.status !== 'recording' || native.sessionId !== preparing.sessionId) throw new Error(native.reason ?? 'Native recorder did not confirm an active session.');
      const recording = fromNativeSnapshot(native, preparing);
      await saveSessionRecord({ ...recording, status: 'recording', recordingUri: null });
      startedAtMsRef.current = Date.parse(preparing.startedAtUtc!);
      setSnapshot({ ...recording, status: 'recording', error: null });
    } catch (cause) {
      try {
        const native = await nativeCapture.getSnapshot();
        if (native.sessionId === preparing.sessionId && ['preparing', 'recording', 'paused'].includes(native.status)) await nativeCapture.stop();
      } catch { /* Preserve the original startup failure. */ }
      const failed = { ...preparing, status: 'failed' as const, error: cause instanceof Error ? cause.message : 'Unable to start native recording.' };
      await saveSessionRecord({ ...failed, endedAtUtc: new Date().toISOString(), recordingUri: null }).catch(() => undefined);
      setSnapshot(failed);
      throw cause;
    } finally {
      commandLock.current = false;
      setBusy(false);
    }
  }, []);

  const pause = useCallback(async () => {
    const current = snapshotRef.current;
    if (commandLock.current || current.status !== 'recording') return;
    commandLock.current = true; setBusy(true);
    try {
      await nativeCapture.pause();
      const native = await nativeCapture.getSnapshot();
      if (native.status !== 'paused' || native.sessionId !== current.sessionId) throw new Error(native.reason ?? 'Native pause was not confirmed.');
      const paused = fromNativeSnapshot(native, current);
      await saveSessionRecord({ ...paused, status: 'paused', recordingUri: null });
      setSnapshot({ ...paused, status: 'paused' });
      clearAutoStop();
    } catch (cause) {
      const native = await nativeCapture.getSnapshot().catch(() => null);
      setSnapshot((value) => ({ ...value, status: native?.status === 'recording' ? 'recording' : 'interrupted', error: cause instanceof Error ? cause.message : 'Unable to pause capture.' }));
      throw cause;
    } finally { commandLock.current = false; setBusy(false); }
  }, [clearAutoStop]);

  const resume = useCallback(async () => {
    const current = snapshotRef.current;
    if (commandLock.current || current.status !== 'paused') return;
    commandLock.current = true; setBusy(true);
    try {
      if (!(await hasCurrentRecordingConsent())) throw new Error('Recording consent has been withdrawn.');
      const permission = await AudioModule.getRecordingPermissionsAsync();
      if (!permission.granted) throw new Error('Microphone permission is no longer available. Re-enable it before resuming.');
      const before = await nativeCapture.getSnapshot();
      if (before.status !== 'paused' || before.sessionId !== current.sessionId) throw new Error('Native capture no longer matches this session.');
      await nativeCapture.resume();
      const native = await nativeCapture.getSnapshot();
      if (native.status !== 'recording' || native.sessionId !== current.sessionId) throw new Error(native.reason ?? 'Native resume was not confirmed.');
      const resumed = fromNativeSnapshot(native, current);
      await saveSessionRecord({ ...resumed, status: 'recording', recordingUri: null });
      setSnapshot({ ...resumed, status: 'recording', error: null });
    } catch (cause) {
      setSnapshot((value) => ({ ...value, status: 'interrupted', error: cause instanceof Error ? cause.message : 'Unable to resume capture.' }));
      throw cause;
    } finally { commandLock.current = false; setBusy(false); }
  }, []);

  const stop = useCallback(async () => {
    const current = snapshotRef.current;
    if (commandLock.current || !isActive(current.status)) return;
    commandLock.current = true; setBusy(true);
    setSnapshot({ ...current, status: 'finalising', error: null });
    try {
      const before = await nativeCapture.getSnapshot();
      if (before.sessionId !== current.sessionId && before.status !== 'idle') throw new Error('Native capture belongs to a different session; refusing to finalise it.');
      if (before.sessionId === current.sessionId && !['completed', 'failed', 'interrupted'].includes(before.status)) await nativeCapture.stop();
      const native = await nativeCapture.getSnapshot();
      if (native.sessionId !== current.sessionId || native.status !== 'completed') throw new Error(native.reason ?? 'Native capture could not verify finalisation.');
      const endedAtUtc = new Date().toISOString();
      const durationSeconds = Math.max(current.durationSeconds, native.capturedSeconds);
      await saveCaptureSegment({
        id: 'native-' + current.sessionId,
        sessionId: current.sessionId!,
        startedAtUtc: current.startedAtUtc ?? endedAtUtc,
        endedAtUtc,
        capturedSeconds: durationSeconds,
        status: 'completed',
        gapBeforeSeconds: native.gapCount,
        recordingUri: null,
      });
      const completed = { ...fromNativeSnapshot(native, current), status: 'completed' as const, endedAtUtc, durationSeconds, error: null };
      await saveSessionRecord({ ...completed, recordingUri: null });
      setSnapshot(completed);
      clearAutoStop();
    } catch (cause) {
      const native = await nativeCapture.getSnapshot().catch(() => null);
      const interrupted: RecordingSnapshot = {
        ...snapshotRef.current,
        status: 'interrupted',
        error: cause instanceof Error ? cause.message : 'Unable to verify capture finalisation.',
        durationSeconds: Math.max(snapshotRef.current.durationSeconds, native?.capturedSeconds ?? 0),
        gapCount: native?.gapCount ?? snapshotRef.current.gapCount,
        lastCommittedAudioAtUtc: native?.lastCommittedAudioAtUtc ?? snapshotRef.current.lastCommittedAudioAtUtc,
      };
      await saveSessionRecord({ ...interrupted, endedAtUtc: null, recordingUri: null }).catch(() => undefined);
      setSnapshot(interrupted);
      throw cause;
    } finally { commandLock.current = false; setBusy(false); }
  }, [clearAutoStop]);

  useEffect(() => {
    clearAutoStop();
    if (snapshot.status !== 'recording' || !snapshot.startedAtUtc) return;
    const elapsed = Math.max(0, Date.now() - (startedAtMsRef.current ?? Date.parse(snapshot.startedAtUtc)));
    const remaining = Math.max(0, preferences.maxSessionDurationHours * 3600000 - elapsed);
    autoStopRef.current = setTimeout(() => { void stop().catch(() => undefined); }, remaining);
    return clearAutoStop;
  }, [snapshot.status, snapshot.startedAtUtc, preferences.maxSessionDurationHours, stop, clearAutoStop]);
  useEffect(() => clearAutoStop, [clearAutoStop]);

  const withdrawConsent = useCallback(async () => {
    // Withdraw the purpose-specific permission first, then guarantee we attempt to stop the OS recorder.
    await withdrawRecordingConsent(new Date().toISOString());
    if (!isActive(snapshotRef.current.status)) return;
    try {
      await stop();
    } catch (cause) {
      await nativeCapture.stop().catch(() => undefined);
      const native = await nativeCapture.getSnapshot().catch(() => null);
      setSnapshot((current) => ({
        ...current,
        status: 'interrupted',
        durationSeconds: Math.max(current.durationSeconds, native?.capturedSeconds ?? 0),
        gapCount: native?.gapCount ?? current.gapCount,
        error: cause instanceof Error ? cause.message : 'Consent was withdrawn. Verify that native recording has stopped.',
      }));
      throw cause;
    }
  }, [stop]);

  const value = useMemo<RecordingContextValue>(() => ({
    snapshot, busy, start, pause, resume, stop, withdrawConsent, preferences, updateRecordingPreferences,
  }), [snapshot, busy, start, pause, resume, stop, withdrawConsent, preferences, updateRecordingPreferences]);
  return <RecordingContext.Provider value={value}>{children}</RecordingContext.Provider>;
}
export function useRecordingSession(): RecordingContextValue {
  const value = useContext(RecordingContext);
  if (!value) throw new Error('useRecordingSession must be used inside RecordingProvider.');
  return value;
}
