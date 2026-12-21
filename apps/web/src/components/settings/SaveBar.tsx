import { CircleAlert, Loader2 } from "lucide-react";
import { Button } from "../ui/button";

interface SaveBarProps {
  saving: boolean;
  error: string | null;
  onDiscard: () => void;
}

/**
 * Save and Discard for typed changes. It floats over the bottom of the page, so showing and
 * hiding it never moves what the student is typing in.
 */
const SaveBar = ({ saving, error, onDiscard }: SaveBarProps) => (
  <div className="pointer-events-none fixed right-[var(--scroll-lock-strip,0px)] bottom-[calc(3.5rem+max(1rem,env(safe-area-inset-bottom)))] left-0 z-40 px-4 pb-2 lg:bottom-0 lg:left-(--sidebar-width) lg:pb-safe">
    <div className="pointer-events-auto mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-3 gap-y-1 surface-16 surface-p-2.5 bg-popover pl-5 shadow-lg ring-1 ring-foreground/10 motion-safe:animate-fade-in">
      <p role="status" className="flex min-h-10 items-center gap-2 text-body font-medium">
        {error ? (
          <>
            <CircleAlert className="size-4 shrink-0 text-destructive" aria-hidden />
            <span className="text-destructive">{error}</span>
          </>
        ) : (
          <span className="text-foreground">Unsaved changes</span>
        )}
      </p>
      <div className="ml-auto flex shrink-0 items-center gap-1">
        <Button type="button" variant="ghost" onClick={onDiscard} disabled={saving}>
          Discard
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="motion-safe:animate-spin" aria-hidden />}
          {saving ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </div>
  </div>
);

export default SaveBar;
