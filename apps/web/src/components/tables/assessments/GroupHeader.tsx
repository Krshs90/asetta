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
  selectAll?: { checked: boolean; onToggle: () => void };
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

      <div className="flex items-center justify-between gap-3 list-md:hidden">
        {heading || (
          <span className={columnClass}>
            {count} {count === 1 ? "assessment" : "assessments"}
          </span>
        )}
        {selectAll && (
          <label className="flex min-h-11 items-center gap-2 text-body text-muted-foreground">
            Select all
            <Checkbox checked={selectAll.checked} onCheckedChange={selectAll.onToggle} />
          </label>
        )}
      </div>
    </div>
  );
};

export default GroupHeader;
