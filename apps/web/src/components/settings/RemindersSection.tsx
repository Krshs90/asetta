import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import {
  isPresetTiming,
  parseCustomDays,
  PRESET_TIMINGS,
  timingLabel,
} from "../../utils/reminderTiming";
import { isValidEmail } from "../../utils/validation";
import type { NotificationSettings } from "../../utils/userDoc";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Input } from "../ui/input";
import NumberField from "../ui/NumberField";
import SettingsRow from "./SettingsRow";
import SettingsSection from "./SettingsSection";
import ToggleRow from "./ToggleRow";

interface RemindersSectionProps {
  /** The saved settings, live. Every one but the address applies as soon as it changes. */
  settings: NotificationSettings;
  onApply: (change: Partial<NotificationSettings>) => void;
  /** The address as typed; it saves with the page's other text fields. */
  email: string;
  onEmailChange: (email: string) => void;
  /** Whether the address is confirmed, and where reminders go until it is. */
  emailStatus: ReactNode;
  error: string | null;
}

const RemindersSection = ({
  settings,
  onApply,
  email,
  onEmailChange,
  emailStatus,
  error,
}: RemindersSectionProps) => {
  const days = settings.notificationDaysBefore;
  const [choseCustom, setChoseCustom] = useState(false);
  const isCustom = choseCustom || !isPresetTiming(days);
  const [typedDays, setTypedDays] = useState<number | null>(null);
  // Not while the address is still being typed, when it is invalid until its last letters
  const [leftEmail, setLeftEmail] = useState(false);
  const emailIsInvalid = email !== "" && !isValidEmail(email);
  const showEmailError = leftEmail && emailIsInvalid;

  return (
    <SettingsSection id="reminders" title="Email reminders" error={error}>
      <ToggleRow
        label="Remind me by email"
        description="One email before each assessment is due"
        checked={settings.emailNotifications}
        onCheckedChange={(checked) => onApply({ emailNotifications: checked })}
      />

      {settings.emailNotifications && (
        <>
          <SettingsRow
            label="Send to"
            htmlFor="email"
            description="Check spam if a reminder doesn't show up"
            wide
            below={
              showEmailError ? (
                <p id="email-error" className="text-body text-destructive">
                  Enter a valid email address.
                </p>
              ) : (
                !emailIsInvalid && emailStatus
              )
            }
          >
            <Input
              type="email"
              id="email"
              autoComplete="email"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              onFocus={() => setLeftEmail(false)}
              onBlur={() => setLeftEmail(true)}
              placeholder="you@example.com"
              aria-invalid={showEmailError}
              aria-describedby={showEmailError ? "email-error" : undefined}
            />
          </SettingsRow>

          <SettingsRow
            label="When"
            labelId="timing-label"
            description="Reminders go out at about 9:30 AM in your time zone"
            descriptionId="timing-hint"
            wide
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="secondary"
                  className="h-11 w-full justify-between px-4"
                  aria-labelledby="timing-label timing-value"
                  aria-describedby="timing-hint"
                >
                  <span id="timing-value" className="truncate">
                    {isCustom ? "Custom" : timingLabel(days)}
                  </span>
                  <ChevronDown className="text-muted-foreground" aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-[var(--radix-dropdown-menu-trigger-width)]"
              >
                {PRESET_TIMINGS.map((preset) => (
                  <DropdownMenuItem
                    key={preset}
                    data-selected={!isCustom && preset === days}
                    onSelect={() => {
                      setChoseCustom(false);
                      onApply({ notificationDaysBefore: preset });
                    }}
                  >
                    {timingLabel(preset)}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem data-selected={isCustom} onSelect={() => setChoseCustom(true)}>
                  Custom
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SettingsRow>

          {isCustom && (
            <SettingsRow
              label="Days before the due date"
              htmlFor="custom-days"
              description="Choose between 1 and 30 days"
            >
              <NumberField
                id="custom-days"
                value={typedDays ?? days}
                onRawChange={(raw) => setTypedDays(parseCustomDays(raw))}
                onCommit={() => {
                  if (typedDays !== null && typedDays !== days) {
                    onApply({ notificationDaysBefore: typedDays });
                  }
                  setTypedDays(null);
                }}
                className="w-20 text-center tabular-nums"
              />
            </SettingsRow>
          )}

          <ToggleRow
            label="Include submitted work"
            description="Keep reminding me about assessments I've marked as submitted"
            checked={settings.notifySubmittedAssessments}
            onCheckedChange={(checked) => onApply({ notifySubmittedAssessments: checked })}
          />
        </>
      )}
    </SettingsSection>
  );
};

export default RemindersSection;
