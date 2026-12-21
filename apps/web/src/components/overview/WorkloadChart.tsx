import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { formatPercent } from "../../utils/gradeCalculations";
import { heaviestWeek, weekKeyOf, type WorkloadWeek } from "../../utils/overview";
import { countOf } from "../../utils/text";

interface WorkloadChartProps {
  weeks: WorkloadWeek[];
  now: Date;
}

const shortDate = (date: Date) =>
  date.toLocaleDateString(undefined, { month: "short", day: "numeric" });

/**
 * How the term's weight falls week by week: one column per week, in the app's color. Only the
 * heaviest week is labeled; every week names itself on hover and keyboard focus (one tab stop,
 * arrow keys between weeks), and its accessible name carries the same, so no value hides behind
 * the pointer.
 */
const WorkloadChart = ({ weeks, now }: WorkloadChartProps) => {
  const headingId = useId();
  const heaviest = heaviestWeek(weeks);
  const thisWeek = weeks.findIndex((week) => week.key === weekKeyOf(now));
  const [shown, setShown] = useState<number | null>(null);
  const [stop, setStop] = useState(() => Math.max(thisWeek, 0));
  const bars = useRef<(HTMLButtonElement | null)[]>([]);

  if (weeks.length === 0 || !heaviest) return null;
  const max = heaviest.weight;
  const tabStop = Math.min(stop, weeks.length - 1);

  const moveTo = (index: number) => {
    const next = Math.max(0, Math.min(weeks.length - 1, index));
    setStop(next);
    bars.current[next]?.focus();
  };

  const describe = (week: WorkloadWeek, index: number) =>
    `Week of ${shortDate(week.start)}${index === thisWeek ? " (this week)" : ""}: ${formatPercent(week.weight)} due, ${countOf(week.count, "assessment")}`;

  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className="text-heading text-foreground">
        Workload by week
      </h3>
      <p className="mb-6 text-meta text-muted-foreground">
        {thisWeek >= 0 && `This week ${formatPercent(weeks[thisWeek].weight)}. `}
        Heaviest: week of {shortDate(heaviest.start)} ({formatPercent(heaviest.weight)})
      </p>

      <div className="relative">
        <div
          role="group"
          aria-label="Weight due each week"
          className="flex h-28 items-end gap-0.5 border-b border-border"
        >
          {weeks.map((week, index) => (
            <button
              key={week.key}
              ref={(element) => {
                bars.current[index] = element;
              }}
              type="button"
              tabIndex={index === tabStop ? 0 : -1}
              aria-label={describe(week, index)}
              onPointerEnter={() => setShown(index)}
              onPointerLeave={() => setShown(null)}
              onFocus={() => {
                setShown(index);
                setStop(index);
              }}
              onBlur={() => setShown(null)}
              onKeyDown={(e) => {
                const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
                if (step !== undefined) moveTo(index + step);
                else if (e.key === "Home") moveTo(0);
                else if (e.key === "End") moveTo(weeks.length - 1);
                else return;
                e.preventDefault();
              }}
              // The whole column is the target, not only the painted bar
              className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end rounded-mark outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              {week === heaviest && (
                <span className="mb-1 text-meta font-medium whitespace-nowrap tabular-nums text-foreground">
                  {formatPercent(week.weight)}
                </span>
              )}
              <span
                className={cn(
                  "block w-full max-w-6 rounded-t-mark bg-primary transition-opacity",
                  shown !== null && shown !== index && "opacity-60",
                )}
                // A week with weight never draws thinner than a hairline
                style={{ height: week.weight > 0 ? `max(2px, ${(week.weight / max) * 75}%)` : 0 }}
              />
            </button>
          ))}
        </div>

        <div className="relative mt-1.5 h-4 text-meta text-muted-foreground">
          <span className="absolute left-0">{shortDate(weeks[0].start)}</span>
          {weeks.length > 1 && (
            <span className="absolute right-0">{shortDate(weeks[weeks.length - 1].start)}</span>
          )}
        </div>
        {thisWeek >= 0 && (
          <span
            aria-hidden
            className="absolute top-[calc(7rem+2px)] size-1.5 -translate-x-1/2 rounded-full bg-foreground"
            style={{ left: `${((thisWeek + 0.5) / weeks.length) * 100}%` }}
          />
        )}

        {shown !== null && (
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-full z-10 mb-2 -translate-x-1/2 surface-14 surface-p-2 bg-popover px-3 whitespace-nowrap shadow-lg ring-1 ring-foreground/10"
            style={{
              left: `clamp(4rem, ${((shown + 0.5) / weeks.length) * 100}%, calc(100% - 4rem))`,
            }}
          >
            <p className="text-item tabular-nums text-foreground">
              {formatPercent(weeks[shown].weight)}
            </p>
            <p className="text-meta text-muted-foreground">
              Week of {shortDate(weeks[shown].start)}, {countOf(weeks[shown].count, "assessment")}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default WorkloadChart;
