import { describe, expect, it } from "vitest";
import { sampleDocs } from "./sample-student.mjs";

const docsOn = (today: Date) => sampleDocs(today, "America/Toronto");
const assessmentsOn = (today: Date) =>
  docsOn(today)
    .filter(({ path }) => path.includes("/assessments/"))
    .map(({ data }) => data as { courseName: string; dueDate: string; weight: number });

describe("sampleDocs", () => {
  it("gives every course weights that add up to 100", () => {
    const totals = new Map<string, number>();
    for (const { courseName, weight } of assessmentsOn(new Date(2026, 9, 15))) {
      totals.set(courseName, (totals.get(courseName) ?? 0) + weight);
    }
    expect([...totals.values()]).toEqual([100, 100, 100, 100]);
  });

  it("counts due dates from today, across a year's end", () => {
    const dates = assessmentsOn(new Date(2026, 11, 31, 23, 30)).map(({ dueDate }) => dueDate);
    expect(dates).toContain("2026-12-31");
    expect(dates).toContain("2027-01-01");
    expect(dates).toContain("2026-12-29");
  });

  it("names the current and next semester from the month", () => {
    const names = (today: Date) =>
      docsOn(today)
        .filter(({ path }) => /^semesters\/[^/]+$/.test(path))
        .map(({ data }) => (data as { name: string }).name);
    expect(names(new Date(2026, 11, 21))).toEqual(["Fall 2026", "Winter 2027"]);
    expect(names(new Date(2027, 0, 5))).toEqual(["Winter 2027", "Summer 2027"]);
    expect(names(new Date(2027, 7, 31))).toEqual(["Summer 2027", "Fall 2027"]);
  });
});
