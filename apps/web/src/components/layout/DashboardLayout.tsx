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
import { resolveCourseColor } from "../../constants/courseColors";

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
  const { user, loading, userDocError } = useAuth();
  const router = useRouter();
  const { activeTab, setActiveTab, activeCourse, openCourse } = useTab();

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
  const {
    courseColors,
    courseTargets,
    setCourseColor,
    setCourseTarget,
    loading: preferencesLoading,
  } = useCourseColors(user, selectedSemesterId);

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
      courseTargets,
      setCourseTarget,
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
      courseTargets,
      setCourseTarget,
    ],
  );

  const sidebarCourses = useMemo(
    () => ({
      list: courses.map((course) => ({
        name: course.courseName,
        color: resolveCourseColor(courseColors[course.courseName], course.courseName),
        overdue: course.overdueAssessments,
      })),
      active: activeCourse,
      onSelect: openCourse,
    }),
    [courses, courseColors, activeCourse, openCourse],
  );

  if (loading) {
    return <LoadingScreen />;
  }
  if (userDocError) {
    return <LoadErrorScreen error={userDocError} />;
  }

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      courses={sidebarCourses}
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

      <div className="panel bg-card shadow-soft">
        {/* The courses' colors and targets come with the assessments, so a page never shows a
            default and then the student's own */}
        {isLoading || preferencesLoading ? (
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
