export type CaptureStatus = 'unavailable' | 'idle' | 'preparing' | 'recording' | 'paused' | 'interrupted' | 'finalising' | 'completed' | 'failed';
export interface CaptureSnapshot {
  readonly status: CaptureStatus;
  readonly sessionId: string | null;
  readonly startedAtUtc: string | null;
  readonly lastCommittedAudioAtUtc: string | null;
  readonly capturedSeconds: number;
  readonly gapCount: number;
  readonly reason?: string;
  readonly detectionStatus?: 'ready' | 'unavailable';
  readonly detectionReason?: string | null;
}
export interface NativeCapturePort {
  /** Read the operating system recorder's durable state. */
  getSnapshot(): Promise<CaptureSnapshot>;
  /** Start after both user consent and OS permission have been checked. */
  start(sessionId: string, consentVersion: string): Promise<void>;
  /** Pause without finalising the current native session. */
  pause(): Promise<void>;
  /** Resume only the existing paused session. */
  resume(): Promise<void>;
  /** Stop and commit the last audio chunk before resolving. */
  stop(): Promise<void>;
  /** Delete only an inactive session's native audio directory. */
  deleteSession(sessionId: string): Promise<void>;
  /** Subscribe to native lifecycle events where the platform supports them. */
  subscribe(listener: (snapshot: CaptureSnapshot) => void): () => void;
}
