import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { resolveCourseColor } from "../../constants/courseColors";
import type { Assessment } from "../../types/assessment";
import type { AheadDay } from "../../utils/overview";
import { countOf } from "../../utils/text";
import DueItem from "../calendar/DueItem";
import CourseColorDot from "../ui/CourseColorDot";

interface WeekAheadProps {
  days: AheadDay[];
  courseColors: Record<string, string>;
  /** Each assessment's status control. */
  status: (assessment: Assessment) => ReactNode;
}

// More dots than this stop reading as a count at a glance
const MOST_DOTS = 3;

const weekday = (date: Date, width: "short" | "long") =>
  date.toLocaleDateString(undefined, { weekday: width });

/**
 * The seven days from today as a strip, each with a dot per assessment in its course's color, and
 * the chosen day's assessments under it. It opens on the first day with something due.
 */
const WeekAhead = ({ days, courseColors, status }: WeekAheadProps) => {
  const headingId = useId();
  const [chosen, setChosen] = useState<string | null>(null);
  const firstBusy = days.find((day) => day.due.length > 0) ?? days[0];
  // A choice that has rolled out of the window (after midnight) falls back to the first busy day
  const selected = days.find((day) => day.key === chosen) ?? firstBusy;
  const isToday = selected === days[0];

  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className="mb-3 text-heading text-foreground">
        The week ahead
      </h3>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((day, index) => {
          const isSelected = day === selected;
          return (
            <button
              key={day.key}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${index === 0 ? "Today" : weekday(day.date, "long")}, ${day.date.toLocaleDateString(undefined, { month: "long", day: "numeric" })}: ${countOf(day.due.length, "assessment")} due`}
              onClick={() => setChosen(day.key)}
              className={cn(
                "flex min-w-0 flex-col items-center gap-1 rounded-card py-2.5 outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "bg-primary/10 text-primary"
                  : "bg-secondary/50 text-foreground hover:bg-accent/50",
              )}
            >
              <span
                className={cn("text-meta", isSelected ? "text-primary" : "text-muted-foreground")}
              >
                {index === 0 ? "Today" : weekday(day.date, "short")}
              </span>
              <span className="text-item tabular-nums">{day.date.getDate()}</span>
              <span className="flex h-2 items-center gap-0.5" aria-hidden>
                {day.due.slice(0, MOST_DOTS).map((assessment) => (
                  <CourseColorDot
                    key={assessment.id}
                    color={resolveCourseColor(
                      courseColors[assessment.courseName],
                      assessment.courseName,
                    )}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 space-y-1.5" aria-live="polite">
        {selected.due.length === 0 ? (
          <p className="rounded-card card-p-4 bg-secondary/50 text-muted-foreground">
            Nothing due {isToday ? "today" : `on ${weekday(selected.date, "long")}`}.
          </p>
        ) : (
          selected.due.map((assessment) => (
            <div key={assessment.id} className="rounded-card card-p-4 bg-secondary/50">
              <DueItem
                assessment={assessment}
                courseColors={courseColors}
                status={status(assessment)}
              />
            </div>
          ))
        )}
      </div>
    </section>
  );
};

export default WeekAhead;
