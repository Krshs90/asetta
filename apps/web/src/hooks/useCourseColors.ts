import { useCallback, useEffect, useState } from "react";
import { User } from "firebase/auth";
import { collection, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../lib/firestore";
import { getCoursePreferencesDocRef } from "../lib/firebaseUtils";
import { isValidCourseColor } from "../constants/courseColors";
import { courseNameFromPreferencesDocId } from "../utils/courseName";

/**
 * Stored course colors for a semester (courseName -> "#RRGGBB"), and the target grades read from
 * the same docs, live via onSnapshot. Only explicit user choices are stored; unset courses resolve to
 * their name-hash default at render time (constants/courseColors.ts), so a
 * failed read still paints every course. Local writes emit a cache snapshot
 * immediately, so the UI updates optimistically without extra state.
 */
export function useCourseColors(user: User | null, semesterId: string) {
  const [courseColors, setCourseColors] = useState<Record<string, string>>({});
  const [courseTargets, setCourseTargets] = useState<Record<string, number>>({});
  // The semester whose docs are in, so a switch counts as loading until its first snapshot
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !semesterId) {
      setCourseColors({});
      setCourseTargets({});
      return;
    }

    const prefsRef = collection(
      db,
      "users",
      user.uid,
      "semesters",
      semesterId,
      "coursePreferences",
    );
    const unsubscribe = onSnapshot(
      prefsRef,
      (snapshot) => {
        const colors: Record<string, string> = {};
        const targets: Record<string, number> = {};
        snapshot.forEach((docSnap) => {
          const { color, targetGrade } = docSnap.data();
          const courseName = courseNameFromPreferencesDocId(docSnap.id);
          if (courseName === null) return;
          // Malformed values are dropped: resolveCourseColor and resolveTargetGrade fall back
          if (isValidCourseColor(color)) colors[courseName] = color.toUpperCase();
          if (typeof targetGrade === "number") targets[courseName] = targetGrade;
        });
        setCourseColors(colors);
        setCourseTargets(targets);
        setLoadedFor(semesterId);
      },
      (err) => {
        console.error("Error loading course colors:", err);
        setCourseColors({});
        setCourseTargets({});
        setLoadedFor(semesterId);
      },
    );
    return unsubscribe;
  }, [user, semesterId]);

  const setCourseColor = useCallback(
    async (courseName: string, color: string) => {
      if (!user || !semesterId) {
        throw new Error("User not authenticated or semester not selected");
      }
      if (!isValidCourseColor(color)) {
        throw new Error("Course color must be a #RRGGBB hex value");
      }
      await setDoc(
        getCoursePreferencesDocRef(user.uid, semesterId, courseName),
        { color: color.toUpperCase() },
        { merge: true },
      );
    },
    [user, semesterId],
  );

  const setCourseTarget = useCallback(
    async (courseName: string, targetGrade: number) => {
      if (!user || !semesterId) {
        throw new Error("User not authenticated or semester not selected");
      }
      // Merged, so it never clobbers a color written at the same time
      await setDoc(
        getCoursePreferencesDocRef(user.uid, semesterId, courseName),
        { targetGrade },
        { merge: true },
      );
    },
    [user, semesterId],
  );

  const loading = Boolean(user && semesterId) && loadedFor !== semesterId;

  return { courseColors, courseTargets, setCourseColor, setCourseTarget, loading };
}
