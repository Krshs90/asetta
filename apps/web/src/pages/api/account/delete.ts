import type { NextApiRequest, NextApiResponse } from "next";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getAdmin } from "../../../lib/firebase-admin";
import { deleteAccountData, isRecentSignIn } from "../../../lib/accountDeletion";
import { RECENT_SIGN_IN_REQUIRED } from "../../../constants/accountDeletion";

/**
 * Deletes the signed-in account: its data first, then its sign-in, so a failure part way leaves
 * an account that can sign in and try again rather than data with no way to reach it.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const adminApp = await getAdmin();
  const auth = getAuth(adminApp);
  let uid: string;
  let authTime: number;
  try {
    // checkRevoked: a token issued before a password change or a sign-out everywhere can't delete
    ({ uid, auth_time: authTime } = await auth.verifyIdToken(authHeader.slice(7), true));
  } catch {
    return res.status(401).json({ error: "Invalid authentication token" });
  }

  if (!isRecentSignIn(authTime, new Date())) {
    return res.status(403).json({ error: RECENT_SIGN_IN_REQUIRED });
  }

  try {
    await deleteAccountData(getFirestore(adminApp), uid);
  } catch (error) {
    const { code } = error as { code?: unknown };
    console.error("Account deletion: could not delete the data", { uid, code });
    return res.status(500).json({ error: "Account deletion failed" });
  }

  try {
    await auth.deleteUser(uid);
  } catch (error) {
    const { code } = error as { code?: unknown };
    // Already gone, from an earlier try that deleted it and then lost the answer
    if (code !== "auth/user-not-found") {
      console.error("Account deletion: could not delete the sign-in", { uid, code });
      return res.status(500).json({ error: "Account deletion failed" });
    }
  }

  return res.status(200).json({ deleted: true });
}
