import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Label } from "../ui/label";

interface SettingsRowProps {
  label: string;
  /** The control's ID, so the label names it and a click on the label reaches it. */
  htmlFor?: string;
  labelId?: string;
  description?: ReactNode;
  descriptionId?: string;
  /** A field or menu: under its label on phones, in a fixed column beside it from `sm` up. */
  wide?: boolean;
  /** Shown under the whole row. */
  below?: ReactNode;
  children: ReactNode;
}

/** One setting: what it is on the left, its control on the right. */
const SettingsRow = ({
  label,
  htmlFor,
  labelId,
  description,
  descriptionId,
  wide = false,
  below,
  children,
}: SettingsRowProps) => (
  <div className="py-4">
    <div
      className={cn(
        "flex justify-between gap-x-8 gap-y-3",
        wide ? "flex-col sm:flex-row sm:items-center" : "items-center",
      )}
    >
      <div className="min-w-0">
        {htmlFor ? (
          <Label htmlFor={htmlFor} id={labelId} className="block">
            {label}
          </Label>
        ) : (
          <p id={labelId} className="text-body font-semibold text-foreground">
            {label}
          </p>
        )}
        {description && (
          <p id={descriptionId} className="mt-0.5 text-body text-pretty text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      <div className={cn("shrink-0", wide && "w-full sm:w-72")}>{children}</div>
    </div>
    {below && <div className="mt-3">{below}</div>}
  </div>
);

export default SettingsRow;
