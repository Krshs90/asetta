import { BookOpen, Calendar, House, ListChecks, type LucideIcon } from "lucide-react";
import type { TabType } from "../../contexts/TabContext";

export interface NavigationProps {
  /** The open tab, or null on a page outside the dashboard (Settings). */
  activeTab: TabType | null;
  onSelectTab: (tab: TabType) => void;
}

/** A course as the sidebar lists it under Courses. */
export interface SidebarCourse {
  name: string;
  /** Resolved, so the dot matches the course everywhere else. */
  color: string;
  overdue: number;
}

/** The semester's courses, which the sidebar lists under Courses inside the dashboard. */
export interface SidebarCourses {
  list: SidebarCourse[];
  /** The course whose page is open. */
  active: string | null;
  onSelect: (courseName: string) => void;
}

/** The app's places, in both navigations. The dashboard opens on the first. */
export const NAV_ITEMS: { id: TabType; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Overview", icon: House },
  { id: "assessments", label: "Assessments", icon: ListChecks },
  { id: "courses", label: "Courses", icon: BookOpen },
  { id: "calendar", label: "Calendar", icon: Calendar },
];
