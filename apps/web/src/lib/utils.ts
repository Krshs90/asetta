import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The type roles in globals.css: without them tailwind-merge takes "text-body" for a color and
// drops it when a real one follows
const twMerge = extendTailwindMerge({
  extend: { theme: { text: ["hero", "title", "figure", "heading", "item", "body", "meta"] } },
});

/** Merge conditional Tailwind classes; later classes win over conflicting earlier ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
