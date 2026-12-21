import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeAssessment } from "@/test/assessments";
import type { Assessment, AssessmentStatus } from "@/types/assessment";
import {
  arrangeAssessments,
  assessmentFromDoc,
  computeStats,
  courseNames,
  matchesAssessmentFilter,
  matchesSearch,
  isFinishedEarlier,
  processCourseStats,
} from "./semesterAssessments";

describe("assessmentFromDoc", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 11, 23, 30));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const stored = {
    courseName: "CIS 3760",
    assignmentName: "Midterm",
    dueDate: "2026-10-14",
    dueTime: "10:00",
    weight: 30,
    status: "Submitted",
    notes: "<p>Room 101</p>",
  };

  it("maps every field of a full doc", () => {
    expect(assessmentFromDoc("cis-mid", stored)).toEqual({
      id: "cis-mid",
      courseName: "CIS 3760",
      assignmentName: "Midterm",
      dueDate: "2026-10-14",
      dueTime: "10:00",
      weight: 30,
      status: "Submitted",
      notes: "<p>Room 101</p>",
      needsReview: false,
    });
  });

  it("fills in every missing field", () => {
    expect(assessmentFromDoc("x", {})).toEqual({
      id: "x",
      courseName: "Unknown Course",
      assignmentName: "Unknown Assessment",
      dueDate: "2026-10-11",
      dueTime: "23:59",
      weight: 0,
      status: "Not started",
      notes: "",
      needsReview: false,
    });
  });

  it("reads cleared notes as empty", () => {
    expect(assessmentFromDoc("x", { ...stored, notes: null }).notes).toBe("");
  });

  it("flags for review only on a true needsReview", () => {
    expect(assessmentFromDoc("x", { ...stored, needsReview: true }).needsReview).toBe(true);
    expect(assessmentFromDoc("x", { ...stored, needsReview: "true" }).needsReview).toBe(false);
  });

  it("keeps the mark", () => {
    expect(assessmentFromDoc("x", { ...stored, mark: 85 }).mark).toBe(85);
  });

  it("keeps a cleared mark as null", () => {
    expect(assessmentFromDoc("x", { ...stored, mark: null })).toHaveProperty("mark", null);
  });

  it("leaves out a mark the doc doesn't have", () => {
    expect(assessmentFromDoc("x", stored)).not.toHaveProperty("mark");
  });

  it("keeps createdAt and updatedAt", () => {
    const createdAt = new Date(2026, 8, 1);
    const updatedAt = new Date(2026, 9, 10);
    const assessment = assessmentFromDoc("x", { ...stored, createdAt, updatedAt });
    expect(assessment.createdAt).toBe(createdAt);
    expect(assessment.updatedAt).toBe(updatedAt);
  });
});

describe("courseNames", () => {
  it("lists each course once, sorted", () => {
    const assessments = [
      makeAssessment({ courseName: "MATH 1200" }),
      makeAssessment({ courseName: "CIS 3760" }),
      makeAssessment({ courseName: "MATH 1200" }),
    ];
    expect(courseNames(assessments)).toEqual(["CIS 3760", "MATH 1200"]);
  });

  it("is empty for no assessments", () => {
    expect(courseNames([])).toEqual([]);
  });
});

describe("processCourseStats", () => {
  const now = new Date(2026, 9, 11, 12, 0);

  it("groups by course, sorted by name", () => {
    const stats = processCourseStats(
      [
        makeAssessment({ id: "1", courseName: "MATH 1200" }),
        makeAssessment({ id: "2", courseName: "CIS 3760" }),
      ],
      now,
    );
    expect(stats.map((s) => s.courseName)).toEqual(["CIS 3760", "MATH 1200"]);
  });

  it("counts Submitted and Missed as completed, with a rounded progress", () => {
    const [stats] = processCourseStats(
      [
        makeAssessment({ id: "1", status: "Submitted" }),
        makeAssessment({ id: "2", status: "Missed" }),
        makeAssessment({ id: "3", status: "In progress" }),
      ],
      now,
    );
    expect(stats).toMatchObject({
      totalAssessments: 3,
      completedAssessments: 2,
      pendingAssessments: 1,
      progress: 67,
    });
  });

  it("takes the earliest open, unflagged, future assessment as the next deadline", () => {
    const [stats] = processCourseStats(
      [
        makeAssessment({ id: "late", assignmentName: "Final", dueDate: "2026-12-04" }),
        makeAssessment({ id: "past", assignmentName: "Quiz 0", dueDate: "2026-10-10" }),
        makeAssessment({
          id: "done",
          assignmentName: "A1",
          dueDate: "2026-10-12",
          status: "Submitted",
        }),
        makeAssessment({
          id: "flag",
          assignmentName: "Lab",
          dueDate: "2026-10-11",
          needsReview: true,
        }),
        makeAssessment({ id: "next", assignmentName: "Midterm", dueDate: "2026-10-14" }),
      ],
      now,
    );
    expect(stats.nextAssignment).toBe("Midterm");
    expect(stats.nextDueDate).toBe("2026-10-14");
  });

  it("counts an assessment due later today as upcoming", () => {
    const [stats] = processCourseStats(
      [makeAssessment({ assignmentName: "Lab", dueDate: "2026-10-11", dueTime: "17:00" })],
      now,
    );
    expect(stats.nextAssignment).toBe("Lab");
  });

  it("has no next deadline when nothing is open", () => {
    const [stats] = processCourseStats(
      [makeAssessment({ status: "Submitted" }), makeAssessment({ dueDate: "2026-10-01" })],
      now,
    );
    expect(stats.nextDueDate).toBeNull();
    expect(stats.nextAssignment).toBeNull();
  });

  it("counts what is overdue and averages what is marked", () => {
    const [stats] = processCourseStats(
      [
        makeAssessment({ id: "late", dueDate: "2026-10-01" }),
        makeAssessment({ id: "a", status: "Submitted", mark: 90, weight: 10 }),
        makeAssessment({ id: "b", status: "Submitted", mark: 60, weight: 20 }),
      ],
      now,
    );
    expect(stats).toMatchObject({ overdueAssessments: 1, currentGrade: 70 });
  });

  it("has no grade before anything is marked", () => {
    expect(processCourseStats([makeAssessment()], now)[0].currentGrade).toBeNull();
  });

  it("is empty for no assessments", () => {
    expect(processCourseStats([], now)).toEqual([]);
  });
});

describe("computeStats", () => {
  const now = new Date(2026, 9, 11, 12, 0);

  it("counts each status and the completion rate", () => {
    const stats = computeStats(
      [
        makeAssessment({ id: "1", status: "Not started" }),
        makeAssessment({ id: "2", status: "Not started" }),
        makeAssessment({ id: "3", status: "In progress" }),
        makeAssessment({ id: "4", status: "Submitted" }),
      ],
      now,
    );
    expect(stats).toMatchObject({ total: 4, notStarted: 2, inProgress: 1, completionRate: 25 });
  });

  it("counts Missed toward the completion rate", () => {
    const stats = computeStats(
      [makeAssessment({ status: "Missed" }), makeAssessment({ status: "Not started" })],
      now,
    );
    expect(stats.completionRate).toBe(50);
  });

  it("counts only Submitted assessments as submitted", () => {
    const stats = computeStats(
      [makeAssessment({ status: "Submitted" }), makeAssessment({ status: "Missed" })],
      now,
    );
    expect(stats.submitted).toBe(1);
  });

  it("is all zeros for no assessments", () => {
    expect(computeStats([], now)).toEqual({
      total: 0,
      notStarted: 0,
      inProgress: 0,
      submitted: 0,
      upcomingDeadlines: 0,
      overdue: 0,
      completionRate: 0,
    });
  });

  it("counts open, unflagged work past its due time as overdue", () => {
    const stats = computeStats(
      [
        makeAssessment({ id: "late", dueDate: "2026-10-11", dueTime: "09:00" }),
        makeAssessment({ id: "done", dueDate: "2026-10-01", status: "Submitted" }),
        makeAssessment({ id: "flagged", dueDate: "2026-10-01", needsReview: true }),
        makeAssessment({ id: "ahead", dueDate: "2026-10-12" }),
      ],
      now,
    );
    expect(stats).toMatchObject({ overdue: 1, upcomingDeadlines: 1 });
  });

  it("counts open, unflagged assessments due in the next 7 days as upcoming", () => {
    const stats = computeStats(
      [
        makeAssessment({ id: "in", dueDate: "2026-10-14", dueTime: "10:00" }),
        makeAssessment({ id: "edge", dueDate: "2026-10-18", dueTime: "12:00" }),
        makeAssessment({ id: "after", dueDate: "2026-10-18", dueTime: "12:01" }),
        makeAssessment({ id: "past", dueDate: "2026-10-11", dueTime: "11:59" }),
        makeAssessment({ id: "done", dueDate: "2026-10-13", status: "Submitted" }),
        makeAssessment({ id: "flag", dueDate: "2026-10-13", needsReview: true }),
      ],
      now,
    );
    expect(stats.upcomingDeadlines).toBe(2);
  });

  it("measures the week in local days across the March DST switch", () => {
    const stats = computeStats(
      [
        makeAssessment({ id: "edge", dueDate: "2026-03-09", dueTime: "10:00" }),
        makeAssessment({ id: "after", dueDate: "2026-03-09", dueTime: "10:01" }),
      ],
      new Date(2026, 2, 2, 10, 0),
    );
    expect(stats.upcomingDeadlines).toBe(1);
  });

  it("measures the week in local days across the November DST switch", () => {
    const stats = computeStats(
      [
        makeAssessment({ id: "edge", dueDate: "2026-11-04", dueTime: "10:00" }),
        makeAssessment({ id: "after", dueDate: "2026-11-04", dueTime: "10:01" }),
      ],
      new Date(2026, 9, 28, 10, 0),
    );
    expect(stats.upcomingDeadlines).toBe(1);
  });
});

describe("matchesAssessmentFilter", () => {
  const now = new Date(2026, 9, 11, 12, 0);
  const statuses: AssessmentStatus[] = ["Not started", "In progress", "Submitted", "Missed"];
  const matches = (over: Partial<Assessment>, filter: string) =>
    matchesAssessmentFilter(makeAssessment(over), filter, now);

  it.each(statuses)("shows %s under all tasks, and for a filter it doesn't know", (status) => {
    expect(matches({ status }, "all")).toBe(true);
    expect(matches({ status }, "something-old")).toBe(true);
  });

  it.each(["Not started", "In progress"] as const)("lists %s under To do only", (status) => {
    expect(matches({ status }, "not_submitted")).toBe(true);
    expect(matches({ status }, "submitted")).toBe(false);
  });

  it.each(["Submitted", "Missed"] as const)("lists %s under Done only", (status) => {
    expect(matches({ status }, "submitted")).toBe(true);
    expect(matches({ status }, "not_submitted")).toBe(false);
  });

  it.each([
    ["two days ago", { dueDate: "2026-10-09" }, true, false],
    ["earlier today", { dueDate: "2026-10-11", dueTime: "09:00" }, true, false],
    ["later today", { dueDate: "2026-10-11", dueTime: "23:59" }, false, true],
    ["in exactly a week", { dueDate: "2026-10-18", dueTime: "12:00" }, false, true],
    ["in over a week", { dueDate: "2026-10-18", dueTime: "12:01" }, false, false],
  ])("sorts work due %s into Overdue or Due this week", (_, due, overdue, week) => {
    expect(matches({ ...due, status: "Not started" }, "overdue")).toBe(overdue);
    expect(matches({ ...due, status: "Not started" }, "due_week")).toBe(week);
  });

  it("keeps finished work and placeholder dates out of Overdue and Due this week", () => {
    expect(matches({ dueDate: "2026-10-09", status: "Submitted" }, "overdue")).toBe(false);
    expect(matches({ dueDate: "2026-10-12", status: "Missed" }, "due_week")).toBe(false);
    expect(matches({ dueDate: "2026-10-09", needsReview: true }, "overdue")).toBe(false);
    expect(matches({ dueDate: "2026-10-12", needsReview: true }, "due_week")).toBe(false);
  });
});

describe("isFinishedEarlier", () => {
  const now = new Date(2026, 9, 11, 12, 0);

  it.each([
    ["submitted before today", { status: "Submitted", dueDate: "2026-10-10" }, true],
    ["missed before today", { status: "Missed", dueDate: "2026-10-01" }, true],
    [
      "submitted, due today",
      { status: "Submitted", dueDate: "2026-10-11", dueTime: "09:00" },
      false,
    ],
    ["open and overdue", { status: "Not started", dueDate: "2026-10-01" }, false],
    ["submitted early, due later", { status: "Submitted", dueDate: "2026-10-20" }, false],
  ] as const)("is %s: %j", (_, over, folded) => {
    expect(isFinishedEarlier(makeAssessment(over), now)).toBe(folded);
  });
});

describe("matchesSearch", () => {
  const midterm = makeAssessment({ assignmentName: "Midterm exam", courseName: "CIS 3760" });

  it.each(["", "  ", "midterm", "MIDTERM", "cis", "3760 mid", " exam  cis "])(
    "finds it by %j",
    (search) => {
      expect(matchesSearch(midterm, search)).toBe(true);
    },
  );

  it.each(["final", "midterm psyc", "3761"])("doesn't find it by %j", (search) => {
    expect(matchesSearch(midterm, search)).toBe(false);
  });
});

describe("arrangeAssessments", () => {
  const list = [
    makeAssessment({ id: "later", dueDate: "2026-12-01", courseName: "PSYC 1000", weight: 10 }),
    makeAssessment({
      id: "old",
      dueDate: "2026-09-20",
      courseName: "CIS 3760",
      weight: 5,
      status: "Submitted",
    }),
    makeAssessment({ id: "sooner", dueDate: "2026-11-01", courseName: "CIS 3760", weight: 40 }),
    makeAssessment({
      id: "missed",
      dueDate: "2026-10-02",
      courseName: "PSYC 1000",
      weight: 10,
      status: "Missed",
    }),
  ];
  const arranged = (sort: string, from = list) =>
    arrangeAssessments(from, sort).map(({ title, assessments }) => [
      title,
      assessments.map((a) => a.id),
    ]);

  it.each([
    ["due", ["old", "missed", "sooner", "later"]],
    ["weight", ["sooner", "missed", "later", "old"]],
  ])("keeps one list for %s", (sort, ids) => {
    expect(arranged(sort)).toEqual([[null, ids]]);
  });

  it("reads a sort it doesn't know as chronological", () => {
    expect(arranged("something-old")).toEqual(arranged("due"));
  });

  it("gives each course its own group, by name, earliest due first", () => {
    expect(arranged("course")).toEqual([
      ["CIS 3760", ["old", "sooner"]],
      ["PSYC 1000", ["missed", "later"]],
    ]);
  });

  it.each(["due", "course"])("makes no group out of nothing for %s", (sort) => {
    expect(arranged(sort, [])).toEqual([]);
  });

  it("orders one day by the time due", () => {
    const day = [
      makeAssessment({ id: "night", dueTime: "23:59" }),
      makeAssessment({ id: "morning", dueTime: "09:00" }),
    ];
    expect(arranged("due", day)).toEqual([[null, ["morning", "night"]]]);
  });

  it("leaves the list it was given as it was", () => {
    const before = list.map((a) => a.id);
    arranged("weight");
    expect(list.map((a) => a.id)).toEqual(before);
  });
});
