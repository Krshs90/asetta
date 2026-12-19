import { useCallback, useRef, useState } from "react";
import { User } from "firebase/auth";
import { updateDoc } from "firebase/firestore";
import { getAssessmentDocRef } from "../lib/firebaseUtils";
import { GradeEdit } from "../utils/gradeCalculations";

/** The fields one auto-save writes: a grade calculator edit, or a note. */
type AssessmentEdit = GradeEdit | { notes: string | null; updatedAt: Date };

interface PendingSave {
  timer: ReturnType<typeof setTimeout>;
  run: () => Promise<void>;
}

export type AutoSaveStatus = "idle" | "saving" | "saved" | "error";

/**
 * Debounced per-assessment saves for the grade calculator and the row notes.
 *
 * Saves are queued from user edits only: data arriving from the live listener is
 * not an edit and must never trigger a write. Each queued save captures its document
 * ref at edit time, so switching semesters mid-debounce cannot retarget a
 * pending write to a path where the assessment does not exist. `flush` runs what is queued at
 * once, for an editor that closes before its debounce ends.
 */
export function useAssessmentAutoSave(user: User | null, semesterId: string, delay = 750) {
  const [status, setStatus] = useState<AutoSaveStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const pendingSaves = useRef(new Map<string, PendingSave>());
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const queueSave = useCallback(
    (assessmentId: string, fields: AssessmentEdit) => {
      if (!user || !semesterId) return;

      const key = `${semesterId}/${assessmentId}`;
      const existing = pendingSaves.current.get(key);
      if (existing) clearTimeout(existing.timer);
      if (idleTimer.current) clearTimeout(idleTimer.current);

      const assessmentRef = getAssessmentDocRef(user.uid, semesterId, assessmentId);
      const run = async () => {
        pendingSaves.current.delete(key);
        try {
          setStatus("saving");
          setError(null);
          await updateDoc(assessmentRef, { ...fields });
          if (pendingSaves.current.size === 0) {
            setStatus("saved");
            idleTimer.current = setTimeout(() => setStatus("idle"), 2000);
          }
        } catch (err) {
          console.error("Auto-save error:", err);
          setError(err instanceof Error ? err.message : "Failed to save changes");
          setStatus("error");
        }
      };

      pendingSaves.current.set(key, { timer: setTimeout(run, delay), run });
    },
    [user, semesterId, delay],
  );

  const flush = useCallback(() => {
    for (const { timer, run } of Array.from(pendingSaves.current.values())) {
      clearTimeout(timer);
      void run();
    }
  }, []);

  return { queueSave, flush, status, error };
}
