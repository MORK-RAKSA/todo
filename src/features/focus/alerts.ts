import * as Notifications from "expo-notifications";

const identifier = "dayflow.focus.complete";
let queue = Promise.resolve();

export async function allowFocusSound() {
  const status = await Notifications.getPermissionsAsync();
  if (status.granted || !status.canAskAgain) return status.granted;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export function updateFocusSound(deadline: number | null, sound: boolean) {
  const update = queue.then(async () => {
    if (deadline !== null && deadline <= Date.now()) return;
    if (!sound || deadline === null) {
      await Notifications.cancelScheduledNotificationAsync(identifier);
      return;
    }
    if (!(await Notifications.getPermissionsAsync()).granted)
      throw new Error("Notifications are disabled.");
    if (deadline <= Date.now()) return;
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title: "Timer complete",
        body: "Your Routine session has ended.",
        sound: "default",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(deadline),
      },
    });
  });
  queue = update.catch(() => {});
  return update;
}

export async function previewFocusSound() {
  return false;
}
