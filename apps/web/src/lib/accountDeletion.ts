import { FieldPath, type DocumentReference, type Firestore } from "firebase-admin/firestore";

/**
 * Deleting an account: everything stored for a uid, then its sign-in. The route is
 * `pages/api/account/delete.ts`. A new collection keyed by the uid joins the lists below, or a
 * deleted account leaves it behind.
 */

/** How recent a sign-in must be to delete the account: a borrowed or stale session can't. */
export const RECENT_SIGN_IN_MS = 5 * 60 * 1000;

/** A sign-in up to this far in the future still counts: the device's clock may run ahead. */
const CLOCK_SKEW_MS = 60 * 1000;

/** Whether a token's `auth_time` (seconds since the epoch) is recent enough to delete with. */
export function isRecentSignIn(authTimeSeconds: number, now: Date): boolean {
  if (!Number.isFinite(authTimeSeconds)) return false;
  const age = now.getTime() - authTimeSeconds * 1000;
  return age <= RECENT_SIGN_IN_MS && age >= -CLOCK_SKEW_MS;
}

/** The server-only docs whose ID is the uid itself. */
export const singleAccountDocPaths = (uid: string): string[] => [
  `welcomeEmails/${uid}`,
  `emailVerifications/${uid}`,
];

/** Collections whose doc IDs start with `{uid}_`: the day's upload count, each reminder sent. */
const UID_PREFIXED_COLLECTIONS = ["uploadUsage", "notifications"];

/**
 * The ID range of the docs named `{uid}_...`. A uid has no underscore, so another account's IDs
 * never fall inside it, even one whose uid starts with this one.
 */
export const idPrefixRange = (uid: string) => ({ start: `${uid}_`, end: `${uid}_\uf8ff` });

/**
 * Deletes everything stored for the uid: the user doc with its semesters, assessments and course
 * preferences, and the server-only docs keyed by the uid. Safe to run again after a failure: what
 * is already gone is skipped.
 */
export async function deleteAccountData(db: Firestore, uid: string): Promise<void> {
  await db.recursiveDelete(db.doc(`users/${uid}`));

  const { start, end } = idPrefixRange(uid);
  const prefixed = await Promise.all(
    UID_PREFIXED_COLLECTIONS.map((name) =>
      db
        .collection(name)
        .where(FieldPath.documentId(), ">=", start)
        .where(FieldPath.documentId(), "<", end)
        .select()
        .get(),
    ),
  );

  // close() resolves even when a delete failed; each delete's own promise says so
  const writer = db.bulkWriter();
  const failures: unknown[] = [];
  const remove = (ref: DocumentReference) => {
    writer.delete(ref).catch((error: unknown) => failures.push(error));
  };
  for (const path of singleAccountDocPaths(uid)) remove(db.doc(path));
  for (const snapshot of prefixed) {
    for (const doc of snapshot.docs) remove(doc.ref);
  }
  await writer.close();
  if (failures.length > 0) throw failures[0];
}
