// Runs inside `firebase emulators:exec` (`npm run dev:local`): adds the sample student to the
// emulators, then starts the app against them. The emulators stop when this exits.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { APP_PORT, localEnv } from "./local-env.mjs";
import { SAMPLE_LOGIN, sampleDocs } from "./sample-student.mjs";

const env = localEnv(process.env);

// Next would move to another port, and the links in the printed emails would go nowhere
await new Promise((resolve, reject) => {
  const probe = createServer().once("error", reject);
  probe.listen(APP_PORT, () => probe.close(resolve));
}).catch(() => {
  console.error(`Port ${APP_PORT} is in use. Stop what is running there, then try again.`);
  process.exit(1);
});

const app = initializeApp({ projectId: env.GCLOUD_PROJECT });
const { uid } = await getAuth(app).createUser({
  ...SAMPLE_LOGIN,
  displayName: "Sam",
  emailVerified: true,
});
const db = getFirestore(app);
const batch = db.batch();
const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
for (const { path, data } of sampleDocs(new Date(), timeZone)) {
  batch.set(db.doc(["users", uid, path].filter(Boolean).join("/")), data);
}
await batch.commit();

console.log(`
  Asetta is starting on http://localhost:${APP_PORT} with sample data.

  Sign in with  ${SAMPLE_LOGIN.email}  /  ${SAMPLE_LOGIN.password}

  Emails are printed here, not sent. Everything resets when you stop (Ctrl+C).
`);

const next = spawn(
  process.execPath,
  [
    createRequire(import.meta.url).resolve("next/dist/bin/next"),
    "dev",
    "--turbopack",
    "--port",
    String(APP_PORT),
  ],
  { env, stdio: "inherit" },
);
// Ctrl+C reaches Next too: wait for it, so the emulators stop after the app
process.on("SIGINT", () => {});
process.on("SIGTERM", () => next.kill("SIGTERM"));
next.on("exit", async (code) => {
  // firebase-tools stops the `java` it started. With Oracle's Java on Windows that is only a
  // launcher, and the emulator behind it would keep the port, so ask the emulator itself first.
  await fetch(`http://${env.FIRESTORE_EMULATOR_HOST}/shutdown`, { method: "POST" }).catch(() => {});
  process.exit(code ?? 0);
});
