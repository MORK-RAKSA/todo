import { dateAtMinute, monthGrid } from "../src/features/planner/calendar";
import { dayKey } from "../src/features/today/dates";

test("month grid spans complete Monday-first weeks across month boundaries", () => {
  const grid = monthGrid(new Date(2026, 11, 3));
  expect(grid).toHaveLength(42);
  expect(dayKey(grid[0])).toBe("2026-11-30");
  expect(dayKey(grid[41])).toBe("2027-01-10");
});
test("picker dates retain the selected day and minute", () => {
  const day = new Date(2026, 11, 3, 12);
  const time = dateAtMinute(570, day);
  expect(dayKey(time)).toBe(dayKey(day));
  expect(time.getHours()).toBe(9);
  expect(time.getMinutes()).toBe(30);
});
