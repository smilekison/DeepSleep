import { DEFAULT_PREFERENCES, InvalidPreferencesError, parsePreferences } from './preferences';

describe('DeepSleep preferences', () => {
  it('uses privacy-first defaults and manual start', () => {
    expect(DEFAULT_PREFERENCES.rawAudioRetentionDays).toBe(0);
    expect(DEFAULT_PREFERENCES.saveEventClips).toBe(false);
    expect(DEFAULT_PREFERENCES.snoreResponseEnabled).toBe(false);
    expect(DEFAULT_PREFERENCES.schedule.enabled).toBe(false);
    expect(DEFAULT_PREFERENCES.historyRetentionDays).toBe(7);
    expect(DEFAULT_PREFERENCES.theme).toBe('system');
  });

  it('accepts configurable duration and retention values', () => {
    const preferences = parsePreferences({
      ...DEFAULT_PREFERENCES,
      maxSessionDurationHours: 8,
      rawAudioRetentionDays: 3,
      saveEventClips: true,
      clipRetentionDays: 14,
    });
    expect(preferences.maxSessionDurationHours).toBe(8);
    expect(preferences.rawAudioRetentionDays).toBe(3);
    expect(preferences.clipRetentionDays).toBe(14);
  });

  it('loads preferences saved before response tuning existed with default response settings', () => {
    const { snoreResponse: _omitted, ...legacy } = DEFAULT_PREFERENCES;
    const parsed = parsePreferences({ ...legacy, snoreResponseEnabled: true });
    expect(parsed.snoreResponseEnabled).toBe(true);
    expect(parsed.snoreResponse.cooldownSeconds).toBe(600);
    expect(parsed.snoreResponse.mode).toBe('ambient');
  });

  it('persists tuned response settings and rejects invalid ones', () => {
    const tuned = parsePreferences({
      ...DEFAULT_PREFERENCES,
      snoreResponse: { mode: 'vibration', cooldownSeconds: 120 },
    });
    expect(tuned.snoreResponse.mode).toBe('vibration');
    expect(tuned.snoreResponse.cooldownSeconds).toBe(120);
    expect(() =>
      parsePreferences({ ...DEFAULT_PREFERENCES, snoreResponse: { consecutiveWindows: 99 } }),
    ).toThrow();
  });

  it('validates the optional snore response preference', () => {
    expect(
      parsePreferences({ ...DEFAULT_PREFERENCES, snoreResponseEnabled: true }).snoreResponseEnabled,
    ).toBe(true);
    expect(() => parsePreferences({ ...DEFAULT_PREFERENCES, snoreResponseEnabled: 'yes' })).toThrow(
      'Snore response must be enabled or disabled.',
    );
  });

  it('rejects unsafe session duration values', () => {
    expect(() => parsePreferences({ ...DEFAULT_PREFERENCES, maxSessionDurationHours: 24 })).toThrow(
      InvalidPreferencesError,
    );
  });

  it('rejects invalid notification times', () => {
    expect(() =>
      parsePreferences({
        ...DEFAULT_PREFERENCES,
        notifications: { ...DEFAULT_PREFERENCES.notifications, morningSummaryTime: '25:80' },
      }),
    ).toThrow('Notification times must use 24-hour HH:mm format.');
  });

  it('requires at least one day for an enabled schedule', () => {
    expect(() =>
      parsePreferences({
        ...DEFAULT_PREFERENCES,
        schedule: { enabled: true, startTime: '22:00', days: [] },
      }),
    ).toThrow('An enabled schedule must include at least one day.');
  });

  it('rejects duplicate or out-of-range schedule days', () => {
    expect(() =>
      parsePreferences({
        ...DEFAULT_PREFERENCES,
        schedule: { enabled: true, startTime: '22:00', days: [1, 1, 8] },
      }),
    ).toThrow('Schedule days must be unique ISO weekdays from 1 to 7.');
  });

  it('rejects unsupported theme values', () => {
    expect(() => parsePreferences({ ...DEFAULT_PREFERENCES, theme: 'auto' })).toThrow(
      'Theme must be system, light or dark.',
    );
  });
});
