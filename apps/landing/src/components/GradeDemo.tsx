import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import {
  currentGrade,
  neededOnRest,
  parsePercent,
  percent,
  type DemoAssessment,
} from "@/lib/grades";
import PercentField from "./PercentField";

const START: DemoAssessment[] = [
  { name: "Problem sets", due: "Sep 22 to Nov 17", weight: 20, mark: 82 },
  { name: "Midterm exam", due: "Oct 20", weight: 30, mark: 74 },
  { name: "Essay", due: "Nov 24", weight: 10, mark: 88 },
  { name: "Final exam", due: "Dec 15", weight: 40, mark: null },
];

/** What the target takes on the final, in words and in the color of what it means. */
function verdict(needed: number | null) {
  if (needed === null) return { figure: "-", label: "Everything is marked", tone: "text-muted" };
  if (needed <= 0) {
    return { figure: "0%", label: "Your target is already secured", tone: "text-success-text" };
  }
  if (needed > 100) {
    return {
      figure: `${percent(needed)}%`,
      label: "More than full marks: out of reach",
      tone: "text-destructive-text",
    };
  }
  return { figure: `${percent(needed)}%`, label: "Needed on the final", tone: "text-ink" };
}

/**
 * The course page's grade summary, working: change a mark or the target and the grade and what
 * the final needs follow at once, as they do in the app. An example course; nothing is saved.
 */
export default function GradeDemo() {
  const [marks, setMarks] = useState(() => START.map((a) => (a.mark === null ? "" : `${a.mark}`)));
  const [targetText, setTargetText] = useState("80");
  const targetId = useId();

  const assessments = START.map((assessment, index) => ({
    ...assessment,
    mark: parsePercent(marks[index]),
  }));
  const target = parsePercent(targetText) ?? 0;
  const grade = currentGrade(assessments);
  const result = verdict(neededOnRest(assessments, target));

  return (
    <div className="rounded-panel bg-page p-4 shadow-frame ring-1 ring-black/[0.06] sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1">
        <p className="flex items-center gap-2 text-lg font-semibold text-ink">
          <span className="size-2 rounded-full bg-[#A16207]" aria-hidden />
          ECON 1050
        </p>
        <p className="text-sm text-muted">Example course: change any mark</p>
      </div>

      <p className="sr-only" aria-live="polite">
        {grade === null ? "No grade yet." : `Current grade ${percent(grade)}%.`} {result.label}
        {result.figure === "-" ? "." : `: ${result.figure}.`}
      </p>
      <div className="mt-4 rounded-card bg-surface p-5">
        <div className="grid grid-cols-2 gap-5">
          <div>
            <p className="text-[26px] leading-tight font-semibold tabular-nums text-ink">
              {grade === null ? "-" : `${percent(grade)}%`}
            </p>
            <p className="text-sm text-muted">Current grade</p>
          </div>
          <div>
            <p className={cn("text-[26px] leading-tight font-semibold tabular-nums", result.tone)}>
              {result.figure}
            </p>
            <p className={cn("text-sm", result.tone === "text-ink" ? "text-muted" : result.tone)}>
              {result.label}
            </p>
          </div>
        </div>
        <div className="mt-5 flex items-center gap-4">
          <div className="relative h-1.5 flex-1 rounded-full bg-black/10" aria-hidden>
            <div
              className="h-full rounded-full bg-amber transition-[width] duration-300 ease-out"
              style={{ width: `${Math.min(grade ?? 0, 100)}%` }}
            />
            <span
              className="absolute -top-1 h-3.5 w-0.5 -translate-x-1/2 rounded-full bg-ink"
              style={{ left: `${Math.min(target, 100)}%` }}
            />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor={targetId} className="text-[15px] font-semibold text-ink">
              Target
            </label>
            <PercentField id={targetId} value={targetText} onChange={setTargetText} />
          </div>
        </div>
      </div>

      <table className="mt-3 w-full text-left">
        <caption className="sr-only">The example course&apos;s assessments and their marks</caption>
        <thead>
          <tr className="text-sm text-muted">
            <th className="px-1 py-2 font-medium sm:px-3">Assessment</th>
            <th className="px-1 py-2 font-medium">Weight</th>
            <th className="px-1 py-2 font-medium">Mark</th>
          </tr>
        </thead>
        <tbody>
          {assessments.map((assessment, index) => (
            <tr key={assessment.name} className="border-t border-line">
              <td className="px-1 py-2.5 sm:px-3">
                <span className="block font-semibold text-ink">{assessment.name}</span>
                <span className="block text-sm text-muted">Due {assessment.due}</span>
              </td>
              <td className="px-1 py-2.5 tabular-nums text-ink">{assessment.weight}%</td>
              <td className="px-1 py-2.5">
                <PercentField
                  value={marks[index]}
                  onChange={(value: string) =>
                    setMarks((current) => current.map((mark, i) => (i === index ? value : mark)))
                  }
                  placeholder="-"
                  label={`Mark for ${assessment.name}`}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
