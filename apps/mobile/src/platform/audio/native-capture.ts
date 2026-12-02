import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import type { CaptureSnapshot, NativeCapturePort } from './audio-capture';
interface NativeCaptureModule {
  getSnapshot(): Promise<CaptureSnapshot>;
  start(sessionId: string, consentVersion: string): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
  deleteSession(sessionId: string): Promise<void>;
}
const nativeModule = requireOptionalNativeModule<NativeCaptureModule>('DeepSleepAudio');
export const nativeCapture: NativeCapturePort = {
  async getSnapshot() {
    if (!nativeModule) return {
      status: 'unavailable', sessionId: null, startedAtUtc: null,
      lastCommittedAudioAtUtc: null, capturedSeconds: 0, gapCount: 0,
      reason: 'Native audio capture is not installed for ' + Platform.OS + ' yet.',
    };
    return nativeModule.getSnapshot();
  },
  async start(sessionId, consentVersion) {
    if (!nativeModule) throw new Error('Native audio capture is not installed for ' + Platform.OS + ' yet.');
    await nativeModule.start(sessionId, consentVersion);
  },
  async pause() {
    if (!nativeModule) throw new Error('Native audio capture is not installed for ' + Platform.OS + ' yet.');
    await nativeModule.pause();
  },
  async resume() {
    if (!nativeModule) throw new Error('Native audio capture is not installed for ' + Platform.OS + ' yet.');
    await nativeModule.resume();
  },
  async stop() {
    if (!nativeModule) throw new Error('Native audio capture is not installed for ' + Platform.OS + ' yet.');
    await nativeModule.stop();
  },
  async deleteSession(sessionId) {
    if (!nativeModule) return;
    await nativeModule.deleteSession(sessionId);
  },
  subscribe() { return () => undefined; },
};
