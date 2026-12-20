import { describe, expect, it } from "vitest";
import { dateString } from "./dateUtils";
import { addMonths, dayForKey, monthSummary, monthWeeks } from "./calendar";

describe("monthWeeks", () => {
  it("fills whole weeks around the month, Sunday first", () => {
    const weeks = monthWeeks(2026, 11);
    expect(weeks).toHaveLength(5);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(dateString(weeks[0][0].date)).toBe("2026-11-29");
    expect(dateString(weeks[4][6].date)).toBe("2027-01-02");
  });

  it.each([
    ["a February that fits four weeks", 2026, 1, 4, 28],
    ["a leap February", 2028, 1, 5, 29],
    ["a month that reaches into six weeks", 2026, 7, 6, 31],
  ])("holds each day once in %s", (_, year, month, weeks, days) => {
    const grid = monthWeeks(year, month);
    expect(grid).toHaveLength(weeks);
    const own = grid.flat().filter((day) => day.isCurrentMonth);
    expect(own.map((day) => day.date.getDate())).toEqual(
      Array.from({ length: days }, (_, i) => i + 1),
    );
  });

  it("skips and repeats no day where the clocks change", () => {
    for (const month of [2, 10]) {
      const days = monthWeeks(2026, month)
        .flat()
        .map((day) => dateString(day.date));
      expect(new Set(days).size).toBe(days.length);
    }
  });
});

describe("addMonths", () => {
  it.each([
    ["2026-12-20", 1, "2027-01-20"],
    ["2026-01-31", 1, "2026-02-28"],
    ["2026-03-31", -1, "2026-02-28"],
    ["2026-01-15", -1, "2025-12-15"],
  ])("goes from %s by %d to %s", (from, by, to) => {
    const [year, month, day] = from.split("-").map(Number);
    expect(dateString(addMonths(new Date(year, month - 1, day), by))).toBe(to);
  });
});

describe("dayForKey", () => {
  // A Wednesday
  const day = new Date(2026, 11, 30);

  it.each([
    ["ArrowLeft", "2026-12-29"],
    ["ArrowRight", "2026-12-31"],
    ["ArrowUp", "2026-12-23"],
    ["ArrowDown", "2027-01-06"],
    ["Home", "2026-12-27"],
    ["End", "2027-01-02"],
    ["PageUp", "2026-11-30"],
    ["PageDown", "2027-01-30"],
  ])("%s moves to %s", (key, to) => {
    expect(dateString(dayForKey(day, key) as Date)).toBe(to);
  });

  it.each(["Enter", "a", "Tab"])("leaves %s to the day itself", (key) => {
    expect(dayForKey(day, key)).toBeNull();
  });
});

describe("monthSummary", () => {
  it.each([
    [0, 0, "Nothing due in December"],
    [3, 3, "3 due in December"],
    [5, 2, "5 due in December, 2 to do"],
    [5, 0, "5 due in December, all done"],
  ])("says %d due with %d to do as %j", (due, toDo, text) => {
    expect(monthSummary("December", due, toDo)).toBe(text);
  });
});
