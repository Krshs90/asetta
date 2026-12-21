import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { useTab } from "../../contexts/TabContext";
import { cn } from "@/lib/utils";
import { Button } from "./button";

interface PanelHeaderProps {
  /** Usually a string; the course-filtered view passes a breadcrumb node. */
  title: ReactNode;
  /** One line that answers the tab's question before the list does: "1 overdue, 3 due this week". */
  summary?: ReactNode;
  actions?: ReactNode;
  /**
   * Keep the title on screen from `lg` up. Only for a page the sidebar doesn't name: the Add tab,
   * and a course (the collapsed sidebar names only Courses).
   */
  titleVisible?: boolean;
  /** False on a true-empty tab, whose empty state already leads to the Add tab. */
  withAdd?: boolean;
}

/**
 * Every tab's header, so they all open the same way: the tab's name, the line that answers its
 * question, its controls, and "Add" in the last corner. From `lg` up the sidebar already names the
 * tab, so the name is there for screen readers only and the summary leads, level with the
 * controls. Below `lg` the bar at the top of the page has "Add" instead. The controls drop to a
 * line of their own when they don't fit beside the title; they never slide over it. min-h-10 keeps
 * the first line in one place on every tab.
 */
const PanelHeader = ({
  title,
  summary,
  actions,
  titleVisible = false,
  withAdd = true,
}: PanelHeaderProps) => {
  const { activeTab, setActiveTab } = useTab();
  const showAdd = withAdd && activeTab !== "add";

  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-[min(100%,14rem)] flex-1">
        <h2
          className={cn(
            "flex min-h-10 min-w-0 items-center text-title text-foreground",
            !titleVisible && "lg:sr-only",
          )}
        >
          {title}
        </h2>
        {summary && (
          <div
            className={cn(
              "text-muted-foreground",
              !titleVisible &&
                "lg:flex lg:min-h-10 lg:items-center lg:text-item lg:text-foreground",
            )}
          >
            {summary}
          </div>
        )}
      </div>
      <div
        className={cn(
          "max-w-full flex-wrap items-center gap-2 max-sm:w-full",
          actions ? "flex" : showAdd ? "hidden lg:flex" : "hidden",
        )}
      >
        {actions}
        {showAdd && (
          <Button
            type="button"
            onClick={() => setActiveTab("add")}
            className="hidden lg:inline-flex"
          >
            <Plus aria-hidden />
            Add
            <span className="sr-only"> assessment</span>
          </Button>
        )}
      </div>
    </div>
  );
};

export default PanelHeader;
