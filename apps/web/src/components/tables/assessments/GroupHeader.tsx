import { cn } from "@/lib/utils";
import { Checkbox } from "../../ui/checkbox";
import { assessmentGridClass } from "./tableGrid";

interface GroupHeaderProps {
  title: string;
  count: number;
  showWeight: boolean;
  /** The first group's header names the columns and selects every row on the page. */
  selectAll?: { checked: boolean; onToggle: () => void };
}

const columnClass = "text-meta text-muted-foreground";

/** "To do" or "Done" above its rows, sharing their grid so each column label sits over its column. */
const GroupHeader = ({ title, count, showWeight, selectAll }: GroupHeaderProps) => {
  const heading = (
    <h3 className="text-heading text-foreground">
      {title} <span className="font-normal tabular-nums text-muted-foreground">{count}</span>
    </h3>
  );

  return (
    <div className="px-4">
      <div className={assessmentGridClass(showWeight)}>
        {selectAll ? (
          <Checkbox
            checked={selectAll.checked}
            onCheckedChange={selectAll.onToggle}
            aria-label="Select all assessments"
          />
        ) : (
          <span />
        )}
        {heading}
        {selectAll && (
          <>
            <span className={columnClass}>Due</span>
            {showWeight && <span className={cn(columnClass, "text-right")}>Weight</span>}
            <span className={columnClass}>Status</span>
          </>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 lg:hidden">
        {heading}
        {selectAll && (
          <label className="flex min-h-11 items-center gap-2 text-meta text-muted-foreground">
            Select all
            <Checkbox checked={selectAll.checked} onCheckedChange={selectAll.onToggle} />
          </label>
        )}
      </div>
    </div>
  );
};

export default GroupHeader;
