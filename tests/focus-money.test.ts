import { nextPhase, remainingMs } from "../src/features/focus/model";
import { formatAmount, parseAmount } from "../src/features/money/amount";

test("timer recovers from its absolute deadline and keeps paused time", () => {
  expect(remainingMs(10_000, 9_000, 8_000)).toBe(2_000);
  expect(remainingMs(10_000, 9_000, 12_000)).toBe(0);
  expect(remainingMs(null, 9_000, 12_000)).toBe(9_000);
});

test("fourth focus advances to a long break and resets the cycle afterward", () => {
  expect(nextPhase("Focus", 2)).toEqual({ phase: "Short break", cycle: 2 });
  expect(nextPhase("Focus", 3)).toEqual({ phase: "Long break", cycle: 3 });
  expect(nextPhase("Long break", 3)).toEqual({ phase: "Focus", cycle: 0 });
});

test("amount parsing validates currency precision and safe integers", () => {
  expect(parseAmount("25.10", "USD")).toBe(2510);
  expect(parseAmount("25.10", "KHR")).toBeNull();
  expect(parseAmount("−1.25", "USD")).toBeNull();
  expect(parseAmount("-1.25", "USD")).toBe(-125);
  expect(parseAmount("90071992547409.92", "USD")).toBeNull();
  expect(parseAmount("9007199254740991", "KHR")).toBe(Number.MAX_SAFE_INTEGER);
  expect(formatAmount(-125n, "USD")).toBe("−$1.25");
});

test("custom focus cycles take a long break after the configured number of sessions", () => {
  expect(nextPhase("Focus", 3, 6)).toEqual({ phase: "Short break", cycle: 3 });
  expect(nextPhase("Focus", 5, 6)).toEqual({ phase: "Long break", cycle: 5 });
  expect(nextPhase("Long break", 5, 6)).toEqual({ phase: "Focus", cycle: 0 });
  expect(nextPhase("Focus", 0, 1)).toEqual({ phase: "Long break", cycle: 0 });
});
