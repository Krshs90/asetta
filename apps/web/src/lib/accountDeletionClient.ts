import {
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { auth } from "./firebase";
import { RECENT_SIGN_IN_REQUIRED } from "../constants/accountDeletion";

/**
 * The client side of deleting an account: confirming it's the account holder, asking the server
 * to delete it (`pages/api/account/delete.ts`), and leaving.
 */

/** Whether the account has a password; one that only signs in with Google confirms there. */
export const hasPasswordSignIn = (user: User) =>
  user.providerData.some(({ providerId }) => providerId === "password");

/**
 * Signs in again, which the server asks of a deletion: the account's password, or Google's own
 * prompt for an account with none. Throws the auth error when it fails or is cancelled.
 */
export async function confirmIdentity(user: User, password: string | null): Promise<void> {
  if (password !== null && user.email) {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  } else {
    await reauthenticateWithPopup(user, new GoogleAuthProvider());
  }
}

export type DeleteAccountResult = "deleted" | "sign-in-again" | "failed";

/** Asks the server to delete the account, with a token from the sign-in just made. */
export async function requestAccountDeletion(user: User): Promise<DeleteAccountResult> {
  try {
    const token = await user.getIdToken(true);
    const response = await fetch("/api/account/delete", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.ok) return "deleted";
    const body: unknown = await response.json().catch(() => null);
    const error = typeof body === "object" && body !== null && "error" in body ? body.error : null;
    return error === RECENT_SIGN_IN_REQUIRED ? "sign-in-again" : "failed";
  } catch {
    return "failed";
  }
}

/**
 * Leaves after the deletion: signs out on this device, then a full load of `/`, which a
 * production build sends to the marketing site. A full load, not the router, so nothing of the
 * old session stays in memory.
 */
export async function leaveDeletedAccount(): Promise<void> {
  await signOut(auth).catch(() => {});
  window.location.replace("/");
}
