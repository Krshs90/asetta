import { useEffect, useRef, useState, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** Where the focus goes back to: an item in a menu is gone by then, so the menu's own button. */
function openerOf(active: Element | null): Element | null {
  const menu = active?.closest('[role="menu"]');
  if (!menu?.id) return active;
  return document.querySelector(`[aria-controls="${CSS.escape(menu.id)}"]`) ?? active;
}

/**
 * Keeps the keyboard in an open dialog: it starts inside, Tab goes around, Escape closes, and
 * closing gives the focus back to what opened it. The dialog element needs `tabIndex={-1}`.
 */
export function useDialogFocus(
  dialog: RefObject<HTMLElement | null>,
  onClose: () => void,
  /** For a dialog that stays mounted while closed. */
  isOpen = true,
) {
  // Read while the dialog first renders: by the time effects run, autoFocus has moved the focus in
  // A closed dialog can render on the server, where there is no document and nothing to return to
  const [opener, setOpener] = useState<Element | null>(() =>
    isOpen && typeof document !== "undefined" ? openerOf(document.activeElement) : null,
  );
  const [wasOpen, setWasOpen] = useState(isOpen);
  // Opening again later: what opens it now is what the focus goes back to
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setOpener(openerOf(document.activeElement));
  }
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const element = dialog.current;
    if (!isOpen || !element) return;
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
  }, [dialog, opener, isOpen]);
}
