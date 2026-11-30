import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { DEFAULT_PREFERENCES } from '@deepsleep/domain';
import { syncLocalNotifications } from './local-notifications';

jest.mock('expo-notifications', () => ({
  PermissionStatus: { GRANTED: 'granted' },
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
  getAllScheduledNotificationsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
}));

describe('local notification reconciliation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (Notifications.getAllScheduledNotificationsAsync as jest.Mock).mockResolvedValue([]);
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
    (Notifications.scheduleNotificationAsync as jest.Mock).mockResolvedValue('scheduled-id');
  });

  it('does not request permissions or schedule notifications when disabled', async () => {
    await syncLocalNotifications(DEFAULT_PREFERENCES);
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('replaces only DeepSleep reminders and schedules generic local content', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    (Notifications.getAllScheduledNotificationsAsync as jest.Mock).mockResolvedValue([
      { identifier: 'ours', content: { data: { deepsleepOwned: true } } },
      { identifier: 'other-app', content: { data: { deepsleepOwned: false } } },
    ]);
    const preferences = {
      ...DEFAULT_PREFERENCES,
      notifications: {
        ...DEFAULT_PREFERENCES.notifications,
        sessionReminderEnabled: true,
        morningSummaryEnabled: true,
      },
    };

    await syncLocalNotifications(preferences);

    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('ours');
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      'deepsleep-reminders',
      expect.objectContaining({ name: 'Sleep reminders' }),
    );
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({
      content: expect.objectContaining({ data: { deepsleepOwned: true, kind: 'session-reminder' } }),
      trigger: expect.objectContaining({ type: 'daily', hour: 21, minute: 30, channelId: 'deepsleep-reminders' }),
    }));
  });

  it('does not schedule reminders when permission is denied', async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });
    const preferences = {
      ...DEFAULT_PREFERENCES,
      notifications: { ...DEFAULT_PREFERENCES.notifications, sessionReminderEnabled: true },
    };

    await expect(syncLocalNotifications(preferences)).rejects.toThrow('Notification permission was not granted.');
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});
