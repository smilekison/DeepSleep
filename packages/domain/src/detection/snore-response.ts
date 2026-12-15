/**
 * Platform-independent policy for the automatic anti-snore response.
 *
 * Raw audio never reaches JavaScript, so the native modules (Kotlin and Swift) run
 * a line-for-line port of {@link SnoreResponseGate}. Both ports and this reference
 * implementation are exercised against `snore-response.vectors.json`, so any drift
 * in behaviour fails a test on at least one platform.
 *
 * Scores are classifier outputs, not calibrated or medical probabilities.
 */

export type SnoreResponseMode =
  'vibration' | 'ambient' | 'vibration_and_ambient' | 'detection_only';

export interface QuietHours {
  readonly enabled: boolean;
  /** Minutes after local midnight, 0-1439. The range may wrap past midnight. */
  readonly startMinute: number;
  readonly endMinute: number;
}

/** User-tunable response settings (the master on/off switch is `snoreResponseEnabled`). */
export interface SnoreResponseSettings {
  readonly mode: SnoreResponseMode;
  /** Relative strength, 0.1-1. Applied only where the platform supports it. */
  readonly intensity: number;
  readonly durationSeconds: number;
  /** Minimum per-window snoring score, 0.2-0.95. */
  readonly minConfidence: number;
  /** Consecutive qualifying windows required before responding, 1-6. */
  readonly consecutiveWindows: number;
  readonly cooldownSeconds: number;
  readonly maxResponsesPerSession: number;
  readonly quietHours: QuietHours;
}

/** Defaults preserve the behaviour of the first Android release (ambient cue, 2 windows, 10 minutes). */
export const DEFAULT_SNORE_RESPONSE_SETTINGS: SnoreResponseSettings = Object.freeze({
  mode: 'ambient',
  intensity: 0.3,
  durationSeconds: 20,
  minConfidence: 0.35,
  consecutiveWindows: 2,
  cooldownSeconds: 600,
  maxResponsesPerSession: 8,
  quietHours: Object.freeze({ enabled: false, startMinute: 7 * 60, endMinute: 22 * 60 }),
});

export class InvalidSnoreResponseSettingsError extends Error {
  constructor(
    readonly field: string,
    message: string,
  ) {
    super(message);
    this.name = 'InvalidSnoreResponseSettingsError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function numberInRange(
  value: unknown,
  field: string,
  min: number,
  max: number,
  integer = false,
): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (integer && !Number.isInteger(value))
  ) {
    throw new InvalidSnoreResponseSettingsError(
      field,
      `${field} must be ${integer ? 'a whole number' : 'a number'} from ${min} to ${max}.`,
    );
  }
  return value;
}

/** Validate stored settings; missing fields (older stored preferences) take safe defaults. */
export function parseSnoreResponseSettings(value: unknown): SnoreResponseSettings {
  if (value === undefined) return DEFAULT_SNORE_RESPONSE_SETTINGS;
  if (!isRecord(value))
    throw new InvalidSnoreResponseSettingsError(
      'root',
      'Snore response settings must be an object.',
    );
  const d = DEFAULT_SNORE_RESPONSE_SETTINGS;
  const mode = value.mode ?? d.mode;
  if (
    mode !== 'vibration' &&
    mode !== 'ambient' &&
    mode !== 'vibration_and_ambient' &&
    mode !== 'detection_only'
  ) {
    throw new InvalidSnoreResponseSettingsError('mode', 'Response mode is not supported.');
  }
  const quietInput = value.quietHours ?? d.quietHours;
  if (!isRecord(quietInput))
    throw new InvalidSnoreResponseSettingsError('quietHours', 'Quiet hours must be an object.');
  if (quietInput.enabled !== undefined && typeof quietInput.enabled !== 'boolean') {
    throw new InvalidSnoreResponseSettingsError(
      'quietHours.enabled',
      'Quiet hours must be enabled or disabled.',
    );
  }
  return Object.freeze({
    mode,
    intensity: numberInRange(value.intensity ?? d.intensity, 'intensity', 0.1, 1),
    durationSeconds: numberInRange(
      value.durationSeconds ?? d.durationSeconds,
      'durationSeconds',
      5,
      120,
      true,
    ),
    minConfidence: numberInRange(
      value.minConfidence ?? d.minConfidence,
      'minConfidence',
      0.2,
      0.95,
    ),
    consecutiveWindows: numberInRange(
      value.consecutiveWindows ?? d.consecutiveWindows,
      'consecutiveWindows',
      1,
      6,
      true,
    ),
    cooldownSeconds: numberInRange(
      value.cooldownSeconds ?? d.cooldownSeconds,
      'cooldownSeconds',
      30,
      3600,
      true,
    ),
    maxResponsesPerSession: numberInRange(
      value.maxResponsesPerSession ?? d.maxResponsesPerSession,
      'maxResponsesPerSession',
      1,
      50,
      true,
    ),
    quietHours: Object.freeze({
      enabled: quietInput.enabled === true,
      startMinute: numberInRange(
        quietInput.startMinute ?? d.quietHours.startMinute,
        'quietHours.startMinute',
        0,
        1439,
        true,
      ),
      endMinute: numberInRange(
        quietInput.endMinute ?? d.quietHours.endMinute,
        'quietHours.endMinute',
        0,
        1439,
        true,
      ),
    }),
  });
}

export function responseUsesVibration(mode: SnoreResponseMode): boolean {
  return mode === 'vibration' || mode === 'vibration_and_ambient';
}

export function responseUsesAmbient(mode: SnoreResponseMode): boolean {
  return mode === 'ambient' || mode === 'vibration_and_ambient';
}

/** True when `minuteOfDay` falls in the quiet range. start === end means a 24-hour range. */
export function isWithinQuietHours(quiet: QuietHours, minuteOfDay: number): boolean {
  if (!quiet.enabled) return false;
  if (quiet.startMinute === quiet.endMinute) return true;
  return quiet.startMinute < quiet.endMinute
    ? minuteOfDay >= quiet.startMinute && minuteOfDay < quiet.endMinute
    : minuteOfDay >= quiet.startMinute || minuteOfDay < quiet.endMinute;
}

export type SnoreResponseReason =
  | 'respond'
  | 'disabled'
  | 'detection_only'
  | 'session_inactive'
  | 'below_threshold'
  | 'confirming'
  | 'quiet_hours'
  | 'response_active'
  | 'cooldown'
  | 'max_responses';

export interface SnoreWindowObservation {
  /** Monotonic or wall-clock milliseconds for the end of the classified window. */
  readonly atMs: number;
  /** Snoring score from the classifier for this window, 0-1. */
  readonly snoreScore: number;
  /** True only while the session is actively recording (not paused, stopped or interrupted). */
  readonly sessionActive: boolean;
  readonly minuteOfDay: number;
}

export interface SnoreResponseDecision {
  readonly respond: boolean;
  readonly reason: SnoreResponseReason;
}

/**
 * Stateful gate evaluated once per classified window. It never schedules or plays
 * anything itself; the caller performs the response and must stop it when the session
 * pauses or ends.
 */
export class SnoreResponseGate {
  private consecutive = 0;
  private lastResponseAtMs: number | null = null;
  private responseEndsAtMs = 0;
  private responses = 0;

  constructor(
    private readonly settings: SnoreResponseSettings,
    private readonly enabled: boolean,
  ) {}

  get responseCount(): number {
    return this.responses;
  }

  /** Clear confirmation progress, e.g. after a pause, interruption or audio gap. */
  resetConfirmation(): void {
    this.consecutive = 0;
  }

  observe(window: SnoreWindowObservation): SnoreResponseDecision {
    if (!window.sessionActive) {
      this.consecutive = 0;
      return { respond: false, reason: 'session_inactive' };
    }
    if (window.snoreScore < this.settings.minConfidence) {
      this.consecutive = 0;
      return { respond: false, reason: 'below_threshold' };
    }
    this.consecutive += 1;
    if (this.consecutive < this.settings.consecutiveWindows)
      return { respond: false, reason: 'confirming' };
    if (!this.enabled) return { respond: false, reason: 'disabled' };
    if (this.settings.mode === 'detection_only')
      return { respond: false, reason: 'detection_only' };
    if (isWithinQuietHours(this.settings.quietHours, window.minuteOfDay))
      return { respond: false, reason: 'quiet_hours' };
    if (window.atMs < this.responseEndsAtMs) return { respond: false, reason: 'response_active' };
    if (
      this.lastResponseAtMs !== null &&
      window.atMs - this.lastResponseAtMs < this.settings.cooldownSeconds * 1000
    ) {
      return { respond: false, reason: 'cooldown' };
    }
    if (this.responses >= this.settings.maxResponsesPerSession)
      return { respond: false, reason: 'max_responses' };
    this.responses += 1;
    this.lastResponseAtMs = window.atMs;
    this.responseEndsAtMs = window.atMs + this.settings.durationSeconds * 1000;
    this.consecutive = 0;
    return { respond: true, reason: 'respond' };
  }
}
