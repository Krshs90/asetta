import Lenis from "lenis";

// The site's one Lenis instance, so the parts that lock the page (the mobile menu) can pause it
let lenis: Lenis | null = null;

/**
 * Starts smooth scrolling, unless the visitor asked for reduced motion: they keep the browser's
 * own instant scroll. Returns the cleanup.
 */
export function startSmoothScroll(): () => void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  // Anchors stop below the fixed header through `scroll-padding-top` on html, which Lenis reads
  lenis = new Lenis({ autoRaf: true, anchors: true });
  return () => {
    lenis?.destroy();
    lenis = null;
  };
}

/** Holds the page still while an overlay locks it, or the wheel would scroll it underneath. */
export function pauseSmoothScroll(paused: boolean) {
  if (paused) lenis?.stop();
  else lenis?.start();
}
