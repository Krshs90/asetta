import type { DisplayPreferences } from "../../utils/userDoc";
import AccentPicker from "./AccentPicker";
import SettingsRow from "./SettingsRow";
import SettingsSection from "./SettingsSection";
import ThemePicker from "./ThemePicker";
import ToggleRow from "./ToggleRow";

const TOGGLES: { field: keyof DisplayPreferences; label: string; description: string }[] = [
  {
    field: "showStatsBar",
    label: "Statistics",
    description: "Totals and progress above every tab",
  },
  {
    field: "showDaysTillDue",
    label: "Days until due",
    description: "A countdown with each due date",
  },
  {
    field: "showWeight",
    label: "Weight",
    description: "How much each assessment counts for",
  },
  {
    field: "showNotes",
    label: "Notes",
    description: "Each assessment's note under it in the list",
  },
];

interface DisplaySectionProps {
  prefs: DisplayPreferences;
  onPrefChange: (field: keyof DisplayPreferences, value: boolean) => void;
  error: string | null;
}

const DisplaySection = ({ prefs, onPrefChange, error }: DisplaySectionProps) => (
  <SettingsSection title="Display" error={error}>
    <SettingsRow label="Theme" labelId="theme-label" wide>
      <ThemePicker labelledBy="theme-label" />
    </SettingsRow>
    <SettingsRow label="Color" labelId="accent-label" wide>
      <AccentPicker labelledBy="accent-label" />
    </SettingsRow>
    {TOGGLES.map(({ field, label, description }) => (
      <ToggleRow
        key={field}
        label={label}
        description={description}
        checked={prefs[field]}
        onCheckedChange={(value) => onPrefChange(field, value)}
      />
    ))}
  </SettingsSection>
);

export default DisplaySection;
