import { buildMorningReport } from './buildMorningReport';
import type { AudioEvent } from '../events/types';
import type { SleepSession } from '../session/types';

const session: SleepSession = {
  id: 'session-1',
  status: 'completed',
  startedAtUtc: '2026-01-01T22:00:00.000Z',
  endedAtUtc: '2026-01-02T06:00:00.000Z',
  timezoneId: 'Europe/Vilnius',
  consentVersion: '1.0.0',
  lastCommittedAudioAtUtc: '2026-01-02T06:00:00.000Z',
  capturedSeconds: 28000,
  gapCount: 2,
  failureReason: null,
  createdAtUtc: '2026-01-01T21:59:00.000Z',
  updatedAtUtc: '2026-01-02T06:01:00.000Z',
};

const events: AudioEvent[] = [{
  id: 'event-1',
  sessionId: 'session-1',
  type: 'snoring_candidate',
  startedAtUtc: '2026-01-02T01:00:00.000Z',
  endedAtUtc: '2026-01-02T01:00:05.000Z',
  durationMs: 5000,
  confidence: 0.9,
  modelId: 'baseline',
  modelVersion: '0.1.0',
  reviewState: 'confirmed',
  encryptedClipId: null,
}];

describe('morning report aggregation', () => {
  it('keeps elapsed recording time distinct from captured time', () => {
    const report = buildMorningReport(session, events);
    expect(report.elapsedSeconds).toBe(28800);
    expect(report.capturedSeconds).toBe(28000);
    expect(report.gapCount).toBe(2);
    expect(report.snoringCandidateCount).toBe(1);
    expect(report.snoringCandidateDurationSeconds).toBe(5);
    expect(report.reviewedEventCount).toBe(1);
  });
});
