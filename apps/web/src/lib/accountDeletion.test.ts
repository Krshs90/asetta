import { describe, expect, it } from "vitest";
import {
  RECENT_SIGN_IN_MS,
  idPrefixRange,
  isRecentSignIn,
  singleAccountDocPaths,
} from "./accountDeletion";

// Absolute instants: the same moment in both zone runs
const NOW = new Date(Date.UTC(2026, 11, 21, 15, 0, 0));
/** A token's `auth_time`: seconds since the epoch, `msAgo` before NOW. */
const authTime = (msAgo: number) => Math.floor((NOW.getTime() - msAgo) / 1000);

describe("isRecentSignIn", () => {
  it("accepts a sign-in a moment ago", () => {
    expect(isRecentSignIn(authTime(30_000), NOW)).toBe(true);
  });

  it("accepts a sign-in right at the limit", () => {
    expect(isRecentSignIn(authTime(RECENT_SIGN_IN_MS), NOW)).toBe(true);
  });

  it("refuses a sign-in past the limit", () => {
    expect(isRecentSignIn(authTime(RECENT_SIGN_IN_MS + 1000), NOW)).toBe(false);
  });

  it("refuses a sign-in from yesterday", () => {
    expect(isRecentSignIn(authTime(24 * 60 * 60 * 1000), NOW)).toBe(false);
  });

  it("accepts a sign-in a little in the future, from clock skew", () => {
    expect(isRecentSignIn(authTime(-20_000), NOW)).toBe(true);
  });

  it("refuses a token without a usable sign-in time", () => {
    expect(isRecentSignIn(Number.NaN, NOW)).toBe(false);
  });
});

describe("singleAccountDocPaths", () => {
  it("lists the server-only docs keyed by the uid alone", () => {
    expect(singleAccountDocPaths("u1")).toEqual(["welcomeEmails/u1", "emailVerifications/u1"]);
  });
});

describe("idPrefixRange", () => {
  const inRange = (id: string) => {
    const { start, end } = idPrefixRange("abc");
    return id >= start && id < end;
  };

  it("covers the uid's records: upload counts and reminder records", () => {
    expect(inRange("abc_2026-12-21")).toBe(true);
    expect(inRange("abc_assessment1_2026-12-20")).toBe(true);
  });

  it("leaves out another account whose uid starts the same", () => {
    expect(inRange("abcd_2026-12-21")).toBe(false);
    expect(inRange("ab_2026-12-21")).toBe(false);
  });

  it("leaves out a doc named for the uid with nothing after it", () => {
    expect(inRange("abc")).toBe(false);
  });
});
