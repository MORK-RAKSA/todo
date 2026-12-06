import { dateStrip, offsetDay } from "../today/dates";

export function monthGrid(date: Date) {
  const first = new Date(date.getFullYear(), date.getMonth(), 1, 12);
  const start = dateStrip(first)[0];
  return Array.from({ length: 42 }, (_, index) => offsetDay(start, index));
}

export function clockLabel(minutes: number, day: Date) {
  const time = new Date(day);
  time.setHours(0, minutes, 0, 0);
  return time.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function dateAtMinute(minutes: number, date = new Date()) {
  const value = new Date(date);
  value.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return value;
}
