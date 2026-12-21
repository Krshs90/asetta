import { Button } from "../../ui/button";
import { Checkbox } from "../../ui/checkbox";
import CourseColorDot from "../../ui/CourseColorDot";
import { assessmentGridClass, type TableColumns } from "./tableGrid";

interface GroupHeaderProps {
  /** null when the list has no groups: the header then only names the columns. */
  title: string | null;
  /** Set when the group is a course. */
  courseColor: string | null;
  count: number;
  columns: TableColumns;
  /** The first group's header names the columns and selects every row on the page. */
  selectAll?: {
    checked: boolean;
    onToggle: () => void;
    /** Phones: whether the cards show their checkboxes, which "Select" turns on. */
    isSelecting: boolean;
    onSelecting: (isSelecting: boolean) => void;
    onClear: () => void;
  };
}

const columnClass = "text-meta text-muted-foreground";

/** A group's name above its rows, sharing their grid so each column label sits over its column. */
const GroupHeader = ({ title, courseColor, count, columns, selectAll }: GroupHeaderProps) => {
  const heading = title !== null && (
    <h3 className="flex min-w-0 items-center gap-2 text-heading text-foreground">
      {courseColor && <CourseColorDot color={courseColor} />}
      <span className="truncate">{title}</span>
      <span className="font-normal tabular-nums text-muted-foreground">{count}</span>
    </h3>
  );

  return (
    <div className="px-4">
      <div className={assessmentGridClass(columns)}>
        {selectAll ? (
          <Checkbox
            checked={selectAll.checked}
            onCheckedChange={selectAll.onToggle}
            aria-label="Select all assessments"
          />
        ) : (
          <span />
        )}
        {heading || <span className={columnClass}>Assessment</span>}
        {selectAll && (
          <>
            {columns.showCourse && (
              <span className="hidden text-meta text-muted-foreground list-lg:block">Course</span>
            )}
            <span className={columnClass}>Due</span>
            {columns.showWeight && <span className={columnClass}>Weight</span>}
            {/* Over the chip's own text, which its padding sets in from the column's edge */}
            <span className="pl-2.5 text-meta text-muted-foreground">Status</span>
          </>
        )}
      </div>

      {/* Phones: "Select" shows a checkbox on each card, and this row to pick them all */}
      {selectAll?.isSelecting && (
        <div className="flex items-center justify-between gap-3 list-md:hidden">
          <label className="flex min-h-11 items-center gap-3 whitespace-nowrap text-body text-foreground">
            <Checkbox checked={selectAll.checked} onCheckedChange={selectAll.onToggle} />
            Select all
          </label>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              selectAll.onSelecting(false);
              selectAll.onClear();
            }}
            className="-mr-3"
          >
            Done
          </Button>
        </div>
      )}
      {(heading || !selectAll?.isSelecting) && (
        <div className="flex items-center justify-between gap-3 list-md:hidden">
          {heading || (
            <span className={columnClass}>
              {count} {count === 1 ? "assessment" : "assessments"}
            </span>
          )}
          {selectAll && !selectAll.isSelecting && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => selectAll.onSelecting(true)}
              className="-mr-3 text-muted-foreground"
            >
              Select
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default GroupHeader;
