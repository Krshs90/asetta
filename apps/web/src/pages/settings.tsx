import { useRouter } from "next/router";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import UserSettings from "../components/settings/UserSettings";
import { useEffect } from "react";
import Head from "next/head";
import AppShell from "../components/layout/AppShell";
import LoadErrorScreen from "../components/ui/LoadErrorScreen";
import LoadingScreen from "../components/ui/LoadingScreen";
import { Button } from "../components/ui/button";
import { useSemesters } from "../hooks/useSemesters";

const SettingsPage = () => {
  const router = useRouter();
  const { user, loading, userDocError, logout } = useAuth();
  // The semester it was opened from, so the sidebar still shows it and leads back to it
  const semesterId = typeof router.query.semester === "string" ? router.query.semester : undefined;
  const { semesters, setSemesters, activeSemester, isLoading } = useSemesters(user, semesterId);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const handleBack = () => {
    // Opened from a reminder email, the tab has no dashboard to go back to
    if (window.history.length > 1) router.back();
    else router.push("/dashboard");
  };

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return null;
  }

  if (userDocError) {
    return <LoadErrorScreen error={userDocError} />;
  }

  return (
    <AppShell
      activeTab={null}
      onSelectTab={(tab) =>
        router.push(activeSemester ? `/dashboard/${activeSemester.id}/${tab}` : `/dashboard/${tab}`)
      }
      semester={{ semesters, setSemesters, activeSemester, isLoading, tab: "assessments" }}
    >
      <Head>
        <title>Settings - Asetta</title>
        <meta name="description" content="Manage your account settings and preferences" />
      </Head>
      {/* The bottom padding leaves room for the save bar under the last row */}
      <div className="mx-auto max-w-2xl pb-12 2xl:max-w-6xl">
        <Button
          type="button"
          variant="ghost"
          onClick={handleBack}
          className="-ml-3 px-3 text-muted-foreground lg:hidden"
        >
          <ArrowLeft aria-hidden />
          Back to dashboard
        </Button>
        <h1 className="mt-2 mb-8 text-title text-foreground lg:mt-0">Settings</h1>

        <UserSettings user={user} onLogout={handleLogout} />
      </div>
    </AppShell>
  );
};

export default SettingsPage;
