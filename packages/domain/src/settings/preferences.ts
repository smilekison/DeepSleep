import {
  DEFAULT_SNORE_RESPONSE_SETTINGS,
  parseSnoreResponseSettings,
  type SnoreResponseSettings,
} from '../detection/snore-response';

export type AppTheme = 'system' | 'light' | 'dark';

export interface SessionSchedulePreferences {
  readonly enabled: boolean;
  /** Local wall-clock time in HH:mm format. */
  readonly startTime: string;
  /** ISO weekdays: Monday = 1, Sunday = 7. */
  readonly days: readonly number[];
}

export interface NotificationPreferences {
  readonly sessionReminderEnabled: boolean;
  readonly morningSummaryEnabled: boolean;
  readonly sessionReminderTime: string;
  readonly morningSummaryTime: string;
}

export interface DeepSleepPreferences {
  readonly maxSessionDurationHours: number;
  /** 0 means process-only; the source audio is not retained after inference. */
  readonly rawAudioRetentionDays: 0 | 1 | 3 | 7 | 14 | 30;
  readonly saveEventClips: boolean;
  /** Play a short, low-volume ambient cue after validated snoring; off by default. */
  readonly snoreResponseEnabled: boolean;
  /** Tuning for the automatic response; `snoreResponseEnabled` stays the master switch. */
  readonly snoreResponse: SnoreResponseSettings;
  readonly clipRetentionDays: 1 | 3 | 7 | 14 | 30;
  readonly historyRetentionDays: 7;
  readonly schedule: SessionSchedulePreferences;
  readonly notifications: NotificationPreferences;
  readonly theme: AppTheme;
  readonly language: string;
}

export const DEFAULT_PREFERENCES: DeepSleepPreferences = Object.freeze({
  maxSessionDurationHours: 10,
  rawAudioRetentionDays: 0,
  saveEventClips: false,
  snoreResponseEnabled: false,
  snoreResponse: DEFAULT_SNORE_RESPONSE_SETTINGS,
  clipRetentionDays: 7,
  historyRetentionDays: 7,
  schedule: Object.freeze({
    enabled: false,
    startTime: '22:00',
    days: Object.freeze([1, 2, 3, 4, 5, 6, 7]),
  }),
  notifications: Object.freeze({
    sessionReminderEnabled: false,
    morningSummaryEnabled: false,
    sessionReminderTime: '21:30',
    morningSummaryTime: '07:00',
  }),
  theme: 'system',
  language: 'en',
});

export class InvalidPreferencesError extends Error {
  constructor(
    readonly field: string,
    message: string,
  ) {
    super(message);
    this.name = 'InvalidPreferencesError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTime(value: unknown): value is string {
  return typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function isRetention(value: unknown): value is DeepSleepPreferences['rawAudioRetentionDays'] {
  return [0, 1, 3, 7, 14, 30].includes(value as number);
}

function isClipRetention(value: unknown): value is DeepSleepPreferences['clipRetentionDays'] {
  return [1, 3, 7, 14, 30].includes(value as number);
}

/** Validate persisted preferences and fill fields introduced by future migrations with safe defaults. */
export function parsePreferences(value: unknown): DeepSleepPreferences {
  if (!isRecord(value)) throw new InvalidPreferencesError('root', 'Preferences must be an object.');

  if (value.schedule !== undefined && !isRecord(value.schedule))
    throw new InvalidPreferencesError('schedule', 'Schedule preferences must be an object.');
  if (value.notifications !== undefined && !isRecord(value.notifications))
    throw new InvalidPreferencesError(
      'notifications',
      'Notification preferences must be an object.',
    );
  const scheduleInput = isRecord(value.schedule) ? value.schedule : DEFAULT_PREFERENCES.schedule;
  const notificationInput = isRecord(value.notifications)
    ? value.notifications
    : DEFAULT_PREFERENCES.notifications;
  const scheduleDays = scheduleInput.days ?? DEFAULT_PREFERENCES.schedule.days;
  const maxSessionDurationHours =
    value.maxSessionDurationHours ?? DEFAULT_PREFERENCES.maxSessionDurationHours;
  const rawAudioRetentionDays =
    value.rawAudioRetentionDays ?? DEFAULT_PREFERENCES.rawAudioRetentionDays;
  const saveEventClips = value.saveEventClips ?? DEFAULT_PREFERENCES.saveEventClips;
  const snoreResponseEnabled =
    value.snoreResponseEnabled ?? DEFAULT_PREFERENCES.snoreResponseEnabled;
  // Preferences stored before this field existed fall back to defaults (backward compatible).
  const snoreResponse = parseSnoreResponseSettings(value.snoreResponse);
  const clipRetentionDays = value.clipRetentionDays ?? DEFAULT_PREFERENCES.clipRetentionDays;

  if (
    !Number.isInteger(maxSessionDurationHours) ||
    (maxSessionDurationHours as number) < 1 ||
    (maxSessionDurationHours as number) > 12
  ) {
    throw new InvalidPreferencesError(
      'maxSessionDurationHours',
      'Session duration must be a whole number from 1 to 12 hours.',
    );
  }
  if (!isRetention(rawAudioRetentionDays)) {
    throw new InvalidPreferencesError(
      'rawAudioRetentionDays',
      'Raw audio retention must be 0, 1, 3, 7, 14 or 30 days.',
    );
  }
  if (typeof saveEventClips !== 'boolean') {
    throw new InvalidPreferencesError('saveEventClips', 'Clip saving must be enabled or disabled.');
  }
  if (typeof snoreResponseEnabled !== 'boolean') {
    throw new InvalidPreferencesError(
      'snoreResponseEnabled',
      'Snore response must be enabled or disabled.',
    );
  }
  if (!isClipRetention(clipRetentionDays)) {
    throw new InvalidPreferencesError(
      'clipRetentionDays',
      'Clip retention must be 1, 3, 7, 14 or 30 days.',
    );
  }
  if (scheduleInput.enabled !== undefined && typeof scheduleInput.enabled !== 'boolean') {
    throw new InvalidPreferencesError('schedule.enabled', 'Schedule enabled must be a boolean.');
  }
  if (!isTime(scheduleInput.startTime ?? DEFAULT_PREFERENCES.schedule.startTime)) {
    throw new InvalidPreferencesError(
      'schedule.startTime',
      'Schedule time must use 24-hour HH:mm format.',
    );
  }
  if (
    !Array.isArray(scheduleDays) ||
    scheduleDays.some((day) => !Number.isInteger(day) || day < 1 || day > 7) ||
    new Set(scheduleDays).size !== scheduleDays.length
  ) {
    throw new InvalidPreferencesError(
      'schedule.days',
      'Schedule days must be unique ISO weekdays from 1 to 7.',
    );
  }
  if (scheduleInput.enabled === true && scheduleDays.length === 0) {
    throw new InvalidPreferencesError(
      'schedule.days',
      'An enabled schedule must include at least one day.',
    );
  }

  const reminderEnabled =
    notificationInput.sessionReminderEnabled ??
    DEFAULT_PREFERENCES.notifications.sessionReminderEnabled;
  const summaryEnabled =
    notificationInput.morningSummaryEnabled ??
    DEFAULT_PREFERENCES.notifications.morningSummaryEnabled;
  const reminderTime =
    notificationInput.sessionReminderTime ?? DEFAULT_PREFERENCES.notifications.sessionReminderTime;
  const summaryTime =
    notificationInput.morningSummaryTime ?? DEFAULT_PREFERENCES.notifications.morningSummaryTime;
  if (typeof reminderEnabled !== 'boolean' || typeof summaryEnabled !== 'boolean') {
    throw new InvalidPreferencesError(
      'notifications',
      'Notification preferences must use boolean switches.',
    );
  }
  if (!isTime(reminderTime) || !isTime(summaryTime)) {
    throw new InvalidPreferencesError(
      'notifications.time',
      'Notification times must use 24-hour HH:mm format.',
    );
  }

  const theme = value.theme ?? DEFAULT_PREFERENCES.theme;
  if (theme !== 'system' && theme !== 'light' && theme !== 'dark') {
    throw new InvalidPreferencesError('theme', 'Theme must be system, light or dark.');
  }
  const language = value.language ?? DEFAULT_PREFERENCES.language;
  if (typeof language !== 'string' || !/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(language)) {
    throw new InvalidPreferencesError('language', 'Language must be a valid language tag.');
  }

  return Object.freeze({
    maxSessionDurationHours: maxSessionDurationHours as number,
    rawAudioRetentionDays,
    saveEventClips,
    snoreResponseEnabled,
    snoreResponse,
    clipRetentionDays,
    historyRetentionDays: 7,
    schedule: Object.freeze({
      enabled: scheduleInput.enabled === true,
      startTime: (scheduleInput.startTime ?? DEFAULT_PREFERENCES.schedule.startTime) as string,
      days: Object.freeze([...scheduleDays] as number[]),
    }),
    notifications: Object.freeze({
      sessionReminderEnabled: reminderEnabled,
      morningSummaryEnabled: summaryEnabled,
      sessionReminderTime: reminderTime as string,
      morningSummaryTime: summaryTime as string,
    }),
    theme,
    language,
  });
}
