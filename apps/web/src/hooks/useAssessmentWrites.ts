import { useMemo } from "react";
import { addDoc, deleteField, serverTimestamp, updateDoc } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { getAssessmentDocRef, getAssessmentsRef } from "../lib/firebaseUtils";
import type { AssessmentStatus } from "../types/assessment";
import type { EditFields } from "../utils/assessmentEdit";

/**
 * What a student writes to one assessment, from any tab. Each promise rejects when the write is
 * refused, so the caller can say so; the live listener shows what was saved.
 */
export function useAssessmentWrites(semesterId: string) {
  const { user } = useAuth();
  const uid = user?.uid;

  return useMemo(() => {
    const signedIn = (): string => {
      if (!uid) throw new Error("Signed out");
      return uid;
    };
    return {
      add: async (fields: EditFields): Promise<void> => {
        await addDoc(getAssessmentsRef(signedIn(), semesterId), {
          ...fields,
          createdAt: new Date(),
        });
      },
      saveEdit: async (assessmentId: string, fields: EditFields): Promise<void> => {
        await updateDoc(getAssessmentDocRef(signedIn(), semesterId, assessmentId), {
          ...fields,
          // Saving the form is the student's check of the date, so it clears the review flag
          needsReview: deleteField(),
          updatedAt: new Date(),
        });
      },
      saveStatus: async (assessmentId: string, status: AssessmentStatus): Promise<void> => {
        await updateDoc(getAssessmentDocRef(signedIn(), semesterId, assessmentId), {
          status,
          updatedAt: serverTimestamp(),
        });
      },
    };
  }, [uid, semesterId]);
}
