import { expect, test } from "bun:test";

import { nextDayIndex, parseNumber, weekStart } from "./format";

test("the next workout follows the last one done and wraps around", () => {
  expect(nextDayIndex(["a", "b", "c"], null)).toBe(0);
  expect(nextDayIndex(["a", "b", "c"], "a")).toBe(1);
  expect(nextDayIndex(["a", "b", "c"], "c")).toBe(0);
  expect(nextDayIndex(["a", "b", "c"], "gone")).toBe(0);
});

test("loads are read the way people type them", () => {
  expect(parseNumber("42,5")).toBe(42.5);
  expect(parseNumber(" 40 kg")).toBe(40);
  expect(parseNumber("")).toBeNull();
});

test("the week starts on Monday", () => {
  expect(weekStart(new Date(2026, 11, 17)).getDate()).toBe(14);
  expect(weekStart(new Date(2026, 11, 20)).getDate()).toBe(14);
});
