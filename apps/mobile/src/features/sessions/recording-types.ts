export type RecordingStatus = 'idle' | 'preparing' | 'recording' | 'paused' | 'interrupted' | 'finalising' | 'completed' | 'failed';

export interface RecordingSnapshot {
  status: RecordingStatus;
  sessionId: string | null;
  startedAtUtc: string | null;
  endedAtUtc: string | null;
  durationSeconds: number;
  recordingUri: string | null;
  error: string | null;
  gapCount: number;
  lastCommittedAudioAtUtc: string | null;
  detectionStatus: 'ready' | 'unavailable' | null;
  detectionReason: string | null;
}
