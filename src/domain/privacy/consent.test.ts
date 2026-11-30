import {
  assertRecordingConsent,
  createRecordingConsent,
  CURRENT_CONSENT_VERSION,
} from './consent';

describe('recording consent', () => {
  it('creates a versioned, purpose-specific record', () => {
    const consent = createRecordingConsent(true, '2026-01-01T20:00:00.000Z');
    expect(consent.consentVersion).toBe(CURRENT_CONSENT_VERSION);
    expect(consent.purpose).toBe('overnight-sound-analysis');
    expect(() => assertRecordingConsent(consent)).not.toThrow();
  });

  it('blocks recording when consent is absent, withdrawn or stale', () => {
    expect(() => assertRecordingConsent(null)).toThrow();
    const withdrawn = createRecordingConsent(false, '2026-01-01T20:00:00.000Z');
    expect(withdrawn.grantedAtUtc).toBeNull();
    expect(withdrawn.withdrawnAtUtc).toBe('2026-01-01T20:00:00.000Z');
    expect(() => assertRecordingConsent(withdrawn)).toThrow();
    expect(() => assertRecordingConsent({
      ...createRecordingConsent(true, '2026-01-01T20:00:00.000Z'),
      consentVersion: '0.9.0',
    })).toThrow();
  });
});
