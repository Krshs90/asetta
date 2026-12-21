import type { UserProfile } from "../../utils/userDoc";
import Avatar from "../ui/Avatar";
import { Input } from "../ui/input";
import SettingsRow from "./SettingsRow";
import SettingsSection from "./SettingsSection";

interface ProfileSectionProps {
  /** The saved name, which the header shows too. */
  name: string;
  accountEmail: string | null;
  form: UserProfile;
  onChange: (field: keyof UserProfile, value: string) => void;
}

const ProfileSection = ({ name, accountEmail, form, onChange }: ProfileSectionProps) => (
  <SettingsSection id="profile" title="Profile">
    <div className="flex items-center gap-4 py-5">
      <Avatar size="lg" name={name || accountEmail || undefined} />
      <div className="min-w-0">
        <p className="truncate text-item text-foreground">{name || accountEmail}</p>
        {name && <p className="truncate text-body text-muted-foreground">{accountEmail}</p>}
      </div>
    </div>
    <SettingsRow label="Display name" htmlFor="displayName" wide>
      <Input
        id="displayName"
        type="text"
        autoComplete="name"
        value={form.displayName}
        maxLength={200}
        onChange={(e) => onChange("displayName", e.target.value)}
        placeholder="Your name"
      />
    </SettingsRow>
    <SettingsRow label="Institution" htmlFor="institution" wide>
      <Input
        id="institution"
        type="text"
        autoComplete="organization"
        value={form.institution}
        maxLength={200}
        onChange={(e) => onChange("institution", e.target.value)}
        placeholder="Your university or college"
      />
    </SettingsRow>
  </SettingsSection>
);

export default ProfileSection;
