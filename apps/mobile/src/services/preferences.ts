import * as SecureStore from 'expo-secure-store';
import {
  DEFAULT_PREFERENCES,
  parsePreferences,
  type DeepSleepPreferences,
} from '@deepsleep/domain';

const PREFERENCES_KEY = 'deepsleep.preferences.v1';

export async function loadPreferences(): Promise<DeepSleepPreferences> {
  const stored = await SecureStore.getItemAsync(PREFERENCES_KEY);
  if (!stored) return DEFAULT_PREFERENCES;

  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    throw new Error('Saved preferences could not be read. Your existing settings have not been overwritten.');
  }

  try {
    return parsePreferences(parsed);
  } catch {
    throw new Error('Saved preferences are invalid. Your existing settings have not been overwritten.');
  }
}

export async function savePreferences(value: unknown): Promise<DeepSleepPreferences> {
  const preferences = parsePreferences(value);
  await SecureStore.setItemAsync(PREFERENCES_KEY, JSON.stringify(preferences), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  return preferences;
}
