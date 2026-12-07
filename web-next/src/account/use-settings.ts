"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { onSnapshot, setDoc } from "firebase/firestore";
import {
  firebaseClient,
  firebaseConfigured,
  settingsDocument,
} from "./firebase-client";
import {
  defaults,
  guestSnapshot,
  parsePreferences,
  readGuest,
  saveGuest,
  subscribeGuest,
  type Preferences,
} from "./preferences";

type AccountState = {
  user: User;
  preferences: Preferences;
  loading: boolean;
  failed: boolean;
};

export function useSettings() {
  const guest = readGuest(
    useSyncExternalStore(subscribeGuest, guestSnapshot, () => null),
  );
  const [account, setAccount] = useState<AccountState>();
  const [authReady, setAuthReady] = useState(!firebaseConfigured);

  useEffect(() => {
    if (!firebaseConfigured) return;
    const { auth } = firebaseClient();
    let stopSettings: (() => void) | undefined;
    const stopAuth = onAuthStateChanged(
      auth,
      (user) => {
        stopSettings?.();
        stopSettings = undefined;
        setAuthReady(true);
        setAccount(
          user
            ? { user, preferences: defaults, loading: true, failed: false }
            : undefined,
        );
        if (!user) return;
        stopSettings = onSnapshot(
          settingsDocument(user.uid),
          (snapshot) => {
            setAccount((state) =>
              state?.user.uid === user.uid
                ? {
                    user,
                    preferences: parsePreferences(snapshot.data()),
                    loading: false,
                    failed: false,
                  }
                : state,
            );
          },
          () => {
            setAccount((state) =>
              state?.user.uid === user.uid
                ? { ...state, loading: false, failed: true }
                : state,
            );
          },
        );
      },
      () => setAuthReady(true),
    );
    return () => {
      stopAuth();
      stopSettings?.();
    };
  }, []);

  const preferences = account?.preferences ?? guest;

  async function change(patch: Partial<Preferences>) {
    if (account) {
      if (firebaseClient().auth.currentUser?.uid !== account.user.uid) return;
      await setDoc(settingsDocument(account.user.uid), patch, { merge: true });
    } else {
      saveGuest({ ...readGuest(), ...patch });
    }
  }

  async function login(email: string, password: string) {
    await signInWithEmailAndPassword(firebaseClient().auth, email, password);
  }

  async function register(email: string, password: string, name: string) {
    const seed = readGuest();
    const { user } = await createUserWithEmailAndPassword(
      firebaseClient().auth,
      email,
      password,
    );
    await Promise.all([
      updateProfile(user, { displayName: name }),
      setDoc(settingsDocument(user.uid), seed),
    ]);
  }

  async function logout() {
    await signOut(firebaseClient().auth);
  }

  return { account, preferences, authReady, change, login, register, logout };
}
