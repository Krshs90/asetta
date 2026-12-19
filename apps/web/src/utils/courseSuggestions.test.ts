import { describe, expect, it } from "vitest";
import { makeAssessment } from "@/test/assessments";
import { courseSuggestions, coursesForEdit, matchingCourse } from "./courseSuggestions";

const COURSES = ["CIS 3760", "CIS*1300", "MATH/STAT 2050", "PSYC 1000"];

describe("courseSuggestions", () => {
  it("lists every course while the field is empty", () => {
    expect(courseSuggestions(COURSES, "")).toEqual({ courses: COURSES, newCourse: null });
    expect(courseSuggestions(COURSES, "   ")).toEqual({ courses: COURSES, newCourse: null });
  });

  it("filters by any part of the name, ignoring case, spaces and punctuation", () => {
    expect(courseSuggestions(COURSES, "cis").courses).toEqual(["CIS 3760", "CIS*1300"]);
    expect(courseSuggestions(COURSES, "cis3").courses).toEqual(["CIS 3760"]);
    expect(courseSuggestions(COURSES, "cis 1300").courses).toEqual(["CIS*1300"]);
    expect(courseSuggestions(COURSES, "stat2050").courses).toEqual(["MATH/STAT 2050"]);
  });

  it("offers a name no course has as a new one, trimmed", () => {
    expect(courseSuggestions(COURSES, "  BIOL 1070 ")).toEqual({
      courses: [],
      newCourse: "BIOL 1070",
    });
    expect(courseSuggestions(COURSES, "cis").newCourse).toBe("cis");
  });

  it("offers no new course for a name that only differs in case, spaces or punctuation", () => {
    expect(courseSuggestions(COURSES, "cis3760")).toEqual({
      courses: ["CIS 3760"],
      newCourse: null,
    });
  });

  it("matches names written in other scripts, and tells them apart", () => {
    const courses = ["日本語 1", "Français 1001"];
    expect(courseSuggestions(courses, "日本").courses).toEqual(["日本語 1"]);
    expect(courseSuggestions(courses, "français1001")).toEqual({
      courses: ["Français 1001"],
      newCourse: null,
    });
  });

  it("offers a name with no letters or digits as a new course, matching nothing", () => {
    expect(courseSuggestions(COURSES, "***")).toEqual({ courses: [], newCourse: "***" });
  });

  it("keeps courses apart when the sign in the name is what differs", () => {
    expect(courseSuggestions(["C", "C++", "C#"], "C#").newCourse).toBeNull();
    expect(matchingCourse(["C", "C++"], "C#")).toBeNull();
  });
});

describe("matchingCourse", () => {
  it("finds the course a typed name means, so a typo in spacing adds no second course", () => {
    expect(matchingCourse(COURSES, "CIS3760")).toBe("CIS 3760");
    expect(matchingCourse(COURSES, " psyc 1000 ")).toBe("PSYC 1000");
  });

  it("prefers the exact name when two courses differ only in spacing", () => {
    expect(matchingCourse(["CIS 3760", "CIS3760"], "CIS3760")).toBe("CIS3760");
  });

  it("finds none for a new name, part of a name or an empty field", () => {
    expect(matchingCourse(COURSES, "CIS 4010")).toBeNull();
    expect(matchingCourse(COURSES, "CIS")).toBeNull();
    expect(matchingCourse(COURSES, " ")).toBeNull();
  });
});

describe("coursesForEdit", () => {
  it("leaves out the edited assessment's own course when nothing else is in it", () => {
    const only = makeAssessment({ id: "a1", courseName: "cis 3760" });
    const other = makeAssessment({ id: "a2", courseName: "PSYC 1000" });
    const courses = coursesForEdit(["PSYC 1000", "cis 3760"], [only, other], only);
    expect(courses).toEqual(["PSYC 1000"]);
    expect(matchingCourse(courses, "CIS 3760")).toBeNull();
  });

  it("keeps a course other assessments are in", () => {
    const edited = makeAssessment({ id: "a1" });
    const sibling = makeAssessment({ id: "a2" });
    expect(coursesForEdit(COURSES, [edited, sibling], edited)).toEqual(COURSES);
  });
});
