import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { useTab } from "../../contexts/TabContext";
import { Button } from "./button";

interface PanelHeaderProps {
  /** Usually a string; the course-filtered view passes a breadcrumb node. */
  title: ReactNode;
  /** One line that answers the tab's question before the list does: "1 overdue, 3 due this week". */
  summary?: ReactNode;
  actions?: ReactNode;
}

/**
 * Shared tab-panel header: the title, the tab's own controls, and "Add" in the same corner of every
 * tab. Below `lg` the bar at the top of the page has "Add" instead. min-h-10 locks the title to the
 * same position on every tab, whether or not actions exist and even when the actions cluster wraps.
 */
const PanelHeader = ({ title, summary, actions }: PanelHeaderProps) => {
  const { activeTab, setActiveTab } = useTab();
  const add = activeTab !== "add" && (
    <Button type="button" onClick={() => setActiveTab("add")} className="hidden lg:inline-flex">
      <Plus aria-hidden />
      Add
      <span className="sr-only"> assessment</span>
    </Button>
  );

  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:justify-between">
      <div className="min-w-0">
        <h2 className="flex min-h-10 min-w-0 items-center text-title text-foreground">{title}</h2>
        {summary && <p className="text-muted-foreground">{summary}</p>}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 self-start max-sm:w-full sm:justify-end">
          {actions}
          {add}
        </div>
      ) : (
        add
      )}
    </div>
  );
};

export default PanelHeader;
