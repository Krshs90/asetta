import { useEffect, useRef, useState, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps the keyboard in an open dialog: it starts inside, Tab goes around, Escape closes, and
 * closing gives the focus back to what opened it. The dialog element needs `tabIndex={-1}`.
 */
export function useDialogFocus(dialog: RefObject<HTMLElement | null>, onClose: () => void) {
  // Read while the dialog first renders: by the time effects run, autoFocus has moved the focus in
  const [opener] = useState(() => document.activeElement);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    // A field with autoFocus already has it
    if (!element.contains(document.activeElement)) element.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      // A menu open over the dialog takes its own keys
      if (!element.contains(document.activeElement)) return;
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab") return;
      const stops = Array.from(element.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (stop) => stop.offsetParent !== null,
      );
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
      if (document.activeElement !== edge && document.activeElement !== element) return;
      e.preventDefault();
      (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [dialog, opener]);
}
