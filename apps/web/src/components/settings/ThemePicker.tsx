import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { setThemeWithTransition } from "../../utils/theme";

const THEMES: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/** Light, dark or system, as one segmented control of native radios (arrow keys included). */
const ThemePicker = ({ labelledBy }: { labelledBy: string }) => {
  const { theme, setTheme } = useTheme();
  // next-themes has no theme until it mounts; the segments hold their place and mark none
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className="grid grid-cols-3 rounded-control control-p-1 bg-secondary"
    >
      {THEMES.map(({ value, label, icon: Icon }) => {
        const isActive = mounted && theme === value;
        return (
          <label
            key={value}
            className={cn(
              "relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-part text-body font-medium transition-colors sm:min-h-9",
              "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
              // dark: override justified: in dark the card is darker than this track, so a
              // bg-card segment would read as a hole instead of the raised choice
              isActive
                ? "bg-card text-foreground shadow-sm dark:bg-foreground/15"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <input
              type="radio"
              name="theme"
              value={value}
              checked={isActive}
              onChange={() => setThemeWithTransition(value, setTheme)}
              className="sr-only"
            />
            <Icon className="size-4" aria-hidden />
            {label}
          </label>
        );
      })}
    </div>
  );
};

export default ThemePicker;
