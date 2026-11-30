export type CaptureStatus = 'unavailable' | 'idle' | 'preparing' | 'recording' | 'paused' | 'interrupted' | 'finalising' | 'failed';

export interface CaptureSnapshot {
  readonly status: CaptureStatus;
  readonly sessionId: string | null;
  readonly startedAtUtc: string | null;
  readonly lastCommittedAudioAtUtc: string | null;
  readonly capturedSeconds: number;
  readonly gapCount: number;
  readonly reason?: string;
}

/**
 * NativeCapturePort isolates application features from platform microphone APIs.
 * A platform adapter must report a durable snapshot and never hold a night of PCM in memory.
 */
export interface NativeCapturePort {
  getSnapshot(): Promise<CaptureSnapshot>;
  start(sessionId: string, consentVersion: string): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
  subscribe(listener: (snapshot: CaptureSnapshot) => void): () => void;
}
