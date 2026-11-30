/**
 * Recording consent is purpose-specific and versioned.
 * It is separate from Terms of Service and optional processing choices.
 */
export const CURRENT_CONSENT_VERSION = '1.0.0';
export const CURRENT_PRIVACY_NOTICE_VERSION = '1.0.0';

export interface RecordingConsent {
  readonly granted: boolean;
  readonly purpose: 'overnight-sound-analysis';
  readonly consentVersion: string;
  readonly privacyNoticeVersion: string;
  readonly grantedAtUtc: string | null;
  readonly withdrawnAtUtc: string | null;
}

export function createRecordingConsent(granted: boolean, nowUtc: string): RecordingConsent {
  return {
    granted,
    purpose: 'overnight-sound-analysis',
    consentVersion: CURRENT_CONSENT_VERSION,
    privacyNoticeVersion: CURRENT_PRIVACY_NOTICE_VERSION,
    grantedAtUtc: granted ? nowUtc : null,
    withdrawnAtUtc: granted ? null : nowUtc,
  };
}

export function assertRecordingConsent(
  consent: RecordingConsent | null,
): asserts consent is RecordingConsent {
  if (
    consent === null ||
    !consent.granted ||
    consent.withdrawnAtUtc !== null ||
    consent.grantedAtUtc === null ||
    consent.consentVersion !== CURRENT_CONSENT_VERSION
  ) {
    throw new Error('Current recording consent is required before microphone capture.');
  }
}
