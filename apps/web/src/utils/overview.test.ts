import { describe, expect, it } from "vitest";
import { makeAssessment } from "@/test/assessments";
import { heaviestWeek, weekAhead, weekKeyOf, workloadByWeek } from "./overview";

describe("weekAhead", () => {
  const now = new Date(2026, 11, 20, 14, 0);

  it("is today and the six days after it", () => {
    const days = weekAhead([], now);
    expect(days.map((day) => day.key)).toEqual([
      "2026-12-20",
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
    ]);
  });

  it("crosses into the next month and year", () => {
    const days = weekAhead([], new Date(2026, 11, 29, 9, 0));
    expect(days.map((day) => day.key)).toEqual([
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
      "2027-01-04",
    ]);
  });

  it("puts each assessment on its day, earliest first, and leaves out the rest", () => {
    const late = makeAssessment({ id: "late", dueDate: "2026-12-22", dueTime: "23:59" });
    const early = makeAssessment({ id: "early", dueDate: "2026-12-22", dueTime: "09:00" });
    const past = makeAssessment({ id: "past", dueDate: "2026-12-19" });
    const later = makeAssessment({ id: "later", dueDate: "2026-12-27" });
    const days = weekAhead([late, past, early, later], now);
    expect(days[2].due.map((a) => a.id)).toEqual(["early", "late"]);
    expect(days.flatMap((day) => day.due).map((a) => a.id)).toEqual(["early", "late"]);
  });

  it("keeps finished work on its day, so a day shows what was due", () => {
    const done = makeAssessment({ id: "done", dueDate: "2026-12-20", status: "Submitted" });
    expect(weekAhead([done], now)[0].due).toEqual([done]);
  });

  it("leaves out an assessment whose date is a placeholder", () => {
    const flagged = makeAssessment({ dueDate: "2026-12-20", needsReview: true });
    expect(weekAhead([flagged], now)[0].due).toEqual([]);
  });
});

describe("workloadByWeek", () => {
  it("is empty with nothing dated", () => {
    expect(workloadByWeek([])).toEqual([]);
    expect(workloadByWeek([makeAssessment({ needsReview: true })])).toEqual([]);
  });

  it("runs from the first week to the last, Sunday first, with empty weeks in between", () => {
    const weeks = workloadByWeek([
      makeAssessment({ id: "a", dueDate: "2026-12-02", weight: 10 }),
      makeAssessment({ id: "b", dueDate: "2026-12-05", weight: 15 }),
      makeAssessment({ id: "c", dueDate: "2026-12-21", weight: 40 }),
    ]);
    expect(weeks.map(({ key, weight, count }) => [key, weight, count])).toEqual([
      ["2026-11-29", 25, 2],
      ["2026-12-06", 0, 0],
      ["2026-12-13", 0, 0],
      ["2026-12-20", 40, 1],
    ]);
  });

  it("counts an assessment with no weight but adds nothing for it", () => {
    const weeks = workloadByWeek([
      makeAssessment({ dueDate: "2026-12-21", weight: 20 }),
      makeAssessment({ id: "b", dueDate: "2026-12-22", weight: Number.NaN }),
    ]);
    expect(weeks).toHaveLength(1);
    expect(weeks[0]).toMatchObject({ weight: 20, count: 2 });
  });

  it("crosses a change to or from daylight time without losing or doubling a week", () => {
    const weeks = workloadByWeek([
      makeAssessment({ id: "a", dueDate: "2026-10-28" }),
      makeAssessment({ id: "b", dueDate: "2026-11-11" }),
      makeAssessment({ id: "c", dueDate: "2027-03-17" }),
    ]);
    const keys = weeks.map((week) => week.key);
    expect(keys[0]).toBe("2026-10-25");
    expect(keys[1]).toBe("2026-11-01");
    expect(keys[2]).toBe("2026-11-08");
    expect(keys.at(-1)).toBe("2027-03-14");
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toHaveLength(21);
  });

  it("ignores out-of-range years so a bad saved date does not explode the chart", () => {
    const weeks = workloadByWeek([
      makeAssessment({ id: "bad-far", dueDate: "202703-03-25", weight: 20 }),
      makeAssessment({ id: "bad-early", dueDate: "0026-01-15", weight: 10 }),
      makeAssessment({ id: "ok-a", dueDate: "2026-12-02", weight: 15 }),
      makeAssessment({ id: "ok-b", dueDate: "2026-12-09", weight: 25 }),
    ]);
    expect(weeks.map(({ key, weight, count }) => [key, weight, count])).toEqual([
      ["2026-11-29", 15, 1],
      ["2026-12-06", 25, 1],
    ]);
  });
});

describe("weekKeyOf", () => {
  it("is the key of the week's Sunday, as workloadByWeek keys it", () => {
    expect(weekKeyOf(new Date(2026, 11, 20, 9, 0))).toBe("2026-12-20");
    expect(weekKeyOf(new Date(2026, 11, 26, 23, 59))).toBe("2026-12-20");
    expect(weekKeyOf(new Date(2027, 0, 1, 12, 0))).toBe("2026-12-27");
  });
});

describe("heaviestWeek", () => {
  it("is the week carrying the most weight, the earlier one on a tie", () => {
    const weeks = workloadByWeek([
      makeAssessment({ id: "a", dueDate: "2026-12-02", weight: 30 }),
      makeAssessment({ id: "b", dueDate: "2026-12-09", weight: 30 }),
      makeAssessment({ id: "c", dueDate: "2026-12-16", weight: 10 }),
    ]);
    expect(heaviestWeek(weeks)?.key).toBe("2026-11-29");
  });

  it("is null when no week carries weight", () => {
    expect(heaviestWeek(workloadByWeek([makeAssessment({ weight: 0 })]))).toBeNull();
    expect(heaviestWeek([])).toBeNull();
  });
});
