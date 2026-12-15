import { DEFAULT_PREFERENCES } from '@deepsleep/domain';
import { nativeCapture } from '@/platform/audio/native-capture';
import { syncNativeResponse } from './native-response-sync';

jest.mock('@/platform/audio/native-capture', () => ({
  nativeCapture: {
    setSnoreResponseEnabled: jest.fn().mockResolvedValue(undefined),
    setSnoreResponseSettings: jest.fn().mockResolvedValue(undefined),
    setAudioRetention: jest.fn().mockResolvedValue(undefined),
  },
}));

describe('syncNativeResponse', () => {
  it('pushes the master switch, tuning and audio retention to the native module', async () => {
    await syncNativeResponse({
      ...DEFAULT_PREFERENCES,
      snoreResponseEnabled: true,
      rawAudioRetentionDays: 0,
    });
    expect(nativeCapture.setSnoreResponseEnabled).toHaveBeenCalledWith(true);
    expect(nativeCapture.setSnoreResponseSettings).toHaveBeenCalledWith(
      DEFAULT_PREFERENCES.snoreResponse,
    );
    // "Process only" means raw audio must not be persisted.
    expect(nativeCapture.setAudioRetention).toHaveBeenCalledWith(false);
  });

  it('enables native audio persistence only when retention is configured', async () => {
    await syncNativeResponse({ ...DEFAULT_PREFERENCES, rawAudioRetentionDays: 7 });
    expect(nativeCapture.setAudioRetention).toHaveBeenCalledWith(true);
  });
});
