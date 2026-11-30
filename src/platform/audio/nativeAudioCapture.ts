import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import type { AudioCapture, CaptureSnapshot } from './audioCapture';
import { assertRecordingConsent, type RecordingConsent } from '../../domain/privacy/consent';

interface NativeCaptureModule {
  getSnapshot(): Promise<CaptureSnapshot>;
  start(sessionId: string, consentVersion: string): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
}

const nativeModule = NativeModules.DeepSleepAudio as NativeCaptureModule | undefined;
const emitter = nativeModule
  ? new NativeEventEmitter(NativeModules.DeepSleepAudio)
  : null;

export const nativeAudioCapture: AudioCapture = {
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
  async start(sessionId, consent: RecordingConsent) {
    assertRecordingConsent(consent);
    if (!nativeModule) throw new Error('Native audio capture is not available in this build.');
    await nativeModule.start(sessionId, consent.consentVersion);
  },
  async pause() {
    if (!nativeModule) throw new Error('Native audio capture is not available in this build.');
    await nativeModule.pause();
  },
  async resume() {
    if (!nativeModule) throw new Error('Native audio capture is not available in this build.');
    await nativeModule.resume();
  },
  async stop() {
    if (!nativeModule) throw new Error('Native audio capture is not available in this build.');
    await nativeModule.stop();
  },
  addListener(listener) {
    if (!emitter) return () => undefined;
    const subscription = emitter.addListener('DeepSleepCaptureStatus', listener);
    return () => subscription.remove();
  },
};
