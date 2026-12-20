import { useId } from "react";
import { Switch } from "../ui/switch";
import SettingsRow from "./SettingsRow";

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (value: boolean) => void;
}

/** A setting that is on or off, and applies the moment it is switched. */
const ToggleRow = ({ label, description, checked, onCheckedChange }: ToggleRowProps) => {
  const id = useId();

  return (
    <SettingsRow
      label={label}
      htmlFor={id}
      description={description}
      descriptionId={`${id}-description`}
    >
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-describedby={`${id}-description`}
      />
    </SettingsRow>
  );
};

export default ToggleRow;
