import { BookOpen, Calendar, ChartColumn, ListChecks, type LucideIcon } from "lucide-react";
import type { TabType } from "../../contexts/TabContext";

export interface NavigationProps {
  /** The open tab, or null on a page outside the dashboard (Settings). */
  activeTab: TabType | null;
  onSelectTab: (tab: TabType) => void;
}

/** The app's places, in both navigations. The dashboard opens on the first. */
export const NAV_ITEMS: { id: TabType; label: string; icon: LucideIcon }[] = [
  { id: "assessments", label: "Assessments", icon: ListChecks },
  { id: "courses", label: "Courses", icon: BookOpen },
  { id: "grades", label: "Grades", icon: ChartColumn },
  { id: "calendar", label: "Calendar", icon: Calendar },
];
