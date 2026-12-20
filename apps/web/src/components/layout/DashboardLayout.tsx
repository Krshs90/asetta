import { useEffect, useMemo } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useRouter } from "next/router";
import Head from "next/head";
import { useTab } from "../../contexts/TabContext";
import AppShell from "./AppShell";
import { DashboardData } from "../../types/dashboard";
import LoadErrorScreen from "../ui/LoadErrorScreen";
import LoadingScreen from "../ui/LoadingScreen";
import LoadingSpinner from "../ui/LoadingSpinner";
import { useSemesters } from "../../hooks/useSemesters";
import { useSemesterAssessments } from "../../hooks/useSemesterAssessments";
import { useCourseColors } from "../../hooks/useCourseColors";

interface DashboardLayoutProps {
  children: (props: DashboardData) => React.ReactNode;
  title?: string;
  description?: string;
  forceSemesterId?: string;
}

const DashboardLayout = ({
  children,
  title = "Asetta - Your Academic Dashboard",
  description = "Manage your semesters, track assessments, and stay organized with Asetta.",
  forceSemesterId,
}: DashboardLayoutProps) => {
  const { user, loading, userDocError, displayPreferences } = useAuth();
  const router = useRouter();
  const { activeTab, setActiveTab } = useTab();
  const { showStatsBar } = displayPreferences;

  const {
    semesters,
    setSemesters,
    isLoading: semestersLoading,
    activeSemester,
  } = useSemesters(user, forceSemesterId);
  const selectedSemester = activeSemester?.name ?? "";
  const selectedSemesterId = activeSemester?.id ?? "";
  const { assessments, courses, availableCourses, isLoading, error, stats } =
    useSemesterAssessments(user, selectedSemesterId);
  const { courseColors, setCourseColor } = useCourseColors(user, selectedSemesterId);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  /* Stable identity so the memoized tab components skip re-rendering when an
     unrelated part of the layout (e.g. the active tab) changes */
  const childData = useMemo(
    () => ({
      selectedSemester,
      selectedSemesterId,
      assessments,
      courses,
      availableCourses,
      error,
      stats,
      courseColors,
      setCourseColor,
    }),
    [
      selectedSemester,
      selectedSemesterId,
      assessments,
      courses,
      availableCourses,
      error,
      stats,
      courseColors,
      setCourseColor,
    ],
  );

  if (loading) {
    return <LoadingScreen />;
  }
  if (userDocError) {
    return <LoadErrorScreen error={userDocError} />;
  }

  // One course's assessments are a page inside Courses, as their breadcrumb says
  const place = activeTab === "assessments" && router.query.course ? "courses" : activeTab;

  const counts = [
    { label: "Total", value: stats.total },
    { label: "Complete", value: `${stats.completionRate}%` },
    { label: "Due this week", value: stats.upcomingDeadlines },
    { label: "Submitted", value: stats.submitted },
    { label: "In progress", value: stats.inProgress },
    { label: "Not started", value: stats.notStarted },
  ];

  return (
    <AppShell
      activeTab={place}
      onSelectTab={setActiveTab}
      semester={{
        semesters,
        setSemesters,
        activeSemester,
        isLoading: semestersLoading,
        tab: activeTab,
      }}
    >
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
      </Head>

      {showStatsBar && (
        // One quiet strip: these counts support the tab, so they never outrank its title
        <dl className="mb-4 grid grid-cols-3 gap-y-4 surface-20 bg-card px-4 py-4 shadow-soft sm:px-5 lg:grid-cols-6">
          {counts.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-meta text-muted-foreground">{label}</dt>
              <dd className="mt-0.5 text-item tabular-nums text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="panel bg-card shadow-soft">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <LoadingSpinner />
          </div>
        ) : (
          children(childData)
        )}
      </div>
    </AppShell>
  );
};

export default DashboardLayout;
