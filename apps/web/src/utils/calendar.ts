/** Dates for the calendar tab: the month's grid, moving around it by keyboard, and its summary. */

export interface MonthDay {
  date: Date;
  isCurrentMonth: boolean;
}

/** The month's weeks, Sunday first, filled out with the days around it. `month` counts from 0. */
export function monthWeeks(year: number, month: number): MonthDay[][] {
  const lead = new Date(year, month, 1).getDay();
  const length = new Date(year, month + 1, 0).getDate();
  const weeks = Math.ceil((lead + length) / 7);
  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      // The Date constructor rolls days outside the month into the one before or after
      const date = new Date(year, month, week * 7 + weekday - lead + 1);
      return { date, isCurrentMonth: date.getMonth() === month };
    }),
  );
}

/** The same day `by` months away, or that month's last day when it is shorter. */
export function addMonths(date: Date, by: number): Date {
  const year = date.getFullYear();
  const month = date.getMonth() + by;
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(date.getDate(), lastDay));
}

/** Where a key moves the calendar's focus from `date`, or null for a key that doesn't move it. */
export function dayForKey(date: Date, key: string): Date | null {
  const addDays = (by: number) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + by);
  switch (key) {
    case "ArrowLeft":
      return addDays(-1);
    case "ArrowRight":
      return addDays(1);
    case "ArrowUp":
      return addDays(-7);
    case "ArrowDown":
      return addDays(7);
    case "Home":
      return addDays(-date.getDay());
    case "End":
      return addDays(6 - date.getDay());
    case "PageUp":
      return addMonths(date, -1);
    case "PageDown":
      return addMonths(date, 1);
    default:
      return null;
  }
}

/** The line under the calendar's title. */
export function monthSummary(monthName: string, due: number, toDo: number): string {
  if (due === 0) return `Nothing due in ${monthName}`;
  const total = `${due} due in ${monthName}`;
  if (toDo === due) return total;
  return toDo === 0 ? `${total}, all done` : `${total}, ${toDo} to do`;
}
