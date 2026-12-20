import { Check, CircleAlert, Loader2 } from "lucide-react";
import type { AutoSaveStatus } from "../../hooks/useAssessmentAutoSave";

/** What an auto-save is doing. Feedback motion only: it answers a save the student triggered. */
const SaveStatus = ({ status }: { status: AutoSaveStatus }) => (
  <div role="status" className="flex min-h-5 items-center">
    {status === "saving" && (
      <span className="flex items-center gap-2 text-body text-muted-foreground motion-safe:animate-fade-in">
        <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
        Saving...
      </span>
    )}
    {status === "saved" && (
      <span className="flex items-center gap-2 text-body text-success motion-safe:animate-fade-in">
        <Check className="size-4" aria-hidden />
        Saved
      </span>
    )}
    {status === "error" && (
      <span className="flex items-center gap-2 text-body text-destructive motion-safe:animate-fade-in">
        <CircleAlert className="size-4" aria-hidden />
        Error saving
      </span>
    )}
  </div>
);

export default SaveStatus;
