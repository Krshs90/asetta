import { StepNavigation } from "../ui/StepNavigation";
import { useAuth } from "../../../contexts/AuthContext";

export function WelcomeStep() {
  const { user } = useAuth();
  const userName = user?.displayName || user?.email?.split("@")[0] || "there";

  return (
    <div className="text-center">
      <div className="mb-12">
        <h1 className="mb-4 text-title text-foreground">Welcome to Asetta, {userName}!</h1>
        <p className="mx-auto max-w-lg text-body text-muted-foreground">
          Upload your course outlines and we&apos;ll automatically track all your assessments and
          deadlines.
        </p>
      </div>

      <StepNavigation canGoBack={false} nextLabel="Get started" />
    </div>
  );
}
