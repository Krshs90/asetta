import * as React from "react";
import { cn } from "@/lib/utils";

interface SwitchProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

/**
 * Asetta switch. Dependency-free (`role="switch"` button, no Radix): a gray track
 * when off (3:1 against a card, so an off switch is still plainly a switch),
 * primary amber when on, elevated `--card` thumb. The 44px hit
 * area comes from the padding wrapper; the visible track stays compact.
 */
const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(
  ({ checked, onCheckedChange, className, disabled, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "group inline-flex min-h-11 min-w-11 items-center justify-end outline-hidden",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          "relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors",
          "group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background",
          checked ? "bg-primary" : "bg-muted-foreground/75",
        )}
      >
        {/* dark: override justified: the thumb must stay light in both themes;
            dark bg-card (#1E1E1E) would disappear on the dark gray track */}
        <span
          className={cn(
            "inline-block size-5 rounded-full bg-card shadow-sm dark:bg-foreground motion-safe:transition-transform motion-safe:duration-150",
            checked ? "translate-x-[1.125rem]" : "translate-x-0.5",
          )}
        />
      </span>
    </button>
  ),
);
Switch.displayName = "Switch";

export { Switch };
