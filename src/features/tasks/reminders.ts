import * as Notifications from "expo-notifications";
import * as Haptics from "expo-haptics";
import type { SQLiteDatabase } from "expo-sqlite";
import { dateAtMinute } from "../planner/calendar";

type ReminderRow = {
  id: number;
  title: string;
  day: string;
  reminder_minute: number;
  reminder_mode: "Sound" | "Vibration" | "Both";
};
const prefix = "dayflow.task.";
let queue = Promise.resolve();

export async function allowTaskAlerts() {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !current.canAskAgain) return current.granted;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export function reconcileTaskAlerts(db: SQLiteDatabase) {
  const operation = queue.then(async () => {
    const permissions = await Notifications.getPermissionsAsync();
    if (!permissions.granted) return;
    const current = await Notifications.getAllScheduledNotificationsAsync();
    const tasks = db.getAllSync<ReminderRow>(
      "SELECT id,title,day,reminder_minute,reminder_mode FROM tasks WHERE day IS NOT NULL AND reminder_minute IS NOT NULL AND reminder_mode IS NOT NULL AND completed=0",
    );
    const desired = new Set<string>();
    const existing = new Map(
      current
        .filter(({ identifier }) => identifier.startsWith(prefix))
        .map((request) => [request.identifier, request]),
    );
    for (const task of tasks) {
      const date = dateAtMinute(
        task.reminder_minute,
        new Date(`${task.day}T12:00:00`),
      );
      if (date.getTime() <= Date.now()) continue;
      const identifier = prefix + task.id;
      desired.add(identifier);
      const request = existing.get(identifier);
      if (
        request?.content.data?.taskReminderAt === date.getTime() &&
        request.content.data.taskReminderMode === task.reminder_mode &&
        request.content.body === task.title
      )
        continue;
      await Notifications.scheduleNotificationAsync({
        identifier,
        content: {
          title: "Task reminder",
          body: task.title,
          sound: task.reminder_mode === "Vibration" ? false : "default",
          data: {
            taskReminderAt: date.getTime(),
            taskReminderMode: task.reminder_mode,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date,
        },
      });
    }
    for (const identifier of existing.keys()) {
      if (!desired.has(identifier))
        await Notifications.cancelScheduledNotificationAsync(identifier);
    }
  });
  queue = operation.catch(() => {});
  return operation;
}

export function subscribeToTaskVibration() {
  return Notifications.addNotificationReceivedListener(({ request }) => {
    if (!request.identifier.startsWith(prefix)) return;
    const mode = request.content.data?.taskReminderMode;
    if (mode === "Vibration" || mode === "Both")
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Warning,
      ).catch(() => {});
  });
}
