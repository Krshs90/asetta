import { useId, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { Alert, AlertDescription } from "../ui/alert";

interface SettingsSectionProps {
  /** Its anchor, which the page's list of sections links to. */
  id: string;
  title: string;
  /** Why the last change in this section wasn't saved. */
  error?: string | null;
  children: ReactNode;
}

/** A titled group of SettingsRows on one card, with a hairline between rows. */
const SettingsSection = ({ id, title, error, children }: SettingsSectionProps) => {
  const titleId = useId();

  return (
    <section id={id} aria-labelledby={titleId} className="scroll-mt-6">
      <h2 id={titleId} className="mb-3 text-heading text-foreground">
        {title}
      </h2>
      <div className="divide-y divide-border surface-30 surface-inset-5 bg-card px-5 py-1 shadow-soft">
        {children}
        {error && (
          <div className="py-4">
            <Alert variant="destructive">
              <CircleAlert aria-hidden />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </div>
        )}
      </div>
    </section>
  );
};

export default SettingsSection;
