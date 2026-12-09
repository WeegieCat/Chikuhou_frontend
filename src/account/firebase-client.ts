import { getApp, getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import {
  connectFirestoreEmulator,
  doc,
  getFirestore,
} from "firebase/firestore";

const emulator = process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS === "1";
const projectId = emulator
  ? "demo-arukeru"
  : process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const apiKey = emulator
  ? "demo-arukeru-key"
  : process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const appId = emulator
  ? "1:1:web:demo"
  : process.env.NEXT_PUBLIC_FIREBASE_APP_ID;

export const firebaseConfigured = Boolean(projectId && apiKey && appId);

let client:
  | { auth: ReturnType<typeof getAuth>; db: ReturnType<typeof getFirestore> }
  | undefined;

export function firebaseClient() {
  if (client) return client;
  if (!firebaseConfigured)
    throw new Error("Firebase configuration unavailable");

  const name = emulator ? "arukeru-emulator" : "arukeru-web";
  const app = getApps().some((item) => item.name === name)
    ? getApp(name)
    : initializeApp(
        {
          projectId,
          apiKey,
          appId,
          authDomain: emulator
            ? "demo-arukeru.firebaseapp.com"
            : process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        },
        name,
      );
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (emulator) {
    connectAuthEmulator(auth, "http://127.0.0.1:9799", {
      disableWarnings: true,
    });
    connectFirestoreEmulator(db, "127.0.0.1", 8789);
  }
  client = { auth, db };
  return client;
}

export function settingsDocument(uid: string) {
  return doc(firebaseClient().db, "arukeruSettings", uid);
}
