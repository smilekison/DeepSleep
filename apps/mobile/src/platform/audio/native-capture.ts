import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import type { NativeCapturePort, CaptureSnapshot } from './audio-capture';

interface NativeCaptureModule {
  getSnapshot(): Promise<CaptureSnapshot>;
  start(sessionId: string, consentVersion: string): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
}

const nativeModule = NativeModules.DeepSleepAudio as NativeCaptureModule | undefined;
const emitter = nativeModule ? new NativeEventEmitter(NativeModules.DeepSleepAudio) : null;

export const nativeCapture: NativeCapturePort = {
  async getSnapshot() {
    if (!nativeModule) return {
      status: 'unavailable', sessionId: null, startedAtUtc: null,
      lastCommittedAudioAtUtc: null, capturedSeconds: 0, gapCount: 0,
      reason: `Native audio capture is not installed for ${Platform.OS} yet.`,
    };
    return nativeModule.getSnapshot();
  },
  async start(sessionId, consentVersion) {
    if (!nativeModule) throw new Error('Native capture is not installed in this development build.');
    await nativeModule.start(sessionId, consentVersion);
  },
  async pause() {
    if (!nativeModule) throw new Error('Native capture is not installed in this development build.');
    await nativeModule.pause();
  },
  async resume() {
    if (!nativeModule) throw new Error('Native capture is not installed in this development build.');
    await nativeModule.resume();
  },
  async stop() {
    if (!nativeModule) throw new Error('Native capture is not installed in this development build.');
    await nativeModule.stop();
  },
  subscribe(listener) {
    if (!emitter) return () => undefined;
    // React Native exposes an untyped event payload; narrow it at this native boundary.
    const subscription = emitter.addListener('DeepSleepCaptureStatus', (payload: object) => {
      listener(payload as CaptureSnapshot);
    });
    return () => subscription.remove();
  },
};
