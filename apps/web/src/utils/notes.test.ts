import { describe, expect, it } from "vitest";
import { makeAssessment } from "@/test/assessments";
import { assessmentDetails, MAX_NOTES_LENGTH, notesText, notesToSave } from "./notes";

describe("notesText", () => {
  it("puts each paragraph, heading and line break on its own line", () => {
    expect(notesText("<h2>Plan</h2><p>Read chapter 4</p><p>Skip 6.3<br>Ask about 7</p>")).toBe(
      "Plan\nRead chapter 4\nSkip 6.3\nAsk about 7",
    );
  });

  it("marks list items, nested ones too", () => {
    expect(
      notesText(
        "<ul><li><p>Bring ID</p></li><li><p>Pens</p><ol><li><p>Blue</p></li></ol></li></ul>",
      ),
    ).toBe("• Bring ID\n• Pens\n• Blue");
  });

  it("keeps the words of formatted text and links, without the markup", () => {
    expect(
      notesText('<p>See <a href="https://example.com">the <strong>practice</strong> exam</a></p>'),
    ).toBe("See the practice exam");
  });

  it("reads escaped characters as the student typed them", () => {
    expect(notesText("<p>a &lt; b &amp;&amp; c&nbsp;&gt; d</p>")).toBe("a < b && c > d");
    expect(notesText("<p>&amp;lt;</p>")).toBe("&lt;");
  });

  it("drops empty lines and empty list items", () => {
    expect(notesText("<p></p><p>One</p><p> </p><ul><li><p></p></li></ul><p>Two</p>")).toBe(
      "One\nTwo",
    );
  });

  it("returns an empty string for no notes", () => {
    expect(notesText("")).toBe("");
    expect(notesText("<p></p>")).toBe("");
  });
});

describe("notesToSave", () => {
  it("keeps the editor's HTML as it is", () => {
    expect(notesToSave("<p>Bring a <strong>calculator</strong></p>")).toBe(
      "<p>Bring a <strong>calculator</strong></p>",
    );
  });

  it("saves nothing for a note with no text, so the row goes back to having none", () => {
    expect(notesToSave("")).toBeNull();
    expect(notesToSave("<p></p>")).toBeNull();
    expect(notesToSave("<p>&nbsp; </p><ul><li><p></p></li></ul>")).toBeNull();
  });
});

describe("MAX_NOTES_LENGTH", () => {
  it("is the cap in firestore.rules", () => {
    expect(MAX_NOTES_LENGTH).toBe(100_000);
  });
});

describe("assessmentDetails", () => {
  it("lists the assessment's fields, then the note as plain text", () => {
    const text = assessmentDetails(
      makeAssessment({ assignmentName: "Midterm", notes: "<p>Open book</p>", weight: 25 }),
    );
    expect(text).toContain("Midterm");
    expect(text).toContain("CIS 3760");
    expect(text).toContain("25%");
    expect(text).toContain("Not started");
    expect(text).toMatch(/Open book$/);
    expect(text).not.toContain("<p>");
  });

  it("leaves out an empty note and an unset weight", () => {
    const text = assessmentDetails(makeAssessment({ notes: "", weight: 0 }));
    expect(text).not.toMatch(/notes/i);
    expect(text).not.toContain("0%");
  });
});
