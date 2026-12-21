import { cn } from "@/lib/utils";

interface ProgressBarProps {
  currentStep: number;
  totalSteps: number;
  className?: string;
}

/** Where the student is in onboarding: one bar, and the step in words. */
export function ProgressBar({ currentStep, totalSteps, className }: ProgressBarProps) {
  return (
    <div className={cn("w-full", className)}>
      <p className="mb-2 text-meta text-muted-foreground">
        Step {currentStep} of {totalSteps}
      </p>
      <div
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={totalSteps}
        aria-valuenow={currentStep}
        aria-label="Setup"
        className="h-1.5 w-full rounded-full bg-secondary"
      >
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${(currentStep / totalSteps) * 100}%` }}
        />
      </div>
    </div>
  );
}
