import { describe, expect, it } from "vitest";
import { parseAiAssessments } from "./aiResponse";
import {
  ASSESSMENTS_SCHEMA,
  EXAMPLE_OUTLINE,
  EXAMPLE_ROWS,
  SYSTEM_INSTRUCTION,
  extractionPrompt,
} from "./prompt";

const LOCAL_DATE = "2026-09-01";

describe("the prompt's example", () => {
  it("is shown in the instructions, row by row", () => {
    expect(SYSTEM_INSTRUCTION).toContain(EXAMPLE_OUTLINE);
    for (const row of EXAMPLE_ROWS) expect(SYSTEM_INSTRUCTION).toContain(JSON.stringify(row));
  });

  it("asks for every field the schema requires, and no other", () => {
    const required = (ASSESSMENTS_SCHEMA as { items: { required: string[] } }).items.required;
    for (const row of EXAMPLE_ROWS) expect(Object.keys(row).sort()).toEqual([...required].sort());
  });

  it("is kept by the server as written, blank dates flagged for review", () => {
    const stored = parseAiAssessments(JSON.stringify(EXAMPLE_ROWS), EXAMPLE_OUTLINE, LOCAL_DATE);
    expect(stored).toEqual(
      EXAMPLE_ROWS.map((row) => ({
        courseName: row.courseName,
        assignmentName: row.assignmentName,
        dueDate: row.dueDate || LOCAL_DATE,
        dueTime: row.dueTime,
        weight: row.weight,
        status: "Not started",
        ...(row.dueDate ? {} : { needsReview: true }),
      })),
    );
  });

  it("adds up to 100 without its bonus", () => {
    const total = EXAMPLE_ROWS.filter((row) => !row.assignmentName.includes("(bonus)")).reduce(
      (sum, row) => sum + row.weight,
      0,
    );
    expect(total).toBe(100);
  });
});

describe("extractionPrompt", () => {
  it("gives today's date and the outline between its markers", () => {
    const prompt = extractionPrompt("CIS 3760\nQuiz 1 due Oct 3", LOCAL_DATE);
    expect(prompt).toContain("Today is 2026-09-01.");
    expect(prompt).toContain("<outline>\nCIS 3760\nQuiz 1 due Oct 3\n</outline>");
  });
});
