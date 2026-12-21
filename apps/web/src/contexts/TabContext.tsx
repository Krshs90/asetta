import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import type { ParsedUrlQuery } from "querystring";

export type TabType = "overview" | "assessments" | "courses" | "calendar" | "add";

const TABS: TabType[] = ["overview", "assessments", "courses", "calendar", "add"];

interface TabContextType {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  /** The course whose page is open inside Courses, or null on the list of courses. */
  activeCourse: string | null;
  openCourse: (courseName: string) => void;
}

const TabContext = createContext<TabContextType | undefined>(undefined);

/**
 * The tab a dashboard URL opens: `?tab=` first, then the path. A course's grades and a course's
 * assessments used to be views of their own; their links now open the course's page in Courses.
 */
export function tabFromUrl(query: ParsedUrlQuery, pathname: string): TabType {
  const named = typeof query.tab === "string" ? query.tab : pathname.split("/").at(-1);
  if (named === "grades") return "courses";
  if (named === "assessments" && typeof query.course === "string") return "courses";
  return TABS.find((tab) => tab === named) ?? "overview";
}

/** The course in `?course=`, which is stored encoded so a name with a slash survives the URL. */
function courseFromQuery(query: ParsedUrlQuery): string | null {
  if (typeof query.course !== "string") return null;
  try {
    return decodeURIComponent(query.course);
  } catch {
    return query.course;
  }
}

/** Where the dashboard is: the open tab, and the course whose page is open inside Courses. */
interface Place {
  tab: TabType;
  course: string | null;
}

function placeFromUrl(query: ParsedUrlQuery, pathname: string): Place {
  const tab = tabFromUrl(query, pathname);
  return { tab, course: tab === "courses" ? courseFromQuery(query) : null };
}

export const TabProvider = ({ children }: { children: React.ReactNode }) => {
  const router = useRouter();
  const [place, setPlace] = useState<Place>(() => placeFromUrl(router.query, router.pathname));

  useEffect(() => {
    setPlace(placeFromUrl(router.query, router.pathname));
  }, [router.query, router.pathname]);

  // The tab and the course change together, before the shallow route lands: read from the URL
  // alone, a course opened from another tab would show the list of courses until it did
  const go = useCallback(
    (tab: TabType, courseName: string | null) => {
      setPlace({ tab, course: courseName });
      const query: ParsedUrlQuery = { ...router.query, tab };
      // Any move leaves a course's page, unless it opens one
      delete query.course;
      if (courseName !== null) query.course = encodeURIComponent(courseName);
      router.replace({ pathname: router.asPath.split("?")[0], query }, undefined, {
        shallow: true,
      });
    },
    [router],
  );

  const setActiveTab = useCallback((tab: TabType) => go(tab, null), [go]);
  const openCourse = useCallback((courseName: string) => go("courses", courseName), [go]);
  const { tab: activeTab, course: activeCourse } = place;

  // Memoized so context consumers only re-render when what they read changes
  const value = useMemo(
    () => ({ activeTab, setActiveTab, activeCourse, openCourse }),
    [activeTab, setActiveTab, activeCourse, openCourse],
  );

  return <TabContext.Provider value={value}>{children}</TabContext.Provider>;
};

export const useTab = (): TabContextType => {
  const context = useContext(TabContext);
  if (context === undefined) {
    throw new Error("useTab must be used within a TabProvider");
  }
  return context;
};
