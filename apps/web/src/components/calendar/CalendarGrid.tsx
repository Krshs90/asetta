import { Day } from "../../types/calendar";
import { cn } from "@/lib/utils";
import { statusTintClasses } from "../tables/assessments/StatusSelect";

const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// The time the Add form and the upload give an assessment whose outline names none
const END_OF_DAY = "23:59";

interface CalendarGridProps {
  calendarDays: Day[];
  onSelectDay: (day: Day) => void;
}

/** Month grid: weekday header row plus one cell per day with assessment chips. */
const CalendarGrid = ({ calendarDays, onSelectDay }: CalendarGridProps) => (
  <div className="overflow-hidden rounded-card border border-border">
    <div className="grid grid-cols-7 border-b border-border bg-secondary/50">
      {dayNames.map((day) => (
        <div key={day} className="p-2 text-center text-meta text-muted-foreground">
          {day}
        </div>
      ))}
    </div>
    {/* gap-px over bg-border draws the structural cell hairlines */}
    <div className="grid auto-rows-fr grid-cols-7 gap-px bg-border">
      {calendarDays.map((day, index) => (
        <div
          key={index}
          onClick={() => day.assessments.length > 0 && onSelectDay(day)}
          className={cn(
            "relative min-h-16 p-1.5 transition-colors sm:min-h-[120px] sm:p-2",
            day.isCurrentMonth ? "bg-card" : "bg-secondary",
            day.assessments.length > 0 && "cursor-pointer hover:bg-accent",
          )}
        >
          <span
            className="mb-1.5 flex items-center gap-1.5"
            aria-current={day.isToday ? "date" : undefined}
          >
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full",
                day.isToday
                  ? "bg-primary font-semibold text-primary-foreground"
                  : day.isCurrentMonth
                    ? "text-foreground"
                    : "text-muted-foreground",
              )}
            >
              {day.date.getDate()}
            </span>
            {/* A cue that isn't color alone; the cells are too narrow for it on phones */}
            {day.isToday && (
              <span className="hidden text-meta font-medium text-foreground lg:inline">Today</span>
            )}
          </span>

          {/* A name can't fit a phone's cell: a dot per assessment says the day has some, and the
              day's own list has the names */}
          <div className="flex flex-wrap gap-1 pl-1 sm:hidden">
            {day.assessments.slice(0, 4).map((assessment) => (
              <span key={assessment.id} className="size-1.5 rounded-full bg-foreground/60">
                <span className="sr-only">{assessment.assignmentName}</span>
              </span>
            ))}
          </div>

          <div className="hidden space-y-1 sm:block">
            {day.assessments.slice(0, 3).map((assessment) => (
              <div
                key={assessment.id}
                className={cn(
                  "flex items-baseline justify-between gap-2 rounded-mark px-2 py-1 text-meta font-medium",
                  statusTintClasses[assessment.status],
                )}
              >
                <span className="truncate">{assessment.assignmentName}</span>
                {/* Nearly every assessment is due at the end of its day, so only another time is news */}
                {assessment.dueTime !== END_OF_DAY && (
                  <span className="shrink-0 font-normal">
                    {new Date(`2000-01-01T${assessment.dueTime}`).toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                      hour12: true,
                    })}
                  </span>
                )}
              </div>
            ))}
            {day.assessments.length > 3 && (
              <p className="px-2 text-meta text-muted-foreground">
                {day.assessments.length - 3} more
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default CalendarGrid;
