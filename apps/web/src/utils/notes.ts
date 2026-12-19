import type { Assessment } from "../types/assessment";
import { formatLocalDateTime } from "./dateUtils";

/** The longest note, HTML included, that firestore.rules accepts. */
export const MAX_NOTES_LENGTH = 100_000;

const BULLET = "• ";

const ENTITIES: Record<string, string> = {
  "&nbsp;": " ",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&amp;": "&",
};

/** The editor's HTML as plain text: one line per paragraph or list item, no empty lines. */
export function notesText(html: string): string {
  return html
    .replace(/<li\b[^>]*>/gi, `\n${BULLET}`)
    .replace(/<br\b[^>]*>|<\/(?:p|h[1-6]|li|blockquote|pre)>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:nbsp|lt|gt|quot|#39|amp);/g, (entity) => ENTITIES[entity])
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && line !== BULLET.trim())
    .join("\n");
}

/** What a note saves as: null when it holds no text, which removes it. */
export function notesToSave(html: string): string | null {
  return notesText(html) === "" ? null : html;
}

/** The assessment as plain text, for the clipboard. */
export function assessmentDetails(assessment: Assessment): string {
  const { assignmentName, courseName, dueDate, dueTime, weight, status } = assessment;
  const notes = notesText(assessment.notes ?? "");
  return [
    `Assessment: ${assignmentName}`,
    `Course: ${courseName}`,
    `Due: ${formatLocalDateTime(dueDate, dueTime)}`,
    ...(weight > 0 ? [`Weight: ${weight}%`] : []),
    `Status: ${status}`,
    ...(notes ? [`\nNotes:\n${notes}`] : []),
  ].join("\n");
}
