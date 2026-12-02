import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import type { CaptureSnapshot, NativeCapturePort } from './audio-capture';
export interface SnoreCandidateEvent {
  id: string;
  type: 'snore_like_candidate';
  startedAtUtc: string;
  endedAtUtc: string;
  durationMs: number;
  confidence: number;
  detector: string;
  detectorVersion: string;
  reviewState: 'unreviewed' | 'confirmed' | 'dismissed' | 'uncertain';
}
interface NativeCaptureModule {
  getSnoreCandidates(sessionId: string): Promise<SnoreCandidateEvent[]>;
  updateSnoreCandidateReview(sessionId: string, eventId: string, reviewState: 'confirmed' | 'dismissed' | 'uncertain'): Promise<SnoreCandidateEvent[]>;
  getSnapshot(): Promise<CaptureSnapshot>;
  start(sessionId: string, consentVersion: string): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
  deleteSession(sessionId: string): Promise<void>;
}
const nativeModule = requireOptionalNativeModule<NativeCaptureModule>('DeepSleepAudio');
export const nativeCapture: NativeCapturePort & {
  getSnoreCandidates(sessionId: string): Promise<SnoreCandidateEvent[]>;
  updateSnoreCandidateReview(sessionId: string, eventId: string, reviewState: 'confirmed' | 'dismissed' | 'uncertain'): Promise<SnoreCandidateEvent[]>;
} = {
  async getSnoreCandidates(sessionId) {
    if (!nativeModule) return [];
    return nativeModule.getSnoreCandidates(sessionId);
  },
  async updateSnoreCandidateReview(sessionId, eventId, reviewState) {
    if (!nativeModule) throw new Error('Native audio capture is not installed for ' + Platform.OS + ' yet.');
    return nativeModule.updateSnoreCandidateReview(sessionId, eventId, reviewState);
  },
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
