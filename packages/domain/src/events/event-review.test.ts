import { reviewEvent, validateAudioEvent } from './event-review';
import type { AudioEvent } from './types';

const event: AudioEvent = {
  id: 'event-1', sessionId: 'session-1', type: 'snoring_candidate',
  startedAtUtc: '2026-01-01T22:00:00.000Z', endedAtUtc: '2026-01-01T22:00:04.000Z',
  durationMs: 4000, confidence: 0.91, modelId: 'snoring-baseline',
  modelVersion: '0.1.0', reviewState: 'unreviewed', encryptedClipId: null,
};

describe('audio event validation and review', () => {
  it('stores review state without overwriting model provenance', () => {
    const reviewed = reviewEvent(event, 'confirmed');
    expect(reviewed.reviewState).toBe('confirmed');
    expect(reviewed.modelVersion).toBe(event.modelVersion);
  });
  it('rejects invalid event values', () => {
    expect(() => validateAudioEvent({ ...event, confidence: 1.5 })).toThrow();
    expect(() => validateAudioEvent({ ...event, durationMs: 0 })).toThrow();
    expect(() => validateAudioEvent({ ...event, endedAtUtc: event.startedAtUtc })).toThrow();
  });
});
