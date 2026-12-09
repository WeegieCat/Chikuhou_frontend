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
import { onSnapshot, runTransaction, setDoc } from "firebase/firestore";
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

import { readPendingTransfer, writePendingTransfer } from "./pending-transfer";

type Transfer = { uid: string; seed: Preferences; saving: boolean };

type AccountState = {
  user: User;
  preferences?: Preferences;
  loading: boolean;
  failed: boolean;
};

export function useSettings() {
  const guest = readGuest(
    useSyncExternalStore(subscribeGuest, guestSnapshot, () => null),
  );
  const [account, setAccount] = useState<AccountState>();
  const [transfer, setTransfer] = useState<Transfer>();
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
        const seed = user && readPendingTransfer(user.uid);
        setTransfer((previous) =>
          previous && previous.uid === user?.uid
            ? previous
            : user && seed
              ? { uid: user.uid, seed, saving: false }
              : undefined,
        );
        setAccount(user ? { user, loading: true, failed: false } : undefined);
        if (!user) return;
        stopSettings = onSnapshot(
          settingsDocument(user.uid),
          (snapshot) => {
            setAccount((state) =>
              state?.user.uid === user.uid
                ? {
                    user,
                    preferences: snapshot.exists()
                      ? parsePreferences(snapshot.data())
                      : undefined,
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

  const pending =
    account && transfer?.uid === account.user.uid ? transfer : undefined;
  const preferences = account
    ? (account.preferences ?? pending?.seed ?? defaults)
    : guest;

  async function transferSettings(uid: string, seed: Preferences) {
    const { auth, db } = firebaseClient();
    if (auth.currentUser?.uid !== uid) return;

    setTransfer({ uid, seed, saving: true });
    try {
      const reference = settingsDocument(uid);
      await runTransaction(db, async (transaction) => {
        const saved = (await transaction.get(reference)).data();
        if (auth.currentUser?.uid !== uid) throw new Error("Account changed");
        const missing: Partial<Preferences> = {};
        if (saved?.language === undefined) missing.language = seed.language;
        if (saved?.status === undefined) missing.status = seed.status;
        if (Object.keys(missing).length > 0) {
          transaction.set(reference, missing, { merge: true });
        }
      });
      writePendingTransfer(uid, undefined);
      setTransfer((current) => (current?.uid === uid ? undefined : current));
    } catch {
      setTransfer((current) =>
        current?.uid === uid ? { ...current, saving: false } : current,
      );
    }
  }

  async function retryTransfer() {
    if (pending && !pending.saving)
      await transferSettings(pending.uid, pending.seed);
  }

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
    writePendingTransfer(user.uid, seed);
    const [, profile] = await Promise.allSettled([
      transferSettings(user.uid, seed),
      updateProfile(user, { displayName: name }),
    ]);
    return { profileFailed: profile.status === "rejected" };
  }

  async function logout() {
    await signOut(firebaseClient().auth);
  }

  return {
    account,
    preferences,
    authReady,
    change,
    login,
    register,
    logout,
    pending,
    retryTransfer,
  };
}
