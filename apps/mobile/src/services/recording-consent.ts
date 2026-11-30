import * as SecureStore from 'expo-secure-store';
import {
  assertRecordingConsent,
  createRecordingConsent,
  type RecordingConsent,
  CURRENT_CONSENT_VERSION,
} from '@deepsleep/domain';

const CONSENT_KEY = 'deepsleep.recording-consent.v1';

export async function readRecordingConsent(): Promise<RecordingConsent | null> {
  const stored = await SecureStore.getItemAsync(CONSENT_KEY);
  if (!stored) return null;
  try {
    const parsed = JSON.parse(stored) as RecordingConsent;
    assertRecordingConsent(parsed);
    return parsed;
  } catch {
    return null;
  }
}

export async function grantRecordingConsent(nowUtc: string): Promise<RecordingConsent> {
  const consent = createRecordingConsent(true, nowUtc);
  await SecureStore.setItemAsync(CONSENT_KEY, JSON.stringify(consent), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  return consent;
}

export async function withdrawRecordingConsent(nowUtc: string): Promise<void> {
  const withdrawn = createRecordingConsent(false, nowUtc);
  await SecureStore.setItemAsync(CONSENT_KEY, JSON.stringify(withdrawn), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function hasCurrentRecordingConsent(): Promise<boolean> {
  const stored = await SecureStore.getItemAsync(CONSENT_KEY);
  if (!stored) return false;
  try {
    const consent = JSON.parse(stored) as RecordingConsent;
    if (consent.consentVersion !== CURRENT_CONSENT_VERSION) return false;
    assertRecordingConsent(consent);
    return true;
  } catch {
    return false;
  }
}
