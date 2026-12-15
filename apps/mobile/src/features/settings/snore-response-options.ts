import type { SnoreResponseMode, SnoreResponseSettings } from '@deepsleep/domain';
import type { NativeCapabilities } from '@/platform/audio/native-capture';

export interface ModeOption {
  readonly mode: SnoreResponseMode;
  readonly label: string;
  readonly available: boolean;
  readonly unavailableReason: string | null;
}

/** Response modes offered for this build; never offers a cue the device cannot deliver. */
export function modeOptions(capabilities: NativeCapabilities | null): ModeOption[] {
  const vibration = capabilities?.vibrationSupported === true;
  const ambient = capabilities?.ambientResponse === true;
  const vibrationReason = vibration
    ? null
    : (capabilities?.vibrationReason ?? 'Vibration is not available on this device or build.');
  const ambientReason = ambient ? null : 'Ambient sound is not available in this build.';
  return [
    { mode: 'ambient', label: 'Ambient sound', available: ambient, unavailableReason: ambientReason },
    { mode: 'vibration', label: 'Vibration', available: vibration, unavailableReason: vibrationReason },
    {
      mode: 'vibration_and_ambient',
      label: 'Both',
      available: vibration && ambient,
      unavailableReason: vibrationReason ?? ambientReason,
    },
    { mode: 'detection_only', label: 'Detect only', available: true, unavailableReason: null },
  ];
}

export const sensitivityOptions = [
  { label: 'Sensitive', minConfidence: 0.25 },
  { label: 'Balanced', minConfidence: 0.35 },
  { label: 'Strict', minConfidence: 0.6 },
] as const;
export const confirmationOptions = [1, 2, 3, 4] as const;
export const durationOptions = [10, 20, 30, 60] as const;
export const cooldownOptions = [
  { label: '1 min', seconds: 60 },
  { label: '5 min', seconds: 300 },
  { label: '10 min', seconds: 600 },
  { label: '30 min', seconds: 1800 },
] as const;
export const intensityOptions = [
  { label: 'Low', value: 0.3 },
  { label: 'Medium', value: 0.6 },
  { label: 'High', value: 1 },
] as const;
export const maxResponseOptions = [3, 8, 15, 30] as const;

/** If the saved mode is no longer deliverable (e.g. vibration on a device without one), fall back safely. */
export function effectiveMode(settings: SnoreResponseSettings, options: ModeOption[]): SnoreResponseMode {
  const current = options.find((option) => option.mode === settings.mode);
  return current?.available === false ? 'detection_only' : settings.mode;
}
