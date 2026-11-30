import {
  calculateExpiryUtc,
  isExpired,
  RETENTION_POLICY,
} from './retentionPolicy';

describe('privacy-first retention policy', () => {
  it('defaults to transient raw audio and no event-clip retention', () => {
    expect(RETENTION_POLICY.rawAudio).toBe('transient-processing-only');
    expect(RETENTION_POLICY.eventClips.enabledByDefault).toBe(false);
    expect(RETENTION_POLICY.cloudBackup).toBe(false);
    expect(RETENTION_POLICY.researchReuse).toBe(false);
  });

  it('calculates expiry and checks expiration in UTC', () => {
    const expiry = calculateExpiryUtc('2026-01-01T00:00:00.000Z', 7);
    expect(expiry).toBe('2026-01-08T00:00:00.000Z');
    expect(isExpired(expiry, '2026-01-08T00:00:00.000Z')).toBe(true);
    expect(isExpired(expiry, '2026-01-07T23:59:59.000Z')).toBe(false);
  });

  it('rejects invalid retention inputs', () => {
    expect(() => calculateExpiryUtc('not-a-date', 7)).toThrow();
    expect(() => calculateExpiryUtc('2026-01-01T00:00:00.000Z', -1)).toThrow();
    expect(() => isExpired('invalid', '2026-01-01T00:00:00.000Z')).toThrow();
  });
});
