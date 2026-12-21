import { describe, expect, it } from "vitest";
import { tabFromUrl } from "./TabContext";

describe("tabFromUrl", () => {
  it.each([
    ["/dashboard", {}, "overview"],
    ["/dashboard/[semester]", { semester: "fall" }, "overview"],
    ["/dashboard/[semester]/calendar", { semester: "fall" }, "calendar"],
    ["/dashboard/[semester]/assessments", { tab: "add" }, "add"],
    ["/dashboard/assessments", {}, "assessments"],
    ["/dashboard/[semester]", { tab: "nonsense" }, "overview"],
  ])("opens %s %j on %s", (pathname, query, tab) => {
    expect(tabFromUrl(query, pathname)).toBe(tab);
  });

  it.each([
    ["/dashboard/[semester]/grades", {}],
    ["/dashboard/[semester]", { tab: "grades", course: "CIS%203760" }],
    ["/dashboard/[semester]", { tab: "assessments", course: "CIS%203760" }],
  ])("opens an old course link, %s %j, in Courses", (pathname, query) => {
    expect(tabFromUrl(query, pathname)).toBe("courses");
  });
});
