import {
  parseDuration,
  readCompletionAlert,
  readDurations,
} from "../src/features/focus/model";
import { addReminderTime } from "../src/features/water/model";

test("custom focus durations validate and retain defaults for invalid values", () => {
  expect(parseDuration("45")).toBe(45);
  expect(parseDuration("0")).toBeNull();
  expect(parseDuration("2.5")).toBeNull();
  expect(readDurations('{"Focus":45,"Short break":200}')).toEqual({
    Focus: 45,
    "Short break": 5,
    "Long break": 15,
  });
});
test("water reminder times sort, deduplicate, and cap the schedule", () => {
  expect(addReminderTime([810], 480)).toEqual([480, 810]);
  expect(addReminderTime([480, 810], 480)).toEqual([480, 810]);
  expect(addReminderTime([], 1440)).toEqual([]);
  expect(addReminderTime([1, 2, 3, 4, 5, 6], 7)).toEqual([1, 2, 3, 4, 5, 6]);
});

test("Focus alert supports saved options and preserves vibration for older installations", () => {
  expect(readCompletionAlert('{"Focus":35,"alert":"Both"}')).toBe("Both");
  expect(readCompletionAlert('{"Focus":35}')).toBe("Vibration");
  expect(readCompletionAlert("invalid")).toBe("Vibration");
});
