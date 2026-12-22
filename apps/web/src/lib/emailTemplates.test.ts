import { describe, expect, it } from "vitest";
import { confirmAddressEmail, reminderEmail, type ReminderDetails } from "./emailTemplates";

const details = (overrides: Partial<ReminderDetails> = {}): ReminderDetails => ({
  assessmentTitle: "Lab report 2",
  courseName: "CHEM 1010",
  dueDate: "2026-10-15",
  dueTime: "23:59",
  daysUntilDue: 1,
  ...overrides,
});

describe("reminderEmail", () => {
  // The cron passes the stored date and time, already in the student's zone, and the day count it
  // computed there; the email shows them as they are, whatever zone the server runs in.
  it("shows the stored due date and time as written", () => {
    const { html, text } = reminderEmail([details()], "https://asetta.me");
    expect(text).toContain("Thursday, October 15 at 11:59 PM");
    expect(html).toContain("Thursday, October 15 at 11:59");
  });

  it("formats a morning time and a date right after midnight", () => {
    expect(reminderEmail([details({ dueTime: "09:05" })]).text).toContain("at 9:05 AM");
    expect(reminderEmail([details({ dueDate: "2026-11-01", dueTime: "00:30" })]).text).toContain(
      "Sunday, November 1 at 12:30 AM",
    );
  });

  it.each([
    [0, "today"],
    [1, "tomorrow"],
    [3, "in 3 days"],
  ])("says %i days as %j in the subject and the heading", (daysUntilDue, words) => {
    const { subject, text } = reminderEmail([details({ daysUntilDue })]);
    expect(subject).toContain(`due ${words}`);
    expect(text).toContain(`Due ${words}`);
  });

  it("escapes the stored names in the HTML", () => {
    const { html } = reminderEmail([details({ assessmentTitle: "<b>Quiz</b>" }), details()]);
    expect(html).toContain("&lt;b&gt;Quiz&lt;/b&gt;");
    expect(html).not.toContain("<b>Quiz</b>");
  });

  it("names the one assessment in the subject", () => {
    expect(reminderEmail([details()]).subject).toBe("Lab report 2 for CHEM 1010 is due tomorrow");
  });

  describe("several assessments", () => {
    const titled = (...titles: string[]) =>
      titles.map((assessmentTitle) => details({ assessmentTitle, daysUntilDue: 3 }));

    it("counts them in the subject and lists each with its course and due time, in order", () => {
      const { subject, text, html } = reminderEmail([
        details({ assessmentTitle: "Quiz 4", courseName: "MATH 1200", dueTime: "09:00" }),
        details({ assessmentTitle: "Lab report 2" }),
      ]);
      expect(subject).toBe("2 assessments are due tomorrow");
      expect(text).toContain(
        [
          "Due tomorrow",
          "Quiz 4\nMATH 1200\nThursday, October 15 at 9:00 AM",
          "Lab report 2\nCHEM 1010\nThursday, October 15 at 11:59 PM",
        ].join("\n\n"),
      );
      expect(html.indexOf("Quiz 4</p>")).toBeGreaterThan(-1);
      expect(html.indexOf("Lab report 2</p>")).toBeGreaterThan(html.indexOf("Quiz 4</p>"));
    });

    // Different days happen only when a late reminder catches up
    it.each([
      [[0, 1], "today and tomorrow"],
      [[1, 3], "in the next 3 days"],
      [[2, 2], "in 2 days"],
    ])("says %j days as %j", (days, words) => {
      const { subject, text } = reminderEmail(
        days.map((daysUntilDue) => details({ daysUntilDue })),
      );
      expect(subject).toBe(`2 assessments are due ${words}`);
      expect(text).toContain(`Due ${words}`);
    });

    it.each([
      [["Quiz 4", "Essay"], "Quiz 4 and Essay."],
      [["Quiz 4", "Essay", "Lab 2"], "Quiz 4, Essay and Lab 2."],
      [["Quiz 4", "Essay", "Lab 2", "Lab 3", "Lab 4"], "Quiz 4, Essay, Lab 2 and 2 more."],
    ])("names the first few in the inbox preview: %j", (titles, preview) => {
      expect(reminderEmail(titled(...titles)).html).toContain(`>${preview}`);
    });
  });
});

describe("confirmAddressEmail", () => {
  const link = "https://asetta.me/confirm-email?uid=abc123&token=tok_EN-1";

  it("links to the confirm page, escaped in the HTML and as is in the text", () => {
    const { html, text } = confirmAddressEmail(link);
    expect(html).toContain('href="https://asetta.me/confirm-email?uid=abc123&amp;token=tok_EN-1"');
    expect(text).toContain(link);
  });

  it("has a fixed subject and says what to do if it wasn't you", () => {
    const { subject, text } = confirmAddressEmail(link);
    expect(subject).toContain("Confirm");
    expect(subject).toContain("reminders");
    expect(text).toContain("24 hours");
    expect(text).toContain("ignore");
  });
});
