import { useState } from "react";
import { sendPasswordResetEmail, type User } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { hasPasswordSignIn } from "../../lib/accountDeletionClient";
import { getAuthErrorMessage } from "../../utils/authErrors";
import { Button } from "../ui/button";
import SettingsRow from "./SettingsRow";
import SettingsSection from "./SettingsSection";
import DeleteAccountDialog from "./DeleteAccountDialog";

type ResetState = "idle" | "sending" | "sent";

const RESET_LABELS: Record<ResetState, string> = {
  idle: "Send link",
  sending: "Sending...",
  sent: "Sent",
};

const AccountSection = ({ user, onLogout }: { user: User; onLogout: () => void }) => {
  const [reset, setReset] = useState<ResetState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  // An account that only signs in with Google has no password to change
  const hasPassword = hasPasswordSignIn(user);

  const sendResetLink = async () => {
    if (!user.email) return;
    setReset("sending");
    setError(null);
    try {
      await sendPasswordResetEmail(auth, user.email);
      setReset("sent");
    } catch (err) {
      console.error("Error sending the password reset link:", err);
      setReset("idle");
      setError(getAuthErrorMessage(err, "Couldn't send the link. Please try again."));
    }
  };

  return (
    <SettingsSection id="account" title="Account" error={error}>
      {hasPassword && (
        <SettingsRow
          label="Password"
          description={
            <span role="status">
              {reset === "sent"
                ? `Link sent to ${user.email}. It can take a minute to arrive.`
                : "We'll email you a link to set a new one"}
            </span>
          }
        >
          <Button
            type="button"
            variant="secondary"
            onClick={sendResetLink}
            disabled={reset !== "idle"}
          >
            {RESET_LABELS[reset]}
          </Button>
        </SettingsRow>
      )}
      <SettingsRow label="Log out" description="On this device">
        <Button type="button" variant="secondary" onClick={onLogout}>
          Log out
        </Button>
      </SettingsRow>
      <SettingsRow
        label="Delete account"
        description="Your semesters, courses, marks and notes, and the account itself"
      >
        <Button type="button" variant="destructive" onClick={() => setDeleteOpen(true)}>
          Delete account
        </Button>
      </SettingsRow>
      {deleteOpen && (
        <DeleteAccountDialog user={user} isOpen onClose={() => setDeleteOpen(false)} />
      )}
    </SettingsSection>
  );
};

export default AccountSection;
