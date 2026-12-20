import { useState, type ReactNode } from "react";
import { useRouter } from "next/router";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SemesterTabsProps } from "@/types/course";
import { useAuth } from "../../contexts/AuthContext";
import { getFromLocalStorage, setToLocalStorage } from "../../utils/localStorage";
import SemesterTabs from "../assessment/SemesterTabs";
import { Button } from "../ui/button";
import BottomNav from "./BottomNav";
import type { NavigationProps } from "./navigation";
import Sidebar from "./Sidebar";
import UserMenu from "./UserMenu";

interface AppShellProps extends NavigationProps {
  semester: SemesterTabsProps;
  children: ReactNode;
}

/**
 * Every signed-in page's frame. From `lg` up, the sidebar; below it, a bar with the semester, "Add"
 * and the account, and (inside the dashboard) the bottom bar.
 */
const AppShell = ({ activeTab, onSelectTab, semester, children }: AppShellProps) => {
  const { logout } = useAuth();
  const router = useRouter();
  const inDashboard = activeTab !== null;
  // Pages show a loading screen first, so this only ever runs in the browser
  const [isCollapsed, setIsCollapsed] = useState(() =>
    getFromLocalStorage<boolean>("sidebarCollapsed", false),
  );

  const handleToggleSidebar = () => {
    setToLocalStorage("sidebarCollapsed", !isCollapsed);
    setIsCollapsed(!isCollapsed);
  };

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <div
      className={cn(
        "min-h-safe-screen bg-background lg:flex",
        // Its gutter, its padding, and a row of icons or of names
        isCollapsed ? "[--sidebar-width:5.5rem]" : "[--sidebar-width:16.5rem]",
      )}
    >
      <Sidebar
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        semester={semester}
        onLogout={handleLogout}
        isCollapsed={isCollapsed}
        onToggle={handleToggleSidebar}
      />

      {/* mt-safe clears a device notch in standalone mode; it is 0 in browsers */}
      <header className="mt-safe pl-safe pr-safe flex min-h-14 items-center gap-2 pt-3 lg:hidden">
        {inDashboard && <SemesterTabs {...semester} />}
        <div className="flex-1" />
        {inDashboard && (
          <Button
            type="button"
            size="icon"
            onClick={() => onSelectTab("add")}
            aria-label="Add assessment"
          >
            <Plus aria-hidden />
          </Button>
        )}
        <UserMenu semesterId={semester.activeSemester?.id} onLogout={handleLogout} />
      </header>

      <div className="pl-safe pr-safe min-w-0 flex-1 pt-4 pb-24 lg:p-4">{children}</div>

      {inDashboard && <BottomNav activeTab={activeTab} onSelectTab={onSelectTab} />}
    </div>
  );
};

export default AppShell;
