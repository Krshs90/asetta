import { doc, getFirestore, initializeFirestore, DocumentReference } from "firebase/firestore";
import { app } from "./firebase";

// Kept apart from lib/firebase.ts so Firestore loads only with the pages and chunks that read
// account data; nothing in _app's import graph may import it.
//
// Only `npm run dev:local` sets the emulator host, and the NODE_ENV check drops it from every build.
// `initializeFirestore` returns the same instance when a hot reload runs this again, where
// `connectFirestoreEmulator` would throw.
const emulatorHost =
  process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST;
export const db = emulatorHost
  ? initializeFirestore(app, { host: emulatorHost, ssl: false })
  : getFirestore(app);

export const getUserDocRef = (userId: string): DocumentReference => doc(db, "users", userId);
