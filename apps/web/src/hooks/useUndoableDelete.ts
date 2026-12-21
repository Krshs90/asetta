import { useCallback, useRef, useState } from "react";
import { getDoc, writeBatch, type DocumentData } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { db } from "../lib/firestore";
import { getAssessmentDocRef } from "../lib/firebaseUtils";
import type { Assessment } from "../types/assessment";
import { restorableAssessment } from "../utils/restoreAssessment";

export interface DeleteNotice {
  message: string;
  /** False for a failure, which has nothing to undo. */
  canUndo: boolean;
}

/**
 * Deletes assessments at once and offers to undo it, instead of asking first: quicker, and safer,
 * since a confirmation is answered before it is read. The deleted docs are read first and written
 * back as they were (`restorableAssessment`). Each delete and each undo is one batch, so a list
 * never comes back half deleted.
 */
export function useUndoableDelete(semesterId: string) {
  const { user } = useAuth();
  const uid = user?.uid;
  const [notice, setNotice] = useState<DeleteNotice | null>(null);
  const deleted = useRef<{ id: string; data: DocumentData }[]>([]);

  const remove = useCallback(
    async (assessments: Assessment[]): Promise<void> => {
      const ids = assessments.map((assessment) => assessment.id).filter((id): id is string => !!id);
      if (!uid || ids.length === 0) return;
      try {
        const refs = ids.map((id) => getAssessmentDocRef(uid, semesterId, id));
        const docs = await Promise.all(refs.map((ref) => getDoc(ref)));
        const batch = writeBatch(db);
        refs.forEach((ref) => batch.delete(ref));
        await batch.commit();
        deleted.current = docs
          .filter((snapshot) => snapshot.exists())
          .map((snapshot) => ({ id: snapshot.id, data: snapshot.data() }));
        setNotice({
          message:
            ids.length === 1
              ? `Deleted ${assessments[0].assignmentName}`
              : `Deleted ${ids.length} assessments`,
          canUndo: true,
        });
      } catch (error) {
        console.error("Error deleting assessments:", error);
        setNotice({ message: "Couldn't delete. Try again.", canUndo: false });
      }
    },
    [uid, semesterId],
  );

  const undo = useCallback(async (): Promise<void> => {
    const toRestore = deleted.current;
    deleted.current = [];
    if (!uid || toRestore.length === 0) return;
    try {
      const batch = writeBatch(db);
      toRestore.forEach(({ id, data }) =>
        batch.set(getAssessmentDocRef(uid, semesterId, id), restorableAssessment(data)),
      );
      await batch.commit();
      setNotice(null);
    } catch (error) {
      console.error("Error restoring assessments:", error);
      setNotice({ message: "Couldn't bring it back.", canUndo: false });
    }
  }, [uid, semesterId]);

  const dismiss = useCallback(() => {
    deleted.current = [];
    setNotice(null);
  }, []);

  return { notice, remove, undo, dismiss };
}
