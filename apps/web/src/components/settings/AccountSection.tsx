import { useState } from "react";
import { sendPasswordResetEmail, type User } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { getAuthErrorMessage } from "../../utils/authErrors";
import { Button } from "../ui/button";
import SettingsRow from "./SettingsRow";
import SettingsSection from "./SettingsSection";

type ResetState = "idle" | "sending" | "sent";

const RESET_LABELS: Record<ResetState, string> = {
  idle: "Send link",
  sending: "Sending...",
  sent: "Sent",
};

const AccountSection = ({ user, onLogout }: { user: User; onLogout: () => void }) => {
  const [reset, setReset] = useState<ResetState>("idle");
  const [error, setError] = useState<string | null>(null);
  // An account that only signs in with Google has no password to change
  const hasPassword = user.providerData.some(({ providerId }) => providerId === "password");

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
    </SettingsSection>
  );
};

export default AccountSection;
