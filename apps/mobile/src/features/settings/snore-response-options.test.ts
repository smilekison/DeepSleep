import { DEFAULT_SNORE_RESPONSE_SETTINGS } from '@deepsleep/domain';
import type { NativeCapabilities } from '@/platform/audio/native-capture';
import { effectiveMode, modeOptions } from './snore-response-options';

const caps = (patch: Partial<NativeCapabilities>): NativeCapabilities => ({
  platform: 'android',
  detection: 'ready',
  detectionReason: null,
  vibrationSupported: true,
  vibrationReason: null,
  vibrationWhileBackgrounded: false,
  ambientResponse: true,
  backgroundMonitoring: 'requires_device_validation',
  ...patch,
});

describe('snore response options', () => {
  it('offers every mode when the device supports both cues', () => {
    expect(modeOptions(caps({})).every((o) => o.available)).toBe(true);
  });

  it('withholds vibration modes and explains why when there is no vibrator', () => {
    const options = modeOptions(caps({ vibrationSupported: false, vibrationReason: 'This device reports no vibrator.' }));
    const unavailable = options.filter((o) => !o.available).map((o) => o.mode);
    expect(unavailable).toEqual(['vibration', 'vibration_and_ambient']);
    expect(options.find((o) => o.mode === 'vibration')?.unavailableReason).toBe('This device reports no vibrator.');
  });

  it('only offers detection when native capture is missing', () => {
    const options = modeOptions(null);
    expect(options.filter((o) => o.available).map((o) => o.mode)).toEqual(['detection_only']);
  });

  it('falls back to detect-only rather than a cue the device cannot deliver', () => {
    const options = modeOptions(caps({ vibrationSupported: false }));
    expect(effectiveMode({ ...DEFAULT_SNORE_RESPONSE_SETTINGS, mode: 'vibration' }, options)).toBe('detection_only');
    expect(effectiveMode(DEFAULT_SNORE_RESPONSE_SETTINGS, options)).toBe('ambient');
  });
});
