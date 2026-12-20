import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SemesterTabsProps } from "@/types/course";
import SemesterTabs from "../assessment/SemesterTabs";
import { Button } from "../ui/button";
import { NAV_ITEMS, type NavigationProps } from "./navigation";
import RailLabel from "./RailLabel";
import UserMenu from "./UserMenu";

interface SidebarProps extends NavigationProps {
  semester: SemesterTabsProps;
  onLogout: () => void;
  isCollapsed: boolean;
  onToggle: () => void;
}

/**
 * The app's frame from `lg` up: which semester, where in it, and whose it is. Its own surface, in
 * a tint of the student's color, so it stands apart from the page and its panels. Collapsed, it
 * is a rail of icons that name themselves on hover and focus. Its width is `--sidebar-width`,
 * which AppShell sets for everything that has to line up with it.
 */
const Sidebar = ({
  activeTab,
  onSelectTab,
  semester,
  onLogout,
  isCollapsed,
  onToggle,
}: SidebarProps) => {
  const ToggleIcon = isCollapsed ? PanelLeftOpen : PanelLeftClose;
  const placement = isCollapsed ? "rail" : "sidebar";

  return (
    // z-30: the rail's labels reach over the page
    <aside className="sticky top-0 z-30 hidden h-dvh w-(--sidebar-width) shrink-0 py-4 pl-4 lg:block">
      <div id="sidebar" className="surface-26 surface-p-4 sidebar-tint flex h-full flex-col gap-5">
        <div className={cn("flex gap-1", isCollapsed && "flex-col-reverse")}>
          <div className="min-w-0 flex-1">
            <SemesterTabs {...semester} placement={placement} />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onToggle}
            aria-expanded={!isCollapsed}
            aria-controls="sidebar"
            className="group relative text-muted-foreground"
          >
            <ToggleIcon className="size-4.5" aria-hidden />
            {isCollapsed ? (
              <RailLabel>Expand sidebar</RailLabel>
            ) : (
              <span className="sr-only">Collapse sidebar</span>
            )}
          </Button>
        </div>

        <nav aria-label="Primary" className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onSelectTab(id)}
                className={cn(
                  "group relative flex h-10 items-center gap-3 rounded-control text-body outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  isCollapsed ? "justify-center" : "px-3",
                  // dark: override justified: in dark the card is darker than the tint, so a bg-card
                  // item would read as a hole instead of the raised choice (as in ThemePicker)
                  isActive
                    ? "bg-card font-semibold text-foreground shadow-sm dark:bg-foreground/15"
                    : "font-medium text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <Icon className={cn("size-4.5 shrink-0", isActive && "text-primary")} aria-hidden />
                {isCollapsed ? <RailLabel>{label}</RailLabel> : label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto">
          <UserMenu
            semesterId={semester.activeSemester?.id}
            onLogout={onLogout}
            placement={placement}
          />
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
