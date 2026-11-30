import type { AudioEvent, EventReviewState } from './types';

export function reviewEvent(
  event: AudioEvent,
  reviewState: Exclude<EventReviewState, 'unreviewed'>,
): AudioEvent {
  return { ...event, reviewState };
}

export function validateAudioEvent(event: AudioEvent): void {
  if (!event.id || !event.sessionId || !event.modelId || !event.modelVersion) {
    throw new Error('Audio event identifiers and model provenance are required.');
  }
  if (!Number.isFinite(event.confidence) || event.confidence < 0 || event.confidence > 1) {
    throw new Error('Event confidence must be between 0 and 1.');
  }
  if (!Number.isFinite(event.durationMs) || event.durationMs <= 0) {
    throw new Error('Event duration must be positive.');
  }
  if (Date.parse(event.endedAtUtc) <= Date.parse(event.startedAtUtc)) {
    throw new Error('Event end time must be later than its start time.');
  }
}
