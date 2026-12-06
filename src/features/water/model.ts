export function addReminderTime(times: number[], minutes: number) {
  if (
    !Number.isInteger(minutes) ||
    minutes < 0 ||
    minutes >= 1440 ||
    times.length >= 6 ||
    times.includes(minutes)
  )
    return times;
  return [...times, minutes].sort((a, b) => a - b);
}
