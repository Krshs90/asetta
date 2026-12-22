import type { DocumentData } from "firebase/firestore";
import type { OnboardingUserData } from "../types/onboarding";
import { storedDate } from "./dateUtils";

/** Reads of the user doc (`users/{uid}`) and the rules for what sign-in and onboarding write. */

export interface OnboardingStatus {
  hasCompletedOnboarding: boolean;
  onboardingCompletedAt?: Date;
  isNewUser: boolean;
  needsOnboarding: boolean;
}

export interface DisplayPreferences {
  showDaysTillDue: boolean;
  showWeight: boolean;
  showNotes: boolean;
}

export const DEFAULT_DISPLAY_PREFERENCES: DisplayPreferences = {
  showDaysTillDue: true,
  showWeight: true,
  showNotes: true,
};

/** Why the signed-in user's doc couldn't be loaded: no connection, or anything else. */
export type UserDocError = "offline" | "failed";

/** Sorts a Firestore error: `unavailable` is the client being offline. */
export function userDocErrorKind(error: unknown): UserDocError {
  const code = typeof error === "object" && error !== null && "code" in error ? error.code : null;
  return code === "unavailable" ? "offline" : "failed";
}

/** Onboarding status from the user doc's data; `undefined` is a doc that doesn't exist yet. */
export function onboardingStatusFromUserDoc(data: DocumentData | undefined): OnboardingStatus {
  if (!data) {
    return {
      hasCompletedOnboarding: false,
      onboardingCompletedAt: undefined,
      isNewUser: true,
      needsOnboarding: true,
    };
  }

  const hasCompletedOnboarding = data.hasCompletedOnboarding ?? false;
  const onboardingCompletedAt = data.onboardingCompletedAt?.toDate();

  const isNewUser = !hasCompletedOnboarding && !onboardingCompletedAt;

  return {
    hasCompletedOnboarding,
    onboardingCompletedAt,
    isNewUser,
    needsOnboarding: !hasCompletedOnboarding,
  };
}

export function shouldRedirectToOnboarding(onboardingStatus: OnboardingStatus | null): boolean {
  if (!onboardingStatus) {
    return false;
  }

  return onboardingStatus.needsOnboarding;
}

/**
 * Where sign-in and sign-up go once the user doc is in: onboarding for an account that hasn't
 * finished it, else the dashboard. A doc that couldn't be read has no status and goes to the
 * dashboard too, which shows the error screen: never to onboarding over an account it
 * can't read.
 */
export function pathAfterAuth(onboardingStatus: OnboardingStatus | null): string {
  return shouldRedirectToOnboarding(onboardingStatus) ? "/onboarding" : "/dashboard";
}

/** Display preferences from the user doc's data, defaulting each one that isn't set. */
export function displayPreferencesFromUserDoc(data: DocumentData | undefined): DisplayPreferences {
  if (!data) return DEFAULT_DISPLAY_PREFERENCES;
  return {
    showDaysTillDue: data.showDaysTillDue ?? true,
    showWeight: data.showWeight ?? true,
    showNotes: data.showNotes ?? true,
  };
}

/** What the app shows of the account: the name in the greeting and the avatar, the institution. */
export interface UserProfile {
  displayName: string;
  institution: string;
}

export function profileFromUserDoc(data: DocumentData | undefined): UserProfile {
  return { displayName: data?.displayName || "", institution: data?.institution || "" };
}

/** The reminder choices Settings edits. */
export interface NotificationSettings {
  emailNotifications: boolean;
  notificationDaysBefore: number;
  email: string;
  notifySubmittedAssessments: boolean;
}

/**
 * Whether the student gets reminders. The reminder run needs both fields, and some older docs
 * have only the first, so a switch that read it alone would show reminders that never come.
 */
const remindersOn = (data: DocumentData | undefined): boolean =>
  data?.emailNotifications === true && data?.hasConsentedToNotifications === true;

export function notificationSettingsFromUserDoc(
  data: DocumentData | undefined,
): NotificationSettings {
  return {
    emailNotifications: remindersOn(data),
    notificationDaysBefore: data?.notificationDaysBefore ?? 1,
    email: data?.email || "",
    notifySubmittedAssessments: data?.notifySubmittedAssessments ?? true,
  };
}

/**
 * The notification address the student confirmed through its link. Only the server writes
 * it; reminders go to the chosen address once it matches this one (utils/notificationEmail.ts).
 */
export function verifiedEmailFromUserDoc(data: DocumentData | undefined): string | null {
  return typeof data?.verifiedEmail === "string" ? data.verifiedEmail : null;
}

const localDay = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

/**
 * The `lastLogin` a sign-in writes to an existing user doc, or null when it writes none: at most
 * once per local calendar day, so most page loads write nothing.
 */
export function lastLoginToWrite(stored: unknown, now: Date): Date | null {
  const last = storedDate(stored);
  const sameDay =
    last !== null && !Number.isNaN(last.getTime()) && localDay(last) === localDay(now);
  return sameDay ? null : now;
}

/**
 * The browser's zone when sign-in should save it on an existing user doc (missing or changed),
 * else null. Saving it also sets `nextReminderAt`, so the reminder cron reschedules.
 */
export function timeZoneToWrite(stored: unknown, browserZone: string | null): string | null {
  return browserZone && browserZone !== stored ? browserZone : null;
}

/** The profile and notification choices onboarding starts from: what the user doc holds. */
export function onboardingChoicesFromUserDoc(data: DocumentData | undefined): OnboardingUserData {
  return {
    institution: data?.institution || "",
    hasConsentedToNotifications: data?.hasConsentedToNotifications || false,
    emailNotifications: remindersOn(data),
    notificationDaysBefore: data?.notificationDaysBefore || 1,
    email: data?.email || "",
  };
}

/** The profile and notification choices finishing onboarding writes, each with its default. */
export function onboardingChoicesToWrite(userData: OnboardingUserData) {
  return {
    institution: userData.institution || "",
    hasConsentedToNotifications: userData.hasConsentedToNotifications || false,
    emailNotifications: userData.emailNotifications ?? false,
    notificationDaysBefore: userData.notificationDaysBefore || 1,
    email: userData.email || "",
  };
}
