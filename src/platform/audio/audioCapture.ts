export type CaptureStatus =
  | 'unavailable' | 'idle' | 'preparing' | 'recording'
  | 'paused' | 'interrupted' | 'finalising' | 'failed';

export interface CaptureSnapshot {
  readonly status: CaptureStatus;
  readonly sessionId: string | null;
  readonly startedAtUtc: string | null;
  readonly lastCommittedAudioAtUtc: string | null;
  readonly capturedSeconds: number;
  readonly gapCount: number;
  readonly reason?: string;
}

export interface AudioCapture {
  getSnapshot(): Promise<CaptureSnapshot>;
  start(sessionId: string, consent: import('../../domain/privacy/consent').RecordingConsent): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
  addListener(listener: (snapshot: CaptureSnapshot) => void): () => void;
}
