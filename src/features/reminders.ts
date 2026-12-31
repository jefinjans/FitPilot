import { Platform } from 'react-native';

import { days } from '@/domain/model';

const channelId = 'workout-reminders';
const tag = 'fitpilot-workout';

export async function activateReminderPresentation() {
  const { setNotificationHandler } = await import('expo-notifications');
  setNotificationHandler({ handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
  }) });
}

export async function setWorkoutReminders(time: string | null, trainingDays: string[]) {
  const notifications = await import('expo-notifications');
  const {
    AndroidImportance, SchedulableTriggerInputTypes, cancelScheduledNotificationAsync,
    getAllScheduledNotificationsAsync, getPermissionsAsync, requestPermissionsAsync, scheduleNotificationAsync,
    setNotificationChannelAsync,
  } = notifications;

  const existing = (await getAllScheduledNotificationsAsync()).filter((entry) => entry.content.data?.kind === tag);
  const added: string[] = [];

  if (time) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Enter a time as HH:MM using the 24-hour clock.');
    if (Platform.OS === 'android') await setNotificationChannelAsync(channelId, { name: 'Workout reminders', importance: AndroidImportance.DEFAULT });
    const permission = await getPermissionsAsync();
    if (!permission.granted && (!permission.canAskAgain || !(await requestPermissionsAsync()).granted)) {
      throw new Error('Allow notifications in Android settings to use workout reminders.');
    }
    const [hour, minute] = time.split(':').map(Number);
    try {
      for (const [index, day] of days.entries()) {
        if (!trainingDays.includes(day)) continue;
        const id = await scheduleNotificationAsync({
          content: { title: 'Time to train', body: 'Open FitPilot to see your workout.', data: { kind: tag } },
          trigger: { type: SchedulableTriggerInputTypes.WEEKLY, channelId, weekday: (index + 1) % 7 + 1, hour, minute },
        });
        added.push(id);
      }
    } catch (error) {
      await Promise.allSettled(added.map((id) => cancelScheduledNotificationAsync(id)));
      throw error;
    }
  }
  try {
    await Promise.all(existing.map((entry) => cancelScheduledNotificationAsync(entry.identifier)));
  } catch (error) {
    await Promise.allSettled(added.map((id) => cancelScheduledNotificationAsync(id)));
    throw error;
  }
}
