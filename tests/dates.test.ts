import {
  dateStrip,
  dayKey,
  isDayKey,
  offsetDay,
} from "../src/features/today/dates";

test("a Monday-first week crosses the year boundary", () => {
  expect(dateStrip(new Date(2027, 0, 1)).map(dayKey)).toEqual([
    "2026-12-28",
    "2026-12-29",
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
    "2027-01-03",
  ]);
});
test("calendar movement rolls over leap day", () => {
  expect(dayKey(offsetDay(new Date(2028, 1, 28), 1))).toBe("2028-02-29");
});

test("deep-link dates reject nonexistent calendar days", () => {
  expect(isDayKey("2028-02-29")).toBe(true);
  expect(isDayKey("2027-02-29")).toBe(false);
});
