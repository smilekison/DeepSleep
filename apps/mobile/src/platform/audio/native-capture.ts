import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import type { CaptureSnapshot, NativeCapturePort } from './audio-capture';

interface NativeCaptureModule {
  getSnapshot(): Promise<CaptureSnapshot>;
  start(sessionId: string, consentVersion: string): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
}

const nativeModule = NativeModules.DeepSleepAudio as NativeCaptureModule | undefined;
const emitter = nativeModule ? new NativeEventEmitter(NativeModules.DeepSleepAudio) : null;

const captureStatuses = new Set([
  'unavailable',
  'idle',
  'preparing',
  'recording',
  'paused',
  'interrupted',
  'finalising',
  'failed',
]);

function isCaptureSnapshot(payload: Object): payload is CaptureSnapshot {
  const value = payload as Record<string, unknown>;
  return (
    typeof value.status === 'string' &&
    captureStatuses.has(value.status) &&
    (typeof value.sessionId === 'string' || value.sessionId === null) &&
    (typeof value.startedAtUtc === 'string' || value.startedAtUtc === null) &&
    (typeof value.lastCommittedAudioAtUtc === 'string' || value.lastCommittedAudioAtUtc === null) &&
    typeof value.capturedSeconds === 'number' &&
    Number.isFinite(value.capturedSeconds) &&
    typeof value.gapCount === 'number' &&
    Number.isInteger(value.gapCount) &&
    value.gapCount >= 0
  );
}

export const nativeCapture: NativeCapturePort = {
  async getSnapshot() {
    if (!nativeModule) {
      return {
        status: 'unavailable',
        sessionId: null,
        startedAtUtc: null,
        lastCommittedAudioAtUtc: null,
        capturedSeconds: 0,
        gapCount: 0,
        reason: `Native audio capture is not installed for ${Platform.OS} yet.`,
      };
    }

    return nativeModule.getSnapshot();
  },

  async start(sessionId, consentVersion) {
    if (!nativeModule) {
      throw new Error('Native capture is not installed in this development build.');
    }
    await nativeModule.start(sessionId, consentVersion);
  },

  async pause() {
    if (!nativeModule) {
      throw new Error('Native capture is not installed in this development build.');
    }
    await nativeModule.pause();
  },

  async resume() {
    if (!nativeModule) {
      throw new Error('Native capture is not installed in this development build.');
    }
    await nativeModule.resume();
  },

  async stop() {
    if (!nativeModule) {
      throw new Error('Native capture is not installed in this development build.');
    }
    await nativeModule.stop();
  },

  subscribe(listener) {
    if (!emitter) return () => undefined;

    // Native event payloads are runtime-validated before entering the typed domain.
    const subscription = emitter.addListener('DeepSleepCaptureStatus', (payload: Object) => {
      if (isCaptureSnapshot(payload)) listener(payload);
    });

    return () => subscription.remove();
  },
};
