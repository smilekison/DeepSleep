import vectors from './snore-response.vectors.json';
import {
  DEFAULT_SNORE_RESPONSE_SETTINGS,
  InvalidSnoreResponseSettingsError,
  SnoreResponseGate,
  isWithinQuietHours,
  parseSnoreResponseSettings,
  responseUsesAmbient,
  responseUsesVibration,
} from './snore-response';

describe('SnoreResponseGate conformance vectors', () => {
  for (const testCase of vectors.cases) {
    it(testCase.name, () => {
      const gate = new SnoreResponseGate(
        parseSnoreResponseSettings(testCase.settings),
        testCase.enabled,
      );
      const reasons = testCase.windows.map(
        ([atMs, snoreScore, sessionActive, minuteOfDay]) =>
          gate.observe({
            atMs: atMs as number,
            snoreScore: snoreScore as number,
            sessionActive: sessionActive as boolean,
            minuteOfDay: minuteOfDay as number,
          }).reason,
      );
      expect(reasons).toEqual(testCase.expected);
    });
  }
});

describe('SnoreResponseGate behaviour', () => {
  it('pause resets confirmation progress', () => {
    const gate = new SnoreResponseGate(
      parseSnoreResponseSettings({ consecutiveWindows: 2, minConfidence: 0.4 }),
      true,
    );
    expect(
      gate.observe({ atMs: 0, snoreScore: 0.9, sessionActive: true, minuteOfDay: 0 }).reason,
    ).toBe('confirming');
    gate.observe({ atMs: 1000, snoreScore: 0.9, sessionActive: false, minuteOfDay: 0 });
    expect(
      gate.observe({ atMs: 2000, snoreScore: 0.9, sessionActive: true, minuteOfDay: 0 }).reason,
    ).toBe('confirming');
  });

  it('counts responses and never exceeds the per-session limit', () => {
    const gate = new SnoreResponseGate(
      parseSnoreResponseSettings({
        consecutiveWindows: 1,
        cooldownSeconds: 30,
        maxResponsesPerSession: 2,
        durationSeconds: 5,
      }),
      true,
    );
    for (let i = 0; i < 20; i += 1)
      gate.observe({ atMs: i * 60_000, snoreScore: 0.9, sessionActive: true, minuteOfDay: 0 });
    expect(gate.responseCount).toBe(2);
  });
});

describe('snore response settings', () => {
  it('fills defaults for stored preferences that predate the settings', () => {
    expect(parseSnoreResponseSettings(undefined)).toEqual(DEFAULT_SNORE_RESPONSE_SETTINGS);
    expect(parseSnoreResponseSettings({}).cooldownSeconds).toBe(600);
  });

  it('rejects out-of-range values instead of clamping silently', () => {
    expect(() => parseSnoreResponseSettings({ minConfidence: 0.01 })).toThrow(
      InvalidSnoreResponseSettingsError,
    );
    expect(() => parseSnoreResponseSettings({ consecutiveWindows: 0 })).toThrow(
      'consecutiveWindows',
    );
    expect(() => parseSnoreResponseSettings({ mode: 'siren' })).toThrow('Response mode');
    expect(() => parseSnoreResponseSettings({ durationSeconds: 3600 })).toThrow('durationSeconds');
    expect(() => parseSnoreResponseSettings('x')).toThrow('must be an object');
  });

  it('maps modes to response channels', () => {
    expect(
      responseUsesVibration('vibration_and_ambient') &&
        responseUsesAmbient('vibration_and_ambient'),
    ).toBe(true);
    expect(responseUsesVibration('ambient')).toBe(false);
    expect(responseUsesAmbient('detection_only') || responseUsesVibration('detection_only')).toBe(
      false,
    );
  });

  it('evaluates quiet hours including midnight wrap', () => {
    const quiet = { enabled: true, startMinute: 1380, endMinute: 360 };
    expect(isWithinQuietHours(quiet, 1400)).toBe(true);
    expect(isWithinQuietHours(quiet, 100)).toBe(true);
    expect(isWithinQuietHours(quiet, 360)).toBe(false);
    expect(isWithinQuietHours({ ...quiet, enabled: false }, 100)).toBe(false);
  });
});
