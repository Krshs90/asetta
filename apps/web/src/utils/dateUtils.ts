const MS_PER_DAY = 1000 * 60 * 60 * 24;

/** The time the Add form and the upload give an assessment whose outline names none. */
export const END_OF_DAY = "23:59";

/**
 * Converts a date string (YYYY-MM-DD) and time string (HH:MM) to a Date in the
 * viewer's own timezone. Never `new Date("YYYY-MM-DD")`: date-only strings parse
 * as UTC midnight, which lands on the wrong local day for most of the world.
 */
export const parseLocalDateTime = (dateStr: string, timeStr: string = "23:59"): Date => {
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hours, minutes] = timeStr.split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes);
};

/**
 * Formats a date string (YYYY-MM-DD) according to the user's locale
 */
export const formatLocalDate = (dateStr: string | null): string => {
  if (!dateStr) return "-";
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

/**
 * Formats a date string (YYYY-MM-DD) and time string (HH:MM) according to the user's locale
 */
export const formatLocalDateTime = (dateStr: string, timeStr: string = "23:59"): string => {
  const date = parseLocalDateTime(dateStr, timeStr);
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "numeric",
  });
};

/**
 * A due date as it reads in a list: no year when it is this year's, which nearly all are, and no
 * time when `timeStr` is null.
 */
export const formatDue = (dateStr: string, timeStr: string | null, now: Date): string => {
  const date = parseLocalDateTime(dateStr, timeStr ?? undefined);
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
    ...(timeStr === null ? {} : { hour: "numeric", minute: "numeric" }),
  });
};

/** A date as YYYY-MM-DD in the viewer's timezone (not UTC, unlike toISOString). */
export const dateString = (date: Date): string => {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

export const getTodayDateString = (): string => dateString(new Date());

const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

/**
 * Whether two moments fall on the same local calendar day: a calendar day cell (its midnight)
 * and the clock, say. Comparing the instants matches only at midnight.
 */
export const isSameLocalDay = (a: Date, b: Date): boolean =>
  startOfDay(a).getTime() === startOfDay(b).getTime();

/**
 * Calendar days from `now` to `dueDate` on the local clock: due tomorrow is 1
 * whatever the hour. Negative once the due moment has passed, including earlier
 * the same day.
 */
export const calendarDaysUntil = (dueDate: Date, now: Date = new Date()): number => {
  // Round, not floor: days either side of a DST change are 23 or 25 hours long
  const days = Math.round((startOfDay(dueDate).getTime() - startOfDay(now).getTime()) / MS_PER_DAY);
  return dueDate.getTime() < now.getTime() ? Math.min(days, -1) : days;
};

/** Calendar days from `now` to a stored due date, in the viewer's timezone. */
export const getDaysUntil = (
  dateStr: string,
  timeStr: string = "23:59",
  now: Date = new Date(),
): number => calendarDaysUntil(parseLocalDateTime(dateStr, timeStr), now);

/** A stored Firestore Timestamp (or Date) as a Date; null for anything else. */
export function storedDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === "object" && value !== null && "toDate" in value) {
    const date: unknown = typeof value.toDate === "function" ? value.toDate() : null;
    if (date instanceof Date) return date;
  }
  return null;
}
