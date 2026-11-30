import { AudioModule } from 'expo-audio';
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

const ACTIVE_STATUSES = new Set(['preparing', 'recording', 'paused', 'interrupted', 'finalising']);

async function assertCurrentConsent(): Promise<void> {
  if (!(await hasCurrentRecordingConsent())) {
    throw new Error('Recording consent is required.');
  }
}

async function assertMicrophonePermission(requestIfNeeded: boolean): Promise<void> {
  let permission = await AudioModule.getRecordingPermissionsAsync();
  if (!permission.granted && requestIfNeeded) {
    permission = await AudioModule.requestRecordingPermissionsAsync();
  }
  if (!permission.granted) {
    throw new Error('Microphone permission is not granted. Enable it in your device settings before continuing.');
  }
}

/**
 * Binds UI state to the native recorder snapshot. The native layer, not this hook,
 * owns the ongoing microphone lifecycle and background execution.
 */
export function useRecordingSession() {
  const [snapshot, setSnapshot] = useState<CaptureSnapshot>(initialSnapshot);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void nativeCapture.getSnapshot()
      .then((value) => {
        if (active) setSnapshot(value);
      })
      .catch(() => {
        if (active) setSnapshot({ ...initialSnapshot, reason: 'Unable to read native recorder state.' });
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
      await assertCurrentConsent();
      await assertMicrophonePermission(true);
      const current = await nativeCapture.getSnapshot();
      if (ACTIVE_STATUSES.has(current.status)) {
        throw new Error('An existing recording session must be resumed or stopped first.');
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
      await assertCurrentConsent();
      await assertMicrophonePermission(false);
      const current = await nativeCapture.getSnapshot();
      if (current.status !== 'paused' && current.status !== 'interrupted') {
        throw new Error('There is no paused or interrupted session to resume.');
      }
      if (!current.sessionId) {
        throw new Error('The interrupted session could not be verified. Start a new session instead.');
      }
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
