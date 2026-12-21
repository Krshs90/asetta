import { describe, expect, it } from "vitest";
import { restorableAssessment } from "./restoreAssessment";

describe("restorableAssessment", () => {
  const uploaded = {
    courseName: "CIS 3760",
    assignmentName: "Midterm exam",
    dueDate: "2026-12-24",
    dueTime: "23:59",
    weight: 25,
    status: "In progress",
    notes: "Chapters 1 to 4",
    mark: null,
    createdAt: new Date(2026, 9, 1),
    sourceFile: "outline.pdf",
  };

  it("keeps every field the student sees, as it was", () => {
    const seen: Partial<typeof uploaded> = { ...uploaded };
    delete seen.sourceFile;
    expect(restorableAssessment(uploaded)).toEqual(seen);
  });

  it("leaves out what only the server writes, and a stray ID", () => {
    const restored = restorableAssessment({ ...uploaded, id: "abc" });
    expect(restored).not.toHaveProperty("sourceFile");
    expect(restored).not.toHaveProperty("id");
  });

  it("keeps the review flag when it is set, and only then", () => {
    expect(restorableAssessment({ ...uploaded, needsReview: true })).toMatchObject({
      needsReview: true,
    });
    expect(restorableAssessment({ ...uploaded, needsReview: false })).not.toHaveProperty(
      "needsReview",
    );
  });
});
