import type { DeepSleepPreferences } from '@deepsleep/domain';
import { nativeCapture } from '@/platform/audio/native-capture';

/**
 * Push response and retention preferences to the native module, which owns the
 * microphone pipeline and makes response decisions without involving JavaScript.
 */
export async function syncNativeResponse(preferences: DeepSleepPreferences): Promise<void> {
  await nativeCapture.setSnoreResponseEnabled(preferences.snoreResponseEnabled);
  await nativeCapture.setSnoreResponseSettings(preferences.snoreResponse);
  await nativeCapture.setAudioRetention(preferences.rawAudioRetentionDays > 0);
}
