import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { localEnv } from "./local-env.mjs";

const emulators = {
  GCLOUD_PROJECT: "demo-asetta",
  FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
  FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
};

const documented = [
  ...readFileSync(new URL("../.env.example", import.meta.url), "utf8").matchAll(/^([A-Z_]+)=/gm),
].map(([, name]) => name);

describe("localEnv", () => {
  it("sets every variable a real .env.local could hold, except the Gemini key", () => {
    expect(documented).toContain("FIREBASE_SERVICE_ACCOUNT");
    const real = Object.fromEntries(documented.map((name) => [name, `real-${name}`]));
    const env: Record<string, string | undefined> = localEnv({ ...real, ...emulators });
    expect(documented.filter((name) => env[name] === `real-${name}`)).toEqual(["GEMINI_API_KEY"]);
    // Next fills in a variable that isn't set at all, so each must be there, if only as ""
    expect(documented.filter((name) => env[name] === undefined)).toEqual([]);
  });

  it("refuses to run without both emulators", () => {
    expect(() => localEnv({ ...emulators, FIRESTORE_EMULATOR_HOST: undefined })).toThrow();
    expect(() => localEnv({ ...emulators, FIREBASE_AUTH_EMULATOR_HOST: "" })).toThrow();
  });

  it("refuses a project that could be real", () => {
    expect(() => localEnv({ ...emulators, GCLOUD_PROJECT: "asetta-me" })).toThrow();
    expect(() => localEnv({ ...emulators, GCLOUD_PROJECT: undefined })).toThrow();
  });
});
