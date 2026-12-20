const MIN_DAYS = 1;
const MAX_DAYS = 30;

/** How many days before the due date the reminder menu offers; any other number is custom. */
export const PRESET_TIMINGS = [1, 2, 3, 7];

export const isPresetTiming = (days: number): boolean => PRESET_TIMINGS.includes(days);

export const timingLabel = (days: number): string =>
  days === 7 ? "1 week before" : `${days} day${days === 1 ? "" : "s"} before`;

/** The days typed in the custom field, from 1 to 30, or null for text that isn't a whole number. */
export function parseCustomDays(raw: string): number | null {
  const text = raw.trim();
  if (!/^\d+$/.test(text)) return null;
  return Math.min(MAX_DAYS, Math.max(MIN_DAYS, Number(text)));
}
