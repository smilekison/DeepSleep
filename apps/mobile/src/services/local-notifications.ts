import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import type { DeepSleepPreferences } from '@deepsleep/domain';

const CHANNEL_ID = 'deepsleep-reminders';
const OWNED_MARKER = 'deepsleepOwned';

function parseTime(value: string): { hour: number; minute: number } {
  const parts = value.split(':');
  const hour = Number(parts[0]);
  const minute = Number(parts[1]);
  if (parts.length !== 2 || !Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error('Notification time is invalid.');
  }
  return { hour, minute };
}

async function cancelDeepSleepNotifications(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const owned = scheduled.filter((request) => request.content.data?.[OWNED_MARKER] === true);
  await Promise.all(owned.map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier)));
}

async function ensureNotificationPermission(): Promise<void> {
  let permission = await Notifications.getPermissionsAsync();
  if (permission.status !== Notifications.PermissionStatus.GRANTED) {
    permission = await Notifications.requestPermissionsAsync();
  }
  if (permission.status !== Notifications.PermissionStatus.GRANTED) {
    throw new Error('Notification permission was not granted. Your notification preferences were saved, but reminders are not scheduled.');
  }
}

/**
 * Reconciles only DeepSleep-owned local reminders. No push token, account or network
 * request is used, and notification text never reveals sound detections.
 */
export async function syncLocalNotifications(preferences: DeepSleepPreferences): Promise<void> {
  await cancelDeepSleepNotifications();

  const { sessionReminderEnabled, morningSummaryEnabled } = preferences.notifications;
  if (!sessionReminderEnabled && !morningSummaryEnabled) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Sleep reminders',
      importance: AndroidImportance.DEFAULT,
      vibrationPattern: [],
      sound: null,
    });
  }

  await ensureNotificationPermission();

  if (sessionReminderEnabled) {
    const time = parseTime(preferences.notifications.sessionReminderTime);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'A gentle sleep reminder',
        body: 'Your sleep session is ready when you are.',
        data: { [OWNED_MARKER]: true, kind: 'session-reminder' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        ...time,
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
      },
    });
  }

  if (morningSummaryEnabled) {
    const time = parseTime(preferences.notifications.morningSummaryTime);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Your morning summary is ready',
        body: 'Open DeepSleep when you are ready to review your night.',
        data: { [OWNED_MARKER]: true, kind: 'morning-summary' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        ...time,
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
      },
    });
  }
}
