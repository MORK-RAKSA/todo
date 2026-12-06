export const durations = { Focus: 25, "Short break": 5, "Long break": 15 };
export type Phase = keyof typeof durations;
export function remainingMs(
  deadline: number | null,
  remaining: number,
  now: number,
) {
  return deadline === null ? remaining : Math.max(0, deadline - now);
}
export function nextPhase(
  phase: Phase,
  cycle: number,
  sessionCount = 4,
): { phase: Phase; cycle: number } {
  const index = Math.min(cycle, sessionCount - 1);
  if (phase === "Focus")
    return {
      phase: index === sessionCount - 1 ? "Long break" : "Short break",
      cycle: index,
    };
  return {
    phase: "Focus",
    cycle: phase === "Long break" ? 0 : (index + 1) % sessionCount,
  };
}

export function parseDuration(value: string) {
  if (!/^\d{1,3}$/.test(value.trim())) return null;
  const minutes = Number(value);
  return minutes >= 1 && minutes <= 180 ? minutes : null;
}

export function readDurations(value?: string) {
  try {
    const stored = JSON.parse(value ?? "{}");
    return {
      Focus: parseDuration(String(stored?.Focus)) ?? durations.Focus,
      "Short break":
        parseDuration(String(stored?.["Short break"])) ??
        durations["Short break"],
      "Long break":
        parseDuration(String(stored?.["Long break"])) ??
        durations["Long break"],
    };
  } catch {
    return durations;
  }
}

export const completionOptions = [
  "Silent",
  "Sound",
  "Vibration",
  "Both",
] as const;
export type CompletionAlert = (typeof completionOptions)[number];
export function readCompletionAlert(value?: string): CompletionAlert {
  try {
    const alert: unknown = JSON.parse(value ?? "{}")?.alert;
    return completionOptions.find((option) => option === alert) ?? "Vibration";
  } catch {
    return "Vibration";
  }
}

export function readSessionCount(value?: string) {
  try {
    const count = JSON.parse(value ?? "{}")?.sessions;
    return Number.isInteger(count) && count >= 1 && count <= 12
      ? (count as number)
      : 4;
  } catch {
    return 4;
  }
}
