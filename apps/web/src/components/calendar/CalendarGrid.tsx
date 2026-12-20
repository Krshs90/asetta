import { useRef, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { Plus } from "lucide-react";
import type { Assessment } from "../../types/assessment";
import { dayForKey, monthWeeks } from "../../utils/calendar";
import { dateString, END_OF_DAY } from "../../utils/dateUtils";
import { countOf } from "../../utils/text";
import { cn } from "@/lib/utils";
import { statusIcons, statusTintClasses } from "../tables/assessments/StatusSelect";

// Any week gives the weekday names: this one starts on a Sunday
const WEEKDAYS = Array.from({ length: 7 }, (_, i) => new Date(2026, 1, 1 + i));

const MAX_NAMES = 3;

const dayLabel = (date: Date, due: Assessment[]) => {
  const day = date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  if (due.length === 0) return `${day}, nothing due`;
  return `${day}, ${countOf(due.length, "assessment")}: ${due.map((a) => a.assignmentName).join(", ")}`;
};

interface CalendarGridProps {
  /** The day the keyboard is on; the grid shows its month. */
  cursor: Date;
  onCursorChange: (date: Date) => void;
  todayKey: string;
  /** What to show on each day (YYYY-MM-DD). */
  dueByDay: Map<string, Assessment[]>;
  onOpenDay: (date: Date) => void;
}

/**
 * The month as a grid of day cards, each a button that opens its day. One of them takes the tab
 * stop and the arrow keys move between them, across months too.
 */
const CalendarGrid = ({
  cursor,
  onCursorChange,
  todayKey,
  dueByDay,
  onOpenDay,
}: CalendarGridProps) => {
  const grid = useRef<HTMLDivElement>(null);
  const cursorKey = dateString(cursor);

  const handleKeyDown = (e: KeyboardEvent) => {
    const next = dayForKey(cursor, e.key);
    if (!next) return;
    e.preventDefault();
    // The next day may be in a month that isn't on screen until this renders
    flushSync(() => onCursorChange(next));
    grid.current?.querySelector<HTMLElement>(`[data-day="${dateString(next)}"]`)?.focus();
  };

  return (
    <div
      ref={grid}
      role="grid"
      aria-label="Calendar"
      onKeyDown={handleKeyDown}
      className="space-y-1 sm:space-y-1.5"
    >
      <div role="row" className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {WEEKDAYS.map((weekday) => (
          <span
            key={weekday.getDay()}
            role="columnheader"
            className="pb-1 text-meta text-muted-foreground max-sm:text-center sm:pl-3"
          >
            {weekday.toLocaleDateString(undefined, { weekday: "short" })}
          </span>
        ))}
      </div>
      {monthWeeks(cursor.getFullYear(), cursor.getMonth()).map((week) => (
        <div
          key={dateString(week[0].date)}
          role="row"
          className="grid grid-cols-7 gap-1 sm:gap-1.5"
        >
          {week.map(({ date, isCurrentMonth }) => {
            const key = dateString(date);
            const due = dueByDay.get(key) ?? [];
            const isToday = key === todayKey;
            return (
              <div key={key} role="gridcell" className="min-w-0">
                <button
                  type="button"
                  data-day={key}
                  tabIndex={key === cursorKey ? 0 : -1}
                  aria-current={isToday ? "date" : undefined}
                  aria-label={dayLabel(date, due)}
                  onClick={(e) => {
                    // Safari doesn't focus a clicked button, and the dialog gives the focus back here
                    e.currentTarget.focus();
                    onCursorChange(date);
                    onOpenDay(date);
                  }}
                  className={cn(
                    "group flex h-full min-h-13 w-full flex-col rounded-card p-1 text-left outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring sm:min-h-30 sm:p-2",
                    isCurrentMonth
                      ? "bg-secondary/50 hover:bg-accent/70"
                      : "text-muted-foreground hover:bg-secondary/50",
                  )}
                >
                  <span className="flex w-full items-center gap-1.5 max-sm:justify-center">
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full tabular-nums",
                        isToday && "bg-primary font-semibold text-primary-foreground",
                      )}
                    >
                      {date.getDate()}
                    </span>
                    {/* A cue that isn't color alone; the cells are too narrow for it on phones */}
                    {isToday && (
                      <span className="hidden text-meta font-medium lg:inline">Today</span>
                    )}
                    <Plus
                      aria-hidden
                      className="ml-auto hidden size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:block"
                    />
                  </span>

                  {/* A name can't fit a phone's cell: dots say the day has some, and the list
                      under the month has the names */}
                  <span className="mt-auto flex justify-center gap-1 pb-1.5 sm:hidden">
                    {due.slice(0, 4).map(({ id }) => (
                      <span key={id} className="size-1.5 rounded-full bg-foreground/60" />
                    ))}
                  </span>

                  <span className="mt-1.5 hidden w-full space-y-1 sm:block">
                    {due.slice(0, MAX_NAMES).map((assessment) => {
                      const StatusIcon = statusIcons[assessment.status];
                      return (
                        <span
                          key={assessment.id}
                          className={cn(
                            "flex items-center gap-1 rounded-mark px-1.5 py-1 text-meta font-medium",
                            statusTintClasses[assessment.status],
                          )}
                        >
                          <StatusIcon className="size-3 shrink-0" aria-hidden />
                          <span className="min-w-0 flex-1 truncate">
                            {assessment.assignmentName}
                          </span>
                          {/* Nearly every assessment is due at the end of its day, so only another
                              time is news */}
                          {assessment.dueTime !== END_OF_DAY && (
                            <span className="hidden shrink-0 font-normal xl:inline">
                              {new Date(`2000-01-01T${assessment.dueTime}`).toLocaleTimeString(
                                undefined,
                                { hour: "numeric", minute: "2-digit" },
                              )}
                            </span>
                          )}
                        </span>
                      );
                    })}
                    {due.length > MAX_NAMES && (
                      <span className="block px-1.5 text-meta text-muted-foreground">
                        {due.length - MAX_NAMES} more
                      </span>
                    )}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default CalendarGrid;
