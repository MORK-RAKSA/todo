import {
  playReminderSound,
  prepareReminderSound,
} from "../../components/ui/reminder-sound";

let timer: ReturnType<typeof setTimeout> | undefined;

export const allowFocusSound = prepareReminderSound;
export const previewFocusSound = playReminderSound;

export async function updateFocusSound(
  deadline: number | null,
  sound: boolean,
) {
  clearTimeout(timer);
  if (!sound || deadline === null || deadline <= Date.now()) return;
  timer = setTimeout(() => {
    if (document.visibilityState === "visible" && Date.now() - deadline < 5000)
      void playReminderSound();
  }, deadline - Date.now());
}
