import { useEffect, useMemo } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useRouter } from "next/router";
import Head from "next/head";
import { useTab } from "../../contexts/TabContext";
import DashboardHeader from "./DashboardHeader";
import TabNavigationBar from "./TabNavigationBar";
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
  const { user, loading, userDocError, logout, displayPreferences } = useAuth();
  const router = useRouter();
  const { setActiveTab } = useTab();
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

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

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

  const counts = [
    { label: "Total", value: stats.total },
    { label: "Complete", value: `${stats.completionRate}%` },
    { label: "Due this week", value: stats.upcomingDeadlines },
    { label: "Submitted", value: stats.submitted },
    { label: "In progress", value: stats.inProgress },
    { label: "Not started", value: stats.notStarted },
  ];

  return (
    <div className="min-h-safe-screen bg-background">
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
      </Head>
      <DashboardHeader
        onLogout={handleLogout}
        semesterProps={{
          semesters,
          setSemesters,
          activeSemester,
          isLoading: semestersLoading,
        }}
        onAddAssessment={() => setActiveTab("add")}
      />
      {/* pt-2 keeps the bar and tab row reading as one chrome unit (safe-area top
          offset lives on the header itself) */}
      <div className="p-4 pt-2 pb-24 md:p-6 md:pt-2 md:pb-6 pl-safe pr-safe">
        <div className="max-w-7xl mx-auto">
          <TabNavigationBar />

          {showStatsBar && (
            // One quiet strip: these counts support the tab, so they never outrank its title
            <dl className="mt-6 grid grid-cols-3 gap-y-4 rounded-xl bg-card px-4 py-4 shadow-soft sm:px-6 lg:grid-cols-6">
              {counts.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-meta text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5 text-item tabular-nums text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-6">
            <div className="rounded-xl bg-card shadow-soft">
              {isLoading ? (
                <div className="flex justify-center py-16">
                  <LoadingSpinner />
                </div>
              ) : (
                children(childData)
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
