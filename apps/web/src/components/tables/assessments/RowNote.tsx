import { useEffect, useRef } from "react";
import { Assessment } from "../../../types/assessment";
import { Button } from "../../ui/button";
import NoteEditor from "./NoteEditor";

// Two clamped lines never show more than this, and a note can be 100,000 characters
const PREVIEW_LENGTH = 600;

interface AddNoteButtonProps {
  assessment: Assessment;
  onClick: () => void;
  className?: string;
}

export const AddNoteButton = ({ assessment, onClick, className }: AddNoteButtonProps) => (
  <Button
    type="button"
    variant="ghost"
    size="sm"
    data-note-trigger={assessment.id}
    onClick={onClick}
    aria-label={`Add note to ${assessment.assignmentName}`}
    className={className}
  >
    Add note
  </Button>
);

interface RowNoteProps {
  assessment: Assessment;
  semesterId: string;
  /** The note as plain text, "" when there is none. */
  text: string;
  isOpen: boolean;
  onOpen: () => void;
  onClose: (notes: string) => void;
}

/**
 * The note under an assessment: its first two lines, however long it is, until it is clicked,
 * then the editor in the same place. A row without a note shows "Add note" here on phones; on
 * desktop that button sits with the row's actions (AssessmentRow).
 */
const RowNote = ({ assessment, semesterId, text, isOpen, onOpen, onClose }: RowNoteProps) => {
  const returnFocus = useRef(false);

  // Done removes the focused editor, which would send the keyboard back to the page's top. Focus
  // also brings the row back into the window when a long note was left scrolled past it. Not when
  // another note opens in its place: focus belongs there.
  useEffect(() => {
    if (isOpen || !returnFocus.current) return;
    returnFocus.current = false;
    const triggers = document.querySelectorAll<HTMLElement>(
      `[data-note-trigger="${assessment.id}"]`,
    );
    Array.from(triggers)
      .find((trigger) => trigger.offsetParent !== null)
      ?.focus();
  }, [isOpen, assessment.id]);

  if (isOpen) {
    return (
      <div className="mt-3 list-md:pl-9 ">
        <NoteEditor
          assessment={assessment}
          semesterId={semesterId}
          onClose={(notes) => {
            returnFocus.current = true;
            onClose(notes);
          }}
        />
      </div>
    );
  }

  if (!text) {
    return (
      <AddNoteButton
        assessment={assessment}
        onClick={onOpen}
        className="-ml-3 mt-2 h-11 text-muted-foreground list-md:hidden"
      />
    );
  }

  return (
    <div className="mt-2 list-md:mt-1 list-md:pl-9 ">
      <button
        type="button"
        data-note-trigger={assessment.id}
        onClick={onOpen}
        className="-mx-2 block w-[calc(100%+1rem)] rounded-control px-2 py-1.5 text-left text-body text-muted-foreground outline-hidden transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="sr-only">Open note for {assessment.assignmentName}: </span>
        <span className="line-clamp-2 whitespace-pre-line [overflow-wrap:anywhere]">
          {text.slice(0, PREVIEW_LENGTH)}
        </span>
      </button>
    </div>
  );
};

export default RowNote;
