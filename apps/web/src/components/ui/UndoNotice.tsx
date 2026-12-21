import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CircleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DeleteNotice } from "../../hooks/useUndoableDelete";
import { Button } from "./button";

// Long enough to notice and reach, short enough that it doesn't linger over the list
const SHOWN_FOR_MS = 8000;

interface UndoNoticeProps {
  notice: DeleteNotice | null;
  onUndo: () => void;
  onDismiss: () => void;
}

/**
 * What a delete did, with Undo, floating over the bottom of the page as the save bar does (above
 * the bottom bar on a phone). It takes the focus, since the row that had it is gone, and goes after
 * a few seconds, but not while the pointer rests on it or the keyboard is in it: a keyboard user
 * keeps it until they move on or press Escape.
 */
const UndoNotice = ({ notice, onUndo, onDismiss }: UndoNoticeProps) => {
  const [isHeld, setIsHeld] = useState(false);
  const undoButton = useRef<HTMLButtonElement>(null);
  // What the student used last, since browsers disagree on `:focus-visible` for focus moved by code
  const usingKeyboard = useRef(false);

  useEffect(() => {
    const keyboard = () => (usingKeyboard.current = true);
    const pointer = () => (usingKeyboard.current = false);
    document.addEventListener("keydown", keyboard, true);
    document.addEventListener("pointerdown", pointer, true);
    return () => {
      document.removeEventListener("keydown", keyboard, true);
      document.removeEventListener("pointerdown", pointer, true);
    };
  }, []);

  useEffect(() => {
    if (!notice || isHeld) return;
    const timer = window.setTimeout(onDismiss, SHOWN_FOR_MS);
    return () => window.clearTimeout(timer);
  }, [notice, isHeld, onDismiss]);

  useEffect(() => {
    if (notice?.canUndo) undoButton.current?.focus();
  }, [notice]);

  if (!notice) return null;

  return createPortal(
    <div className="pointer-events-none fixed right-[var(--scroll-lock-strip,0px)] bottom-[calc(3.5rem+max(1rem,env(safe-area-inset-bottom)))] left-0 z-40 flex justify-center px-4 pb-2 lg:bottom-0 lg:left-(--sidebar-width) lg:pb-safe">
      <div
        role="status"
        onPointerEnter={() => setIsHeld(true)}
        onPointerLeave={() => setIsHeld(false)}
        // Only the keyboard's focus holds it: focus moved here after a click would hold it forever
        onFocus={() => setIsHeld(usingKeyboard.current)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setIsHeld(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") onDismiss();
        }}
        className="pointer-events-auto flex max-w-full items-center gap-1 surface-16 surface-p-2.5 bg-popover pl-5 shadow-lg ring-1 ring-foreground/10 motion-safe:animate-fade-in"
      >
        <p
          className={cn(
            "flex min-h-10 min-w-0 items-center gap-2 text-body font-medium",
            notice.canUndo ? "text-foreground" : "text-destructive",
          )}
        >
          {!notice.canUndo && <CircleAlert className="size-4 shrink-0" aria-hidden />}
          <span className="truncate">{notice.message}</span>
        </p>
        {notice.canUndo && (
          <Button ref={undoButton} type="button" variant="ghost" onClick={onUndo} className="ml-2">
            Undo
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="text-muted-foreground"
        >
          <X aria-hidden />
        </Button>
      </div>
    </div>,
    document.body,
  );
};

export default UndoNotice;
