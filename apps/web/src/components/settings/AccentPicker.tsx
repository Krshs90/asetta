import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { ACCENTS, type AccentId } from "../../constants/accents";
import { currentAccent, setAccentWithTransition } from "../../utils/theme";

/** The app's color, as one row of native radios (arrow keys included). Applies at once. */
const AccentPicker = ({ labelledBy }: { labelledBy: string }) => {
  // The server doesn't know the browser's choice, so nothing is marked until this mounts
  const [accent, setAccent] = useState<AccentId | null>(null);
  useEffect(() => setAccent(currentAccent()), []);

  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="-mx-1.5 flex flex-wrap">
      {ACCENTS.map(({ id, label }) => (
        <label
          key={id}
          title={label}
          className="flex size-11 cursor-pointer items-center justify-center rounded-control transition-colors hover:bg-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring sm:size-9"
        >
          <input
            type="radio"
            name="accent"
            value={id}
            checked={accent === id}
            onChange={() => {
              setAccent(id);
              setAccentWithTransition(id);
            }}
            className="sr-only"
          />
          <span className="sr-only">{label}</span>
          {/* Its own data-accent gives each swatch its color's values, light or dark */}
          <span
            data-accent={id}
            aria-hidden
            className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground"
          >
            {accent === id && <Check className="size-3.5" strokeWidth={3} />}
          </span>
        </label>
      ))}
    </div>
  );
};

export default AccentPicker;
