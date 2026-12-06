import {
  playReminderSound,
  prepareReminderSound,
} from "../../components/ui/reminder-sound";

const key = "routine:water-reminders";
const lastKey = "routine:last-water-reminder";

export async function loadWaterTimes(): Promise<number[]> {
  const times: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
  return Array.isArray(times)
    ? times.filter((time) => Number.isInteger(time) && time >= 0 && time < 1440)
    : [];
}

export async function saveWaterTimes(times: number[]) {
  localStorage.setItem(key, JSON.stringify(times));
  if (times.length) void prepareReminderSound();
  return true;
}

export function subscribeToWaterReminders(onReminder: () => void) {
  async function check() {
    if (document.visibilityState !== "visible") return;
    try {
      const now = new Date();
      const stamp = String(Math.floor(now.getTime() / 60_000));
      const times = await loadWaterTimes();
      if (!times.includes(now.getHours() * 60 + now.getMinutes())) return;
      if (localStorage.getItem(lastKey) === stamp) return;
      localStorage.setItem(lastKey, stamp);
      onReminder();
      void playReminderSound();
    } catch {
      // Foreground reminders are best-effort if browser storage is unavailable.
    }
  }
  let soundReady = false;
  function unlockSound() {
    if (
      soundReady ||
      !localStorage.getItem(key) ||
      localStorage.getItem(key) === "[]"
    )
      return;
    soundReady = true;
    void prepareReminderSound().then((ready) => {
      soundReady = ready;
    });
  }
  window.addEventListener("click", unlockSound, true);
  const timer = setInterval(() => void check(), 2000);
  document.addEventListener("visibilitychange", check);
  void check();
  return () => {
    clearInterval(timer);
    window.removeEventListener("click", unlockSound, true);
    document.removeEventListener("visibilitychange", check);
  };
}
