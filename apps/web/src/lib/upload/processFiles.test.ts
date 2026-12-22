import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { minimalPdf } from "@/test/pdf";
import { courseBreakdown } from "./extract";
import { GeminiLimitError, extractAssessmentsWithAI } from "./gemini";
import { normalizeExtractedAssessment } from "./normalize";
import { processFiles } from "./processFiles";

vi.mock("./gemini", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./gemini")>()),
  extractAssessmentsWithAI: vi.fn(),
}));

const LOCAL_DATE = "2026-10-15";
const SECOND = 1000;

const assessments = (courseName: string, count: number) =>
  Array.from({ length: count }, (_, i) =>
    normalizeExtractedAssessment(
      { courseName, assignmentName: `Assignment ${i + 1}`, dueDate: "2026-10-20" },
      { fallbackCourseName: "", fallbackAssignmentName: "", localDate: LOCAL_DATE },
    ),
  );

describe("processFiles", () => {
  let dir = "";
  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "asetta-processfiles-"));
  });
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const write = (name: string, content: string | Buffer) => {
    const filepath = path.join(dir, name);
    fs.writeFileSync(filepath, content);
    return { filepath, name };
  };
  const outline = (name: string) =>
    write(`${name}.pdf`, minimalPdf([name, "CIS 4000 Assignment 9 due 2026-10-20 worth 10%"]));

  /** Gemini, answering for the outline each PDF's first line names, after that outline's wait. */
  const geminiAnswers = (
    answers: Record<string, { seconds: number; answer: () => ReturnType<typeof assessments> }>,
  ) => {
    const calls = { running: 0, peak: 0 };
    vi.mocked(extractAssessmentsWithAI).mockImplementation(async (text) => {
      const name = Object.keys(answers).find((key) => text.includes(key));
      if (!name) throw new Error(`No answer for: ${text}`);
      calls.peak = Math.max(calls.peak, ++calls.running);
      await new Promise((resolve) => setTimeout(resolve, answers[name].seconds * SECOND));
      calls.running--;
      return answers[name].answer();
    });
    return calls;
  };

  /** Runs the batch on the fake clock, and says how many seconds it took. */
  const timed = async <T>(run: () => Promise<T>) => {
    const start = Date.now();
    let seconds = -1;
    const result = run().finally(() => {
      seconds = (Date.now() - start) / SECOND;
    });
    while (seconds < 0) await vi.advanceTimersByTimeAsync(SECOND);
    return { result: await result, seconds };
  };

  it("finishes ten files in the time of four, with at most three at Gemini at once", async () => {
    const names = Array.from({ length: 10 }, (_, i) => `Outline-${String.fromCharCode(65 + i)}`);
    const calls = geminiAnswers(
      Object.fromEntries(
        names.map((name) => [name, { seconds: 10, answer: () => assessments(name, 1) }]),
      ),
    );
    const save = vi.fn(async () => {});

    const { result, seconds } = await timed(() =>
      processFiles(names.map(outline), { uid: "u1", localDate: LOCAL_DATE, save }),
    );

    expect(result).toMatchObject({ processedFiles: 10, failedFiles: 0, countedFiles: 10 });
    expect(save).toHaveBeenCalledTimes(10);
    expect(calls.peak).toBe(3);
    expect(seconds).toBe(40);
  });

  it("gives a mixed batch's totals in upload order, whichever file finishes first", async () => {
    geminiAnswers({
      "Slow-calculus": { seconds: 30, answer: () => assessments("MATH1010", 2) },
      Software: { seconds: 5, answer: () => assessments("CIS3760", 1) },
      "Rate-limited": {
        seconds: 1,
        answer: () => {
          throw new GeminiLimitError("RATE_LIMITED");
        },
      },
      "Over-quota": {
        seconds: 1,
        answer: () => {
          throw new GeminiLimitError("DAILY_QUOTA_EXCEEDED");
        },
      },
      Unsaved: { seconds: 2, answer: () => assessments("PHYS1080", 4) },
      "Gemini-down": {
        seconds: 1,
        answer: () => {
          throw new Error("network");
        },
      },
      "More-calculus": { seconds: 1, answer: () => assessments("MATH1010", 1) },
    });
    const files = [
      outline("Slow-calculus"),
      write("unreadable.pdf", "not a PDF"),
      outline("Software"),
      outline("Rate-limited"),
      outline("Over-quota"),
      outline("Unsaved"),
      outline("Gemini-down"),
      outline("More-calculus"),
    ];
    const saves = new Map<string, number>();

    const { result } = await timed(() =>
      processFiles(files, {
        uid: "u1",
        localDate: LOCAL_DATE,
        save: async (file, found) => {
          if (file.name === "Unsaved.pdf") throw new Error("Firestore is down");
          saves.set(file.name, found.length);
        },
      }),
    );

    const { saved, ...totals } = result;
    expect(totals).toEqual({
      processedFiles: 4,
      failedFiles: 4,
      // The unreadable file and the two Gemini refused go back to the student's day
      countedFiles: 5,
      quotaFiles: 1,
      rateLimitedFiles: 1,
    });
    expect(courseBreakdown(saved)).toEqual([
      { courseName: "MATH1010", assessmentCount: 3 },
      { courseName: "CIS3760", assessmentCount: 1 },
      { courseName: "CIS4000", assessmentCount: 1 },
    ]);
    expect(Object.fromEntries(saves)).toEqual({
      "Slow-calculus.pdf": 2,
      "Software.pdf": 1,
      "Gemini-down.pdf": 1,
      "More-calculus.pdf": 1,
    });
  });

  it("counts nothing for a batch Gemini refused whole", async () => {
    const refused = (limit: GeminiLimitError["limit"]) => ({
      seconds: 1,
      answer: () => {
        throw new GeminiLimitError(limit);
      },
    });
    geminiAnswers({
      "First-refused": refused("RATE_LIMITED"),
      "Second-refused": refused("RATE_LIMITED"),
      "Third-refused": refused("DAILY_QUOTA_EXCEEDED"),
    });
    const save = vi.fn(async () => {});

    const { result } = await timed(() =>
      processFiles(["First-refused", "Second-refused", "Third-refused"].map(outline), {
        uid: "u1",
        localDate: LOCAL_DATE,
        save,
      }),
    );

    expect(result).toEqual({
      processedFiles: 0,
      failedFiles: 3,
      countedFiles: 0,
      quotaFiles: 1,
      rateLimitedFiles: 2,
      saved: [],
    });
    expect(save).not.toHaveBeenCalled();
  });
});
