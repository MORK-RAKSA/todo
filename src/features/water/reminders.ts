import * as Notifications from "expo-notifications";

const prefix = "dayflow.water.";
export async function scheduledWaterTimes() {
  const requests = await Notifications.getAllScheduledNotificationsAsync();
  return requests.filter((item) => item.identifier.startsWith(prefix));
}

export async function saveWaterTimes(times: number[]) {
  if (times.length > 0) {
    const current = await Notifications.getPermissionsAsync();
    const permission =
      current.granted || !current.canAskAgain
        ? current
        : await Notifications.requestPermissionsAsync();
    if (!permission.granted) return false;
  }
  const current = await scheduledWaterTimes();
  const desired = new Set(times.map((time) => prefix + time));
  const existing = new Set(current.map((request) => request.identifier));
  const added: string[] = [];
  try {
    for (const time of times) {
      const identifier = prefix + time;
      if (existing.has(identifier)) continue;
      await Notifications.scheduleNotificationAsync({
        identifier,
        content: {
          title: "Water reminder",
          body: "Take a moment to drink some water.",
          sound: "default",
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: Math.floor(time / 60),
          minute: time % 60,
        },
      });
      added.push(identifier);
    }
  } catch (error) {
    await Promise.allSettled(
      added.map((id) => Notifications.cancelScheduledNotificationAsync(id)),
    );
    throw error;
  }
  for (const request of current) {
    if (!desired.has(request.identifier))
      await Notifications.cancelScheduledNotificationAsync(request.identifier);
  }
  return true;
}

export async function loadWaterTimes() {
  return (await scheduledWaterTimes())
    .map(({ identifier }) => Number(identifier.slice(prefix.length)))
    .filter((time) => Number.isInteger(time) && time >= 0 && time < 1440)
    .sort((a, b) => a - b);
}

export function subscribeToWaterReminders(_onReminder: () => void) {
  return () => {};
}
