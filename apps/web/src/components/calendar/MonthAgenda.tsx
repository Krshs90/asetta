import type { Assessment } from "../../types/assessment";
import { parseLocalDateTime } from "../../utils/dateUtils";
import StatusChip from "../assessment/StatusChip";
import { statusIcons, statusTintClasses } from "../tables/assessments/StatusSelect";
import DueItem from "./DueItem";

interface MonthAgendaProps {
  /** The month's days that have something due, in order, with what it is. */
  days: [string, Assessment[]][];
  courseColors: Record<string, string>;
  onOpenDay: (date: Date) => void;
}

/** The month as a list, under the grid on a phone, whose cells have no room for names. */
const MonthAgenda = ({ days, courseColors, onOpenDay }: MonthAgendaProps) => (
  <div className="mt-6 space-y-5 sm:hidden">
    {days.map(([key, due]) => {
      const date = parseLocalDateTime(key, "00:00");
      return (
        <section key={key} className="space-y-2">
          <h3 className="text-item text-foreground">
            {date.toLocaleDateString(undefined, {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}
          </h3>
          {due.map((assessment) => (
            <button
              key={assessment.id}
              type="button"
              onClick={() => onOpenDay(date)}
              className="block w-full rounded-card card-p-4 bg-secondary/50 text-left outline-hidden transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <DueItem
                assessment={assessment}
                courseColors={courseColors}
                status={
                  <StatusChip
                    icon={statusIcons[assessment.status]}
                    label={assessment.status}
                    tintClass={statusTintClasses[assessment.status]}
                  />
                }
              />
            </button>
          ))}
        </section>
      );
    })}
  </div>
);

export default MonthAgenda;
