import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import dynamic from "next/dynamic";
import { CircleAlert } from "lucide-react";
import { Assessment } from "../../../types/assessment";
import { useAuth } from "../../../contexts/AuthContext";
import { useAssessmentAutoSave } from "../../../hooks/useAssessmentAutoSave";
import { MAX_NOTES_LENGTH, notesToSave } from "../../../utils/notes";
import { Alert, AlertDescription } from "../../ui/alert";
import { Button } from "../../ui/button";
import SaveStatus from "../../ui/SaveStatus";

/* Tiptap is heavy to initialize and bundle; loading it lazily keeps the editor out of the
   dashboard's main chunk. */
const RichTextEditor = dynamic(() => import("../../editor/RichTextEditor"), {
  ssr: false,
  loading: () => <div className="min-h-40" aria-hidden />,
});

interface NoteEditorProps {
  assessment: Assessment;
  semesterId: string;
  /** Called with the note as it was last typed, "" when it was emptied. */
  onClose: (notes: string) => void;
}

/** One assessment's note, open for writing on its row. It saves as the student types. */
const NoteEditor = ({ assessment, semesterId, onClose }: NoteEditorProps) => {
  const { user } = useAuth();
  const { queueSave, flush, status } = useAssessmentAutoSave(user, semesterId);
  const [initialNotes] = useState(assessment.notes ?? "");
  // On a touch screen focus raises the keyboard, which would cover a note opened to be read
  const [autoFocus] = useState(
    () => !initialNotes || !window.matchMedia("(pointer: coarse)").matches,
  );
  const [isTooLong, setIsTooLong] = useState(false);
  const draft = useRef(initialNotes);

  // A long note closing above this one moves it, possibly out of the window
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const top = container.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight) {
      container.current?.scrollIntoView({ block: "center", behavior: "instant" });
    }
  }, []);

  // Opening another note, or leaving the tab, must not lose the last words typed
  useEffect(() => flush, [flush]);

  const save = () => {
    const notes = notesToSave(draft.current);
    const tooLong = (notes?.length ?? 0) > MAX_NOTES_LENGTH;
    setIsTooLong(tooLong);
    if (!tooLong && assessment.id) {
      queueSave(assessment.id, { notes, updatedAt: new Date() });
    }
  };

  const handleDone = () => {
    if (isTooLong) return;
    if (status === "error") {
      save();
      flush();
      return;
    }
    flush();
    onClose(notesToSave(draft.current) ?? "");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // The link dialog is rendered inside the editor, and its Escape isn't the note's
    const isInDialog = (e.target as HTMLElement).closest('[role="dialog"]') !== null;
    if (e.key === "Escape" && !isInDialog) handleDone();
  };

  return (
    <div
      ref={container}
      role="group"
      aria-label={`Note for ${assessment.assignmentName}`}
      onKeyDown={handleKeyDown}
      className="rounded-control bg-card"
    >
      <RichTextEditor
        content={initialNotes}
        onChange={(html) => {
          draft.current = html;
          save();
        }}
        placeholder="Write a note..."
        autoFocus={autoFocus}
        toolbarEnd={
          <>
            <SaveStatus status={status} />
            {/* A part of the toolbar it ends, like the formatting buttons beside it */}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleDone}
              className="rounded-part"
            >
              {status === "error" ? "Try again" : "Done"}
            </Button>
          </>
        }
      />
      {(isTooLong || status === "error") && (
        <div className="px-4 pb-4">
          <Alert variant="destructive">
            <CircleAlert aria-hidden />
            <AlertDescription>
              {isTooLong
                ? "This note is too long to save. Shorten it to keep your latest changes."
                : "Your latest changes aren't saved. Try again before you leave this page."}
            </AlertDescription>
          </Alert>
        </div>
      )}
    </div>
  );
};

export default NoteEditor;
