import { useEffect } from "react";
import { useRouter } from "next/router";
import dynamic, { type DynamicOptionsLoadingProps } from "next/dynamic";
import { TabProvider, useTab, TabType } from "../../contexts/TabContext";
import DashboardLayout from "../layout/DashboardLayout";
import ChunkLoading from "../ui/ChunkLoading";

interface UnifiedDashboardPageProps {
  forceSemesterId?: string;
}

/* Each tab is its own chunk, so a dashboard page loads only the chrome up front. The open
   tab's chunk is fetched at mount, while auth and the Firestore reads are still loading, so it is
   normally there before the data is. */
const TAB_LOADERS = {
  overview: () => import("./dashboard-tabs/OverviewTab"),
  courses: () => import("./dashboard-tabs/CoursesTab"),
  assessments: () => import("./dashboard-tabs/AssessmentsTab"),
  calendar: () => import("./dashboard-tabs/CalendarTab"),
  add: () => import("./dashboard-tabs/AddTab"),
} satisfies Record<TabType, () => Promise<unknown>>;

const TabLoading = (props: DynamicOptionsLoadingProps) => <ChunkLoading {...props} part="tab" />;

// The tabs render only after the client has the user's data, never on the server. (next/dynamic
// needs its options as a literal in each call.)
const OverviewTab = dynamic(TAB_LOADERS.overview, { ssr: false, loading: TabLoading });
const CoursesTab = dynamic(TAB_LOADERS.courses, { ssr: false, loading: TabLoading });
const AssessmentsTab = dynamic(TAB_LOADERS.assessments, { ssr: false, loading: TabLoading });
const CalendarTab = dynamic(TAB_LOADERS.calendar, { ssr: false, loading: TabLoading });
const AddTab = dynamic(TAB_LOADERS.add, { ssr: false, loading: TabLoading });

const DashboardContent = ({ urlSemesterId }: { urlSemesterId?: string }) => {
  const { activeTab } = useTab();

  useEffect(() => {
    // A failed fetch is retried, and shown, by the tab's own load
    TAB_LOADERS[activeTab]().catch(() => {});
  }, [activeTab]);

  return (
    <DashboardLayout
      title="Dashboard | Asetta"
      description="Manage your semesters, track assessments, and stay organized with Asetta."
      forceSemesterId={urlSemesterId}
    >
      {(data) => (
        /* The tab panels stay mounted (display-toggled) so their state survives switching and a
           tab opens with its data already loaded; memo keeps the hidden ones from re-rendering on
           every interaction. Rendering the hidden ones is what fetches their chunks, once the
           data is in. */
        <div>
          <div style={{ display: activeTab === "overview" ? "block" : "none" }}>
            <OverviewTab data={data} />
          </div>

          <div style={{ display: activeTab === "courses" ? "block" : "none" }}>
            <CoursesTab data={data} />
          </div>

          <div style={{ display: activeTab === "assessments" ? "block" : "none" }}>
            <AssessmentsTab data={data} />
          </div>

          <div style={{ display: activeTab === "calendar" ? "block" : "none" }}>
            <CalendarTab data={data} />
          </div>

          <div style={{ display: activeTab === "add" ? "block" : "none" }}>
            <AddTab data={data} urlSemesterId={urlSemesterId} />
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

const UnifiedDashboardPage = ({ forceSemesterId }: UnifiedDashboardPageProps) => {
  const router = useRouter();
  const urlSemesterId = forceSemesterId || (router.query.semester as string);

  return (
    <TabProvider>
      <DashboardContent urlSemesterId={urlSemesterId} />
    </TabProvider>
  );
};

export default UnifiedDashboardPage;
