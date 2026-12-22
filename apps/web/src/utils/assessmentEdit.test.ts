import { describe, expect, it } from "vitest";
import { makeAssessment } from "@/test/assessments";
import {
  checkEdit,
  editValues,
  emptyValues,
  withoutErrors,
  type EditValues,
} from "./assessmentEdit";

const assessment = makeAssessment({ assignmentName: "Midterm", courseName: "CIS 3760" });
const check = (edits: Partial<EditValues>, original = assessment, courses = ["PSYC 1000"]) =>
  checkEdit({ ...editValues(original), ...edits }, original, courses);

describe("checkEdit", () => {
  it("saves only what the form edits, so the rules accept the write", () => {
    expect(check({})).toEqual({
      fields: {
        assignmentName: "Midterm",
        courseName: "CIS 3760",
        dueDate: "2026-10-15",
        dueTime: "23:59",
        weight: 10,
        status: "Not started",
      },
    });
  });

  it("trims the name and turns another spelling of a course into that course", () => {
    expect(check({ assignmentName: "  Final ", courseName: "psyc1000" })).toMatchObject({
      fields: { assignmentName: "Final", courseName: "PSYC 1000" },
    });
  });

  it("keeps an untouched course name as it is, even beside one spelled almost the same", () => {
    const original = makeAssessment({ courseName: "psyc 1000" });
    expect(check({}, original)).toMatchObject({ fields: { courseName: "psyc 1000" } });
  });

  it.each([
    ["", 0],
    ["12.5", 12.5],
    [" 40 ", 40],
    ["0", 0],
    ["100", 100],
  ])("reads the weight %j as %d", (weight, saved) => {
    expect(check({ weight })).toMatchObject({ fields: { weight: saved } });
  });

  it.each(["abc", "-5", "101", "1e400"])("refuses the weight %j", (weight) => {
    expect(check({ weight })).toEqual({ errors: { weight: "Enter a weight from 0 to 100" } });
  });

  it("lets an older weight over 100 stay while something else is edited", () => {
    const original = makeAssessment({ weight: 150 });
    expect(check({ assignmentName: "Final" }, original)).toMatchObject({ fields: { weight: 150 } });
  });

  it("names every field that can't be saved", () => {
    expect(
      check({ assignmentName: " ", courseName: "", dueDate: "", dueTime: "", weight: "x" }),
    ).toEqual({
      errors: {
        assignmentName: "Enter a name",
        courseName: "Enter a course name",
        dueDate: "Pick a date",
        dueTime: "Pick a time",
        weight: "Enter a weight from 0 to 100",
      },
    });
  });

  it.each(["0026-01-15", "1999-12-31", "2100-01-01", "202703-03-25"])(
    "refuses a due date outside 2000 to 2099 (%j)",
    (dueDate) => {
      expect(check({ dueDate })).toEqual({
        errors: { dueDate: "Enter a year from 2000 to 2099" },
      });
    },
  );
});

describe("a new assessment", () => {
  const typed = { assignmentName: "Quiz 1", courseName: "psyc1000" };

  it("is due at the end of its day, not started, with no weight until one is typed", () => {
    expect(checkEdit({ ...emptyValues("2026-12-20"), ...typed }, null, ["PSYC 1000"])).toEqual({
      fields: {
        assignmentName: "Quiz 1",
        courseName: "PSYC 1000",
        dueDate: "2026-12-20",
        dueTime: "23:59",
        weight: 0,
        status: "Not started",
      },
    });
  });

  it("needs a name and a course", () => {
    expect(checkEdit(emptyValues("2026-12-20"), null, [])).toEqual({
      errors: { assignmentName: "Enter a name", courseName: "Enter a course name" },
    });
  });
});

it("withoutErrors drops only the errors of the fields being fixed", () => {
  const errors = { assignmentName: "Enter a name", weight: "Enter a weight from 0 to 100" };
  expect(withoutErrors(errors, { weight: "12" })).toEqual({ assignmentName: "Enter a name" });
});
