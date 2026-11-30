import * as SecureStore from 'expo-secure-store';
import { DEFAULT_PREFERENCES } from '@deepsleep/domain';
import { loadPreferences, savePreferences } from './preferences';

jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'when-unlocked-this-device-only',
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));

describe('local preferences persistence', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns privacy-first defaults for a new install', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
    await expect(loadPreferences()).resolves.toEqual(DEFAULT_PREFERENCES);
  });

  it('validates and stores preferences using device-only secure storage', async () => {
    (SecureStore.setItemAsync as jest.Mock).mockResolvedValue(undefined);
    const preferences = { ...DEFAULT_PREFERENCES, maxSessionDurationHours: 8 };
    await expect(savePreferences(preferences)).resolves.toMatchObject(preferences);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'deepsleep.preferences.v1',
      expect.stringContaining('"maxSessionDurationHours":8'),
      { keychainAccessible: 'when-unlocked-this-device-only' },
    );
  });

  it('does not overwrite corrupted saved settings during load', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue('{not-json');
    await expect(loadPreferences()).rejects.toThrow('Saved preferences could not be read.');
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it('rejects invalid preferences before persistence', async () => {
    await expect(savePreferences({ ...DEFAULT_PREFERENCES, maxSessionDurationHours: 99 }))
      .rejects.toThrow('Session duration must be a whole number from 1 to 12 hours.');
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  });
});
