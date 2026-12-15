import { calculateExpiryUtc, isExpired, RETENTION_POLICY, selectSessionsForAudioCleanup } from './retention-policy';

describe('retention policy', () => {
  it('defaults to transient raw audio and disabled clip/cloud/research retention', () => {
    expect(RETENTION_POLICY.rawAudio).toBe('transient-processing-only');
    expect(RETENTION_POLICY.eventClips.enabledByDefault).toBe(false);
    expect(RETENTION_POLICY.cloudBackup).toBe(false);
    expect(RETENTION_POLICY.researchReuse).toBe(false);
  });

  it('calculates and checks UTC expiry', () => {
    const expiry = calculateExpiryUtc('2026-01-01T00:00:00.000Z', 7);
    expect(expiry).toBe('2026-01-08T00:00:00.000Z');
    expect(isExpired(expiry, '2026-01-08T00:00:00.000Z')).toBe(true);
    expect(isExpired(expiry, '2026-01-07T23:59:59.000Z')).toBe(false);
  });

  it('rejects invalid timestamps and retention periods', () => {
    expect(() => calculateExpiryUtc('invalid', 7)).toThrow();
    expect(() => calculateExpiryUtc('2026-01-01T00:00:00Z', -1)).toThrow();
    expect(() => isExpired('invalid', '2026-01-01T00:00:00Z')).toThrow();
  });
});

describe('selectSessionsForAudioCleanup', () => {
  const now = '2026-12-15T12:00:00.000Z';
  const base = { updatedAtUtc: '2026-12-01T00:00:00.000Z' };
  it('selects only finished sessions older than the retention period', () => {
    const ids = selectSessionsForAudioCleanup(
      [
        { id: 'old', status: 'completed', endedAtUtc: '2026-12-01T08:00:00.000Z', ...base },
        { id: 'recent', status: 'completed', endedAtUtc: '2026-12-14T08:00:00.000Z', ...base },
        { id: 'active', status: 'recording', endedAtUtc: null, ...base },
        { id: 'paused', status: 'paused', endedAtUtc: null, ...base },
      ],
      7,
      now,
    );
    expect(ids).toEqual(['old']);
  });
  it('treats zero days as process-only: finished sessions are due, active ones never', () => {
    const ids = selectSessionsForAudioCleanup(
      [
        { id: 'done', status: 'completed', endedAtUtc: '2026-12-15T11:00:00.000Z', ...base },
        { id: 'live', status: 'recording', endedAtUtc: null, ...base },
      ],
      0,
      now,
    );
    expect(ids).toEqual(['done']);
  });
  it('falls back to updatedAt and skips unparseable timestamps', () => {
    const ids = selectSessionsForAudioCleanup(
      [
        { id: 'fallback', status: 'interrupted', endedAtUtc: null, updatedAtUtc: '2026-11-01T00:00:00.000Z' },
        { id: 'bad', status: 'failed', endedAtUtc: 'nope', updatedAtUtc: 'nope' },
      ],
      3,
      now,
    );
    expect(ids).toEqual(['fallback']);
  });
});
