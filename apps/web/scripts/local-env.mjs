export const APP_PORT = 3000;

/**
 * The app's environment on the emulators, from the one `firebase emulators:exec` sets.
 *
 * Next never replaces a variable that is already set, even to an empty string, so these win over
 * `.env.local`, whose values may be a real project's. Every variable in `.env.example` is set here
 * except GEMINI_API_KEY: with a key, uploads use Gemini; without one, the regex fallback.
 */
export function localEnv(env) {
  const project = env.GCLOUD_PROJECT;
  if (!env.FIREBASE_AUTH_EMULATOR_HOST || !env.FIRESTORE_EMULATOR_HOST) {
    throw new Error("The Firebase emulators aren't running. Start this with `npm run dev:local`.");
  }
  // A `demo-` project can't reach a real one, even if an emulator is missing
  if (!project?.startsWith("demo-")) {
    throw new Error(`Expected a "demo-" Firebase project, got "${project}".`);
  }
  return {
    ...env,
    NEXT_PUBLIC_FIREBASE_API_KEY: "local",
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: `${project}.firebaseapp.com`,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: project,
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: `${project}.appspot.com`,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "0",
    NEXT_PUBLIC_FIREBASE_APP_ID: "local",
    NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST: env.FIREBASE_AUTH_EMULATOR_HOST,
    NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST: env.FIRESTORE_EMULATOR_HOST,
    NEXT_PUBLIC_APP_URL: `http://localhost:${APP_PORT}`,
    FIREBASE_SERVICE_ACCOUNT: "",
    EMAIL_USER: "",
    EMAIL_APP_PASSWORD: "",
    CRON_SECRET: "local",
  };
}
