import { DEFAULT_ACCENT, isAccentId, type AccentId } from "../constants/accents";

/**
 * Runs an appearance change inside a View Transitions crossfade where supported (skipped under
 * prefers-reduced-motion; instant otherwise). The single entry point for changing the theme or the
 * accent; see standards.md, Motion.
 */
function crossfade(apply: () => void): void {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
  if (doc.startViewTransition && !reduceMotion) {
    doc.startViewTransition(apply);
  } else {
    apply();
  }
}

export function setThemeWithTransition(theme: string, setTheme: (theme: string) => void): void {
  crossfade(() => setTheme(theme));
}

/** Toggles between light and dark (the auth-page toggle) via the crossfade. */
export function flipThemeWithTransition(
  resolvedTheme: string | undefined,
  setTheme: (theme: string) => void,
): void {
  setThemeWithTransition(resolvedTheme === "dark" ? "light" : "dark", setTheme);
}

const ACCENT_KEY = "accent";

/** Puts the saved accent on <html> before the first paint (_document), so it never flashes amber. */
export const ACCENT_SCRIPT = `try{var a=localStorage.getItem("${ACCENT_KEY}");if(a)document.documentElement.dataset.accent=a}catch(e){}`;

export function currentAccent(): AccentId {
  const { accent } = document.documentElement.dataset;
  return isAccentId(accent) ? accent : DEFAULT_ACCENT;
}

/** Shows the accent and keeps it in this browser, beside the light or dark choice. */
export function setAccentWithTransition(accent: AccentId): void {
  crossfade(() => {
    document.documentElement.dataset.accent = accent;
  });
  try {
    localStorage.setItem(ACCENT_KEY, accent);
  } catch {
    // Storage is off or full: the color still applies until the page is reloaded
  }
}
