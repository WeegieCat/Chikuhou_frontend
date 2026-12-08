import { parsePreferences, type Preferences } from "./preferences";

const memory = new Map<string, Preferences>();

function storageKey(uid: string) {
  return `arukeru.pending-settings.${uid}`;
}

export function readPendingTransfer(uid: string): Preferences | undefined {
  try {
    const saved = window.localStorage.getItem(storageKey(uid));
    if (saved !== null) return parsePreferences(JSON.parse(saved));
  } catch {
    // The in-memory copy remains available if browser storage is unavailable.
  }
  return memory.get(uid);
}

export function writePendingTransfer(
  uid: string,
  seed: Preferences | undefined,
) {
  if (seed) memory.set(uid, seed);
  else memory.delete(uid);
  try {
    if (seed)
      window.localStorage.setItem(storageKey(uid), JSON.stringify(seed));
    else window.localStorage.removeItem(storageKey(uid));
  } catch {
    // The in-memory copy remains available if browser storage is unavailable.
  }
}
