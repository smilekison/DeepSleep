import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import type { CaptureSnapshot, NativeCapturePort } from './audio-capture';
export interface SoundEvent {
  id: string;
  type: 'snoring_candidate' | 'environmental_sound_candidate';
  label: string;
  startedAtUtc: string;
  endedAtUtc: string;
  durationMs: number;
  score: number;
  detector: string;
  detectorVersion: string;
  reviewState: 'unreviewed' | 'confirmed' | 'dismissed' | 'uncertain';
}
interface NativeCaptureModule {
  getSoundEvents(sessionId: string): Promise<SoundEvent[]>;
  updateSoundEventReview(sessionId: string, eventId: string, reviewState: 'confirmed' | 'dismissed' | 'uncertain'): Promise<SoundEvent[]>;
  getSnapshot(): Promise<CaptureSnapshot>;
  start(sessionId: string, consentVersion: string): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
  deleteSession(sessionId: string): Promise<void>;
  setSnoreResponseEnabled(enabled: boolean): Promise<void>;
}
const nativeModule = requireOptionalNativeModule<NativeCaptureModule>('DeepSleepAudio');
export const nativeCapture: NativeCapturePort & {
  getSoundEvents(sessionId: string): Promise<SoundEvent[]>;
  updateSoundEventReview(sessionId: string, eventId: string, reviewState: 'confirmed' | 'dismissed' | 'uncertain'): Promise<SoundEvent[]>;
  setSnoreResponseEnabled(enabled: boolean): Promise<void>;
} = {
  async getSoundEvents(sessionId) {
    if (!nativeModule) return [];
    return nativeModule.getSoundEvents(sessionId);
  },
  async updateSoundEventReview(sessionId, eventId, reviewState) {
    if (!nativeModule) throw new Error('Native audio capture is not installed for ' + Platform.OS + ' yet.');
    return nativeModule.updateSoundEventReview(sessionId, eventId, reviewState);
  },
  async getSnapshot() {
    if (!nativeModule) return {
      status: 'unavailable', sessionId: null, startedAtUtc: null,
      lastCommittedAudioAtUtc: null, capturedSeconds: 0, gapCount: 0,
      reason: 'Native audio capture is not installed for ' + Platform.OS + ' yet.',
      detectionStatus: 'unavailable', detectionReason: 'On-device sound analysis is only available in the Android build.',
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
  async setSnoreResponseEnabled(enabled) {
    if (!nativeModule) return;
    await nativeModule.setSnoreResponseEnabled(enabled);
  },
  subscribe() { return () => undefined; },
};
