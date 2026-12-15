import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import type { CaptureSnapshot, NativeCapturePort } from './audio-capture';
export interface SoundEvent {
  id: string;
  /** `snore_response` entries are the app's own automatic responses, not detected sounds. */
  type: 'snoring_candidate' | 'environmental_sound_candidate' | 'snore_response';
  label: string;
  startedAtUtc: string;
  endedAtUtc: string;
  durationMs: number;
  score: number;
  detector: string;
  detectorVersion: string;
  reviewState: 'unreviewed' | 'confirmed' | 'dismissed' | 'uncertain';
  /** Fraction of the event span covered by classified audio windows (iOS only for now). */
  coverage?: number;
  /** For `snore_response`: what actually started, or why it was skipped. */
  detail?: string;
}

/** What this device and build can really do; never inferred from the platform name alone. */
export interface NativeCapabilities {
  platform: 'android' | 'ios' | 'unavailable';
  detection: 'ready' | 'unavailable';
  detectionReason: string | null;
  vibrationSupported: boolean;
  vibrationReason: string | null;
  /** True only after verification on physical hardware. */
  vibrationWhileBackgrounded: boolean;
  ambientResponse: boolean;
  backgroundMonitoring: 'supported' | 'requires_device_validation' | 'unsupported';
}

export interface ResponseTestResult {
  started: boolean;
  ambient?: boolean;
  vibration?: boolean;
  detail?: string;
}

interface NativeCaptureModule {
  getCapabilities?(): Promise<NativeCapabilities>;
  setAudioRetention?(enabled: boolean): Promise<void>;
  setSnoreResponseSettings?(json: string): Promise<void>;
  testSnoreResponse?(json: string | null): Promise<ResponseTestResult>;
  getSoundEvents(sessionId: string): Promise<SoundEvent[]>;
  updateSoundEventReview(sessionId: string, eventId: string, reviewState: 'confirmed' | 'dismissed' | 'uncertain'): Promise<SoundEvent[]>;
  getSnapshot(): Promise<CaptureSnapshot>;
  start(sessionId: string, consentVersion: string): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
  deleteSession(sessionId: string): Promise<void>;
  deleteSessionAudio?(sessionId: string): Promise<void>;
  setSnoreResponseEnabled(enabled: boolean): Promise<void>;
}
const nativeModule = requireOptionalNativeModule<NativeCaptureModule>('DeepSleepAudio');
export const nativeCapture: NativeCapturePort & {
  getSoundEvents(sessionId: string): Promise<SoundEvent[]>;
  updateSoundEventReview(sessionId: string, eventId: string, reviewState: 'confirmed' | 'dismissed' | 'uncertain'): Promise<SoundEvent[]>;
  setSnoreResponseEnabled(enabled: boolean): Promise<void>;
  getCapabilities(): Promise<NativeCapabilities>;
  /** Delete only a finished session's encrypted audio, keeping its event timeline. */
  deleteSessionAudio(sessionId: string): Promise<void>;
  setAudioRetention(enabled: boolean): Promise<void>;
  setSnoreResponseSettings(settings: unknown): Promise<void>;
  testSnoreResponse(settings?: unknown): Promise<ResponseTestResult>;
} = {
  async getCapabilities() {
    if (!nativeModule?.getCapabilities) {
      return {
        platform: nativeModule ? 'android' : 'unavailable',
        detection: nativeModule ? 'ready' : 'unavailable',
        detectionReason: nativeModule ? null : 'Native audio capture is not installed in this build.',
        vibrationSupported: false,
        vibrationReason: 'This build does not expose response capabilities.',
        vibrationWhileBackgrounded: false,
        ambientResponse: Boolean(nativeModule),
        backgroundMonitoring: nativeModule ? 'requires_device_validation' : 'unsupported',
      };
    }
    return nativeModule.getCapabilities();
  },
  async setAudioRetention(enabled) {
    await nativeModule?.setAudioRetention?.(enabled);
  },
  async setSnoreResponseSettings(settings) {
    if (!nativeModule?.setSnoreResponseSettings) return;
    await nativeModule.setSnoreResponseSettings(JSON.stringify(settings));
  },
  async testSnoreResponse(settings) {
    if (!nativeModule?.testSnoreResponse) {
      throw new Error('Testing the snore response is not available in this build.');
    }
    return nativeModule.testSnoreResponse(settings === undefined ? null : JSON.stringify(settings));
  },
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
      detectionStatus: 'unavailable', detectionReason: 'Native audio capture is not installed in this build, so on-device sound analysis is unavailable.',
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
  async deleteSessionAudio(sessionId) {
    if (!nativeModule) return;
    // An older native build without this function must fail loudly, not report a false success.
    if (!nativeModule.deleteSessionAudio) throw new Error('This build cannot delete audio without deleting events.');
    await nativeModule.deleteSessionAudio(sessionId);
  },
  async setSnoreResponseEnabled(enabled) {
    if (!nativeModule) return;
    await nativeModule.setSnoreResponseEnabled(enabled);
  },
  subscribe() { return () => undefined; },
};
