import { useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import { useAuth } from "../../contexts/AuthContext";
import {
  saveDisplayPreference,
  saveNotificationSettings,
  saveProfile,
} from "../../hooks/userDocWrites";
import { SOURCE_URL } from "../../constants/links";
import { requestConfirmLink, type ConfirmLinkRequest } from "../../lib/notificationEmailClient";
import { formWithEdits, unsavedEdits } from "../../utils/formEdits";
import { notificationEmailStatus } from "../../utils/notificationEmail";
import type { DisplayPreferences, NotificationSettings } from "../../utils/userDoc";
import { isValidEmail } from "../../utils/validation";
import AccountSection from "./AccountSection";
import DisplaySection from "./DisplaySection";
import EmailConfirmationStatus from "./EmailConfirmationStatus";
import ProfileSection from "./ProfileSection";
import RemindersSection from "./RemindersSection";
import SaveBar from "./SaveBar";

const APPLY_ERROR = "Couldn't save that change. Please try again.";

/** The fields that are typed save together, from the bar; everything else applies at once. */
interface TextFields {
  displayName: string;
  institution: string;
  email: string;
}

interface UserSettingsProps {
  user: User;
  onLogout: () => void;
}

const UserSettings = ({ user, onLogout }: UserSettingsProps) => {
  const { verifiedEmail, profile, displayPreferences, notificationSettings: reminders } = useAuth();

  const [edits, setEdits] = useState<Partial<TextFields>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [displayError, setDisplayError] = useState<string | null>(null);
  const [remindersError, setRemindersError] = useState<string | null>(null);
  const [linkState, setLinkState] = useState<ConfirmLinkRequest | null>(null);
  const [linkSending, setLinkSending] = useState(false);

  const saved: TextFields = {
    // The name the header shows: a password sign-up has one on its doc and none in Auth
    displayName: profile.displayName || user.displayName || "",
    institution: profile.institution,
    email: reminders.email,
  };
  const form = formWithEdits(saved, edits);
  const changes = unsavedEdits(edits, saved);
  const profileChanged = "displayName" in changes || "institution" in changes;
  // With reminders off the address isn't on the page
  const emailChanged = reminders.emailNotifications && "email" in changes;

  // A chosen address gets reminders once confirmed; verifiedEmail is live from the user doc
  const emailStatus = notificationEmailStatus({
    email: form.email,
    verifiedEmail,
    accountEmail: user.email,
  });
  // The live doc shows a new address as soon as its save starts, before the server has it, and a
  // confirm link goes to what the server has
  const emailIsSaved =
    form.email.trim() === reminders.email.trim() && !(saving && "email" in edits);

  const setField = (field: keyof TextFields, value: string) => {
    setSaveError(null);
    setEdits((current) => ({ ...current, [field]: value }));
  };

  const sendConfirmLink = async () => {
    setLinkSending(true);
    setLinkState(await requestConfirmLink(user));
    setLinkSending(false);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || (!profileChanged && !emailChanged)) return;

    if (emailChanged && form.email && !isValidEmail(form.email)) {
      setSaveError("Enter a valid email address.");
      return;
    }

    setSaving(true);
    setSaveError(null);
    // A new address that isn't confirmed gets its link as soon as it is saved
    const needsLink = emailChanged && emailStatus === "unconfirmed" && !emailIsSaved;

    try {
      if (profileChanged) {
        await saveProfile(user, { displayName: form.displayName, institution: form.institution });
      }
      if (emailChanged) {
        await saveNotificationSettings(user.uid, { ...reminders, email: form.email });
        setLinkState(null);
      }
      setEdits((current) => unsavedEdits(current, form));
      if (needsLink) void sendConfirmLink();
    } catch (error) {
      console.error("Error saving settings:", error);
      setSaveError("Couldn't save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const applyDisplay = async (field: keyof DisplayPreferences, value: boolean) => {
    setDisplayError(null);
    try {
      await saveDisplayPreference(user.uid, field, value);
    } catch (error) {
      console.error("Error saving a display preference:", error);
      setDisplayError(APPLY_ERROR);
    }
  };

  const applyReminders = async (change: Partial<NotificationSettings>) => {
    setRemindersError(null);
    try {
      await saveNotificationSettings(user.uid, { ...reminders, ...change });
    } catch (error) {
      console.error("Error saving reminder settings:", error);
      setRemindersError(APPLY_ERROR);
    }
  };

  return (
    // noValidate: the page names a bad address itself, beside its field
    <form onSubmit={handleSave} noValidate>
      <div className="space-y-10">
        <ProfileSection
          name={saved.displayName}
          accountEmail={user.email}
          form={form}
          onChange={setField}
        />

        <DisplaySection
          prefs={displayPreferences}
          onPrefChange={applyDisplay}
          error={displayError}
        />
        <RemindersSection
          settings={reminders}
          onApply={applyReminders}
          email={form.email}
          onEmailChange={(email) => setField("email", email)}
          emailStatus={
            // The account's own address needs no confirming, so it has no status to show
            emailStatus !== null &&
            emailStatus !== "account" && (
              <EmailConfirmationStatus
                status={emailStatus}
                accountEmail={user.email}
                saved={emailIsSaved}
                linkState={linkState}
                sending={linkSending}
                onSendLink={sendConfirmLink}
              />
            )
          }
          error={remindersError}
        />

        <AccountSection user={user} onLogout={onLogout} />

        <p className="text-center text-body text-muted-foreground">
          Asetta is open source.{" "}
          <a
            href={SOURCE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            See the code on GitHub
          </a>
        </p>
      </div>

      {(profileChanged || emailChanged || saving) && (
        <SaveBar
          saving={saving}
          error={saveError}
          onDiscard={() => {
            setEdits({});
            setSaveError(null);
          }}
        />
      )}
    </form>
  );
};

export default UserSettings;
