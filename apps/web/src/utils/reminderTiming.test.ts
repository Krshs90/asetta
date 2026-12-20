import { describe, expect, it } from "vitest";
import { isPresetTiming, parseCustomDays, timingLabel } from "./reminderTiming";

describe("isPresetTiming", () => {
  it("is true for the menu's own choices only", () => {
    expect([1, 2, 3, 7].every(isPresetTiming)).toBe(true);
    expect([0, 4, 5, 14, 30].some(isPresetTiming)).toBe(false);
  });
});

describe("timingLabel", () => {
  it("names a day, several days and a week", () => {
    expect(timingLabel(1)).toBe("1 day before");
    expect(timingLabel(2)).toBe("2 days before");
    expect(timingLabel(7)).toBe("1 week before");
    expect(timingLabel(12)).toBe("12 days before");
  });
});

describe("parseCustomDays", () => {
  it("reads a whole number of days", () => {
    expect(parseCustomDays("5")).toBe(5);
    expect(parseCustomDays(" 14 ")).toBe(14);
  });

  it("keeps it from 1 to 30", () => {
    expect(parseCustomDays("0")).toBe(1);
    expect(parseCustomDays("31")).toBe(30);
    expect(parseCustomDays("999")).toBe(30);
  });

  it("reads nothing from text that isn't one, so a half-typed field saves nothing", () => {
    for (const raw of ["", " ", "-", "2.5", "abc", "-3", "1e1"]) {
      expect(parseCustomDays(raw), raw).toBeNull();
    }
  });
});
