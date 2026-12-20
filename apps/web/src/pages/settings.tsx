import { useRouter } from "next/router";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import UserSettings from "../components/settings/UserSettings";
import { useEffect } from "react";
import Head from "next/head";
import DashboardHeader from "../components/layout/DashboardHeader";
import LoadErrorScreen from "../components/ui/LoadErrorScreen";
import LoadingScreen from "../components/ui/LoadingScreen";
import { Button } from "../components/ui/button";

const SettingsPage = () => {
  const router = useRouter();
  const { user, loading, userDocError, logout } = useAuth();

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
    <div className="min-h-safe-screen bg-background">
      <Head>
        <title>Settings - Asetta</title>
        <meta name="description" content="Manage your account settings and preferences" />
      </Head>
      <DashboardHeader onLogout={handleLogout} />
      {/* The bottom padding leaves room for the save bar under the last row */}
      <div className="px-4 pt-4 pb-36 md:px-6 md:pt-6">
        <div className="mx-auto max-w-2xl">
          <Button
            type="button"
            variant="ghost"
            onClick={handleBack}
            className="-ml-3 px-3 text-muted-foreground"
          >
            <ArrowLeft aria-hidden />
            Back to dashboard
          </Button>
          <h1 className="mt-2 mb-8 text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            Settings
          </h1>

          <UserSettings user={user} onLogout={handleLogout} />
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
