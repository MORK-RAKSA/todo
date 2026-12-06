export function dayKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${String(date.getFullYear()).padStart(4, "0")}-${month}-${day}`;
}
export function offsetDay(date: Date, days: number) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + days,
    12,
  );
}
export function dateStrip(date: Date) {
  const monday = offsetDay(date, -((date.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => offsetDay(monday, index));
}

export function isDayKey(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const day = new Date(2000, 0, 1, 12);
  day.setFullYear(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return dayKey(day) === value;
}
