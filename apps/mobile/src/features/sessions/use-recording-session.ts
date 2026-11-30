import { useCallback, useEffect, useState } from 'react';
import { nativeCapture } from '@/platform/audio/native-capture';
import type { CaptureSnapshot } from '@/platform/audio/audio-capture';
import { CURRENT_CONSENT_VERSION } from '@deepsleep/domain';
import { hasCurrentRecordingConsent } from '@/services/recording-consent';

const initialSnapshot: CaptureSnapshot = {
  status: 'unavailable',
  sessionId: null,
  startedAtUtc: null,
  lastCommittedAudioAtUtc: null,
  capturedSeconds: 0,
  gapCount: 0,
};

/**
 * Binds UI state to the native recorder snapshot. The native layer, not this hook,
 * owns the ongoing microphone lifecycle and background execution.
 */
export function useRecordingSession() {
  const [snapshot, setSnapshot] = useState<CaptureSnapshot>(initialSnapshot);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void nativeCapture.getSnapshot().then((value) => {
      if (active) setSnapshot(value);
    });
    const unsubscribe = nativeCapture.subscribe(setSnapshot);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const start = useCallback(async () => {
    setBusy(true);
    try {
      if (!(await hasCurrentRecordingConsent())) {
        throw new Error('Recording consent is required.');
      }
      const nextSessionId = `session-${Date.now()}`;
      await nativeCapture.start(nextSessionId, CURRENT_CONSENT_VERSION);
      setSnapshot(await nativeCapture.getSnapshot());
    } finally {
      setBusy(false);
    }
  }, []);

  const pause = useCallback(async () => {
    setBusy(true);
    try {
      await nativeCapture.pause();
      setSnapshot(await nativeCapture.getSnapshot());
    } finally {
      setBusy(false);
    }
  }, []);

  const resume = useCallback(async () => {
    setBusy(true);
    try {
      await nativeCapture.resume();
      setSnapshot(await nativeCapture.getSnapshot());
    } finally {
      setBusy(false);
    }
  }, []);

  const stop = useCallback(async () => {
    setBusy(true);
    try {
      await nativeCapture.stop();
      setSnapshot(await nativeCapture.getSnapshot());
    } finally {
      setBusy(false);
    }
  }, []);

  return { snapshot, busy, start, pause, resume, stop };
}
