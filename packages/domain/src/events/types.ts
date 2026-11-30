export type EventReviewState = 'unreviewed' | 'confirmed' | 'dismissed' | 'uncertain';

export interface AudioEvent {
  readonly id: string;
  readonly sessionId: string;
  readonly type: 'snoring_candidate';
  readonly startedAtUtc: string;
  readonly endedAtUtc: string;
  readonly durationMs: number;
  readonly confidence: number;
  readonly modelId: string;
  readonly modelVersion: string;
  readonly reviewState: EventReviewState;
  readonly encryptedClipId: string | null;
}
