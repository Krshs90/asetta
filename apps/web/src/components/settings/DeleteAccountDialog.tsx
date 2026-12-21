import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FirebaseError } from "firebase/app";
import type { User } from "firebase/auth";
import { CircleAlert, X } from "lucide-react";
import { useDialogFocus } from "../../hooks/useDialogFocus";
import { useScrollLock } from "../../hooks/useScrollLock";
import {
  confirmIdentity,
  hasPasswordSignIn,
  leaveDeletedAccount,
  requestAccountDeletion,
} from "../../lib/accountDeletionClient";
import { getAuthErrorMessage } from "../../utils/authErrors";
import { DELETE_CONFIRMATION, isDeleteConfirmed } from "../../utils/deleteConfirmation";
import { Alert, AlertDescription } from "../ui/alert";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { PasswordInput } from "../ui/password-input";

const WRONG_PASSWORD_CODES = new Set(["auth/wrong-password", "auth/invalid-credential"]);

interface DeleteAccountDialogProps {
  user: User;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * The last step before an account is gone: what goes, a fresh sign-in (the password, or Google's
 * prompt for an account without one), and the word typed out, since nothing brings it back.
 */
const DeleteAccountDialog = ({ user, isOpen, onClose }: DeleteAccountDialogProps) => {
  const dialogRef = useRef<HTMLFormElement>(null);
  const passwordId = useId();
  const confirmId = useId();
  const usesPassword = hasPasswordSignIn(user);
  const [password, setPassword] = useState("");
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Nothing closes it while the deletion runs: leaving half way would hide how it ended
  const close = () => {
    if (deleting) return;
    setPassword("");
    setTyped("");
    setError(null);
    onClose();
  };
  useScrollLock(isOpen);
  useDialogFocus(dialogRef, close, isOpen);

  const ready = isDeleteConfirmed(typed) && (!usesPassword || password.length > 0) && !deleting;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    // React bubbles a submit through the portal to Settings' own form, which would save
    event.stopPropagation();
    if (!ready) return;
    setError(null);
    setDeleting(true);

    try {
      await confirmIdentity(user, usesPassword ? password : null);
    } catch (err) {
      // The shared message names the email too, which this form doesn't ask for; a closed Google
      // prompt is a change of mind, not an error
      const wrongPassword = err instanceof FirebaseError && WRONG_PASSWORD_CODES.has(err.code);
      setError(
        wrongPassword
          ? "That password isn't right."
          : getAuthErrorMessage(err, "We couldn't confirm it's you. Please try again."),
      );
      setDeleting(false);
      return;
    }

    const result = await requestAccountDeletion(user);
    if (result === "deleted") {
      await leaveDeletedAccount();
      return;
    }
    setError(
      result === "sign-in-again"
        ? "That sign-in has expired. Confirm it's you again, then delete."
        : "Your account wasn't deleted. Please try again.",
    );
    setDeleting(false);
  };

  if (!isOpen) return null;

  // Portaled: Settings is one form (Enter saves it), and a form inside a form is invalid HTML
  return createPortal(
    <div
      className="fixed inset-0 z-150 flex items-center justify-center bg-black/60 p-4"
      onClick={close}
    >
      <form
        ref={dialogRef}
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${confirmId}-title`}
        className="max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto surface-30 surface-inset-5 bg-card shadow-lg outline-hidden"
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-1">
          <h3 id={`${confirmId}-title`} className="text-heading text-foreground">
            Delete your account
          </h3>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground"
            onClick={close}
            disabled={deleting}
            aria-label="Close"
          >
            <X aria-hidden />
          </Button>
        </div>

        <div className="space-y-5 px-5 pb-5">
          <p className="text-body text-muted-foreground">
            This deletes every semester, course, assessment, mark and note, your reminders, and then
            the account itself. It can&apos;t be undone.
          </p>

          {usesPassword ? (
            <div className="space-y-2">
              <Label htmlFor={passwordId}>Password</Label>
              <PasswordInput
                id={passwordId}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={deleting}
              />
            </div>
          ) : (
            <p className="text-body text-muted-foreground">
              Google will ask you to confirm it&apos;s you.
            </p>
          )}

          <div className="space-y-2">
            <Label htmlFor={confirmId}>Type &ldquo;{DELETE_CONFIRMATION}&rdquo; to confirm</Label>
            <Input
              id={confirmId}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              disabled={deleting}
            />
          </div>

          {error && (
            <Alert variant="destructive">
              <CircleAlert aria-hidden />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={close} disabled={deleting}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={!ready}>
              {deleting ? "Deleting..." : "Delete account"}
            </Button>
          </div>
        </div>
      </form>
    </div>,
    document.body,
  );
};

export default DeleteAccountDialog;
