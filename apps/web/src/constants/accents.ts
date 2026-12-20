/**
 * The colors a student can give the app (Settings, Display). Each ID has its light and dark values
 * in `styles/globals.css` under `[data-accent="<id>"]`, and `styles/themeContrast.test.ts` holds
 * every one to WCAG AA. No red: it would read as an error or a delete button.
 */
export const ACCENTS = [
  { id: "amber", label: "Amber" },
  { id: "green", label: "Green" },
  { id: "teal", label: "Teal" },
  { id: "blue", label: "Blue" },
  { id: "indigo", label: "Indigo" },
  { id: "violet", label: "Violet" },
  { id: "pink", label: "Pink" },
  { id: "graphite", label: "Graphite" },
] as const;

export type AccentId = (typeof ACCENTS)[number]["id"];

export const DEFAULT_ACCENT: AccentId = "amber";

export const isAccentId = (value: unknown): value is AccentId =>
  ACCENTS.some(({ id }) => id === value);
