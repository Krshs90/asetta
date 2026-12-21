import { useState } from "react";
import { cn } from "@/lib/utils";
import { ArrowIcon } from "./icons";

/** An example outline's grading table, line by line, and the assessments each line becomes. */
const LINES = [
  {
    item: "Problem sets (4)",
    weight: "20%",
    when: "Sept 22, Oct 6, Oct 27, Nov 17",
    rows: [
      { name: "Problem set 1", due: "Sep 22", weight: "5%" },
      { name: "Problem set 2", due: "Oct 6", weight: "5%" },
      { name: "Problem set 3", due: "Oct 27", weight: "5%" },
      { name: "Problem set 4", due: "Nov 17", weight: "5%" },
    ],
  },
  {
    item: "Midterm exam",
    weight: "30%",
    when: "Tuesday, October 20, 1:00 PM",
    rows: [{ name: "Midterm exam", due: "Oct 20, 1:00 PM", weight: "30%" }],
  },
  {
    item: "Final exam",
    weight: "50%",
    when: "TBA (set by the registrar)",
    rows: [{ name: "Final exam", due: null, weight: "50%" }],
  },
];

/**
 * The upload, drawn: an outline's grading table on the left, the assessments Asetta makes of it
 * on the right. Pointing at a line of the table lights up what it became, and a date the outline
 * doesn't give is flagged, as the app flags it.
 */
export default function OutlineDemo() {
  const [active, setActive] = useState<number | null>(null);

  return (
    <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-8">
      <figure className="rounded-card bg-page p-6 shadow-soft ring-1 ring-black/[0.06] sm:p-8">
        <figcaption className="sr-only">An example course outline&apos;s grading table</figcaption>
        <p className="text-sm text-muted">Example outline: ECON 1050, page 3</p>
        <p className="mt-4 text-lg font-semibold text-ink">4. Evaluation</p>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          Your grade is made up of the following. Late problem sets lose 10% a day.
        </p>
        <table className="mt-5 w-full text-left text-[15px]">
          <thead>
            <tr className="border-b border-line text-sm text-muted">
              <th className="pb-2 font-medium">Component</th>
              <th className="pb-2 font-medium">Weight</th>
              <th className="hidden pb-2 font-medium sm:table-cell">Date</th>
            </tr>
          </thead>
          <tbody>
            {LINES.map((line, index) => (
              <tr
                key={line.item}
                onPointerEnter={() => setActive(index)}
                onPointerLeave={() => setActive(null)}
                className={cn(
                  "border-b border-line align-top transition-colors duration-150 last:border-0",
                  active === index && "bg-amber-tint",
                )}
              >
                <td className="py-3 pr-3 font-medium text-ink">{line.item}</td>
                <td className="py-3 pr-3 tabular-nums text-ink">{line.weight}</td>
                <td className="hidden py-3 text-muted sm:table-cell">{line.when}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figure>

      <div className="flex justify-center text-muted" aria-hidden>
        <span className="flex size-11 rotate-90 items-center justify-center rounded-full bg-fill lg:rotate-0">
          <ArrowIcon className="size-5" />
        </span>
      </div>

      <figure className="rounded-card bg-surface p-3 sm:p-4">
        <figcaption className="px-2 pt-1 pb-3 text-sm text-muted">
          In Asetta, ready to check
        </figcaption>
        <ul className="space-y-1.5">
          {LINES.flatMap((line, index) =>
            line.rows.map((row) => (
              <li
                key={row.name}
                className={cn(
                  "flex items-center gap-3 rounded-control bg-page px-4 py-3 transition-colors duration-150",
                  active === index && "bg-amber-tint",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-ink">{row.name}</span>
                  {row.due ? (
                    <span className="block text-sm text-muted">Due {row.due}</span>
                  ) : (
                    <span className="block text-sm font-medium text-warning-text">
                      Check the due date
                    </span>
                  )}
                </span>
                <span className="shrink-0 rounded-mark bg-fill px-2 py-0.5 text-sm font-medium tabular-nums text-ink">
                  {row.weight}
                </span>
              </li>
            )),
          )}
        </ul>
      </figure>
    </div>
  );
}
