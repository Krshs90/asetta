import fs from "fs";
import { mapWithConcurrency } from "../../utils/async";
import { FILES_AT_ONCE } from "./constants";
import { assessmentsFromText } from "./extract";
import { GeminiLimitError } from "./gemini";
import type { ExtractedAssessment } from "./normalize";
import { pdfText } from "./pdfText";

export interface ProcessedFiles {
  processedFiles: number;
  failedFiles: number;
  /** Files extraction ran on (Gemini, or the regex fallback): the ones the day's count keeps. */
  countedFiles: number;
  /** Files Gemini refused for its own daily quota. */
  quotaFiles: number;
  /** Files Gemini refused for its rate limit. */
  rateLimitedFiles: number;
  /** In upload order, whichever file finished first: the success modal lists courses in it. */
  saved: ExtractedAssessment[];
}

type FileOutcome =
  | { status: "saved"; assessments: ExtractedAssessment[] }
  | { status: "unreadable" | "unsaved" | "failed" | GeminiLimitError["limit"] };

interface Options<F> {
  uid: string;
  localDate: string;
  save: (file: F, assessments: ExtractedAssessment[]) => Promise<void>;
}

/** Never rejects: `mapWithConcurrency` starts no more files after a rejection. */
async function processFile<F extends { filepath: string }>(
  file: F,
  { uid, localDate, save }: Options<F>,
): Promise<FileOutcome> {
  let text: string;
  try {
    text = await pdfText(fs.readFileSync(file.filepath));
  } catch (error) {
    console.error("Upload: could not parse a PDF", { uid, error });
    return { status: "unreadable" };
  }

  let assessments: ExtractedAssessment[];
  try {
    assessments = await assessmentsFromText(text, localDate);
  } catch (error) {
    if (error instanceof GeminiLimitError) return { status: error.limit };
    console.error("Upload: could not process a file", { uid, error });
    return { status: "failed" };
  }

  try {
    await save(file, assessments);
  } catch (error) {
    console.error("Upload: could not process a file", { uid, error });
    return { status: "unsaved" };
  }
  return { status: "saved", assessments };
}

/**
 * Reads each PDF, extracts its assessments and saves them, a few files at a time. One file's
 * failure never stops the others.
 */
export async function processFiles<F extends { filepath: string }>(
  files: readonly F[],
  options: Options<F>,
): Promise<ProcessedFiles> {
  const outcomes = await mapWithConcurrency(files, FILES_AT_ONCE, (file) =>
    processFile(file, options),
  );
  const count = (...statuses: FileOutcome["status"][]) =>
    outcomes.filter(({ status }) => statuses.includes(status)).length;
  const processedFiles = count("saved");
  return {
    processedFiles,
    failedFiles: files.length - processedFiles,
    countedFiles: count("saved", "unsaved"),
    quotaFiles: count("DAILY_QUOTA_EXCEEDED"),
    rateLimitedFiles: count("RATE_LIMITED"),
    saved: outcomes.flatMap((outcome) => (outcome.status === "saved" ? outcome.assessments : [])),
  };
}
