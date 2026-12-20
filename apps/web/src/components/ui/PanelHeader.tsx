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
}

/**
 * Every tab's header, so they all open the same way: the tab's name, the line that answers its
 * question, its controls, and "Add" in the last corner. Below `lg` the bar at the top of the page
 * has "Add" instead. The controls drop to a line of their own when they don't fit beside the
 * title; they never slide over it. min-h-10 keeps the title in one place on every tab.
 */
const PanelHeader = ({ title, summary, actions }: PanelHeaderProps) => {
  const { activeTab, setActiveTab } = useTab();
  const showAdd = activeTab !== "add";

  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-[min(100%,14rem)] flex-1">
        <h2 className="flex min-h-10 min-w-0 items-center text-title text-foreground">{title}</h2>
        {summary && <div className="text-muted-foreground">{summary}</div>}
      </div>
      <div
        className={cn(
          "max-w-full flex-wrap items-center gap-2 max-sm:w-full",
          actions ? "flex" : "hidden lg:flex",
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
