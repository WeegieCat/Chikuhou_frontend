import { z } from "zod";

export const languages = ["ja", "en", "ko"] as const;
export const statuses = [
  "walker",
  "runner",
  "senior",
  "bike",
  "wheelchair",
  "stroller",
  "traveler",
] as const;

const preferencesSchema = z.object({
  language: z.enum(languages).catch("ja"),
  status: z.enum(statuses).catch("walker"),
});

export type Preferences = z.infer<typeof preferencesSchema>;
export const defaults: Preferences = { language: "ja", status: "walker" };

export function parsePreferences(raw: unknown): Preferences {
  return preferencesSchema.safeParse(raw).data ?? defaults;
}

const storageKey = "arukeru.guest-settings";
const changed = "arukeru.guest-settings-changed";
let memory: string | null = null;

export function guestSnapshot() {
  try {
    return window.localStorage.getItem(storageKey) ?? memory;
  } catch {
    return memory;
  }
}

export function readGuest(snapshot = guestSnapshot()): Preferences {
  try {
    return parsePreferences(JSON.parse(snapshot ?? "null"));
  } catch {
    return defaults;
  }
}

export function saveGuest(value: Preferences) {
  memory = JSON.stringify(value);
  try {
    window.localStorage.setItem(storageKey, memory);
  } catch {
    // Settings remain available in memory if browser storage is disabled.
  }
  window.dispatchEvent(new Event(changed));
}

export function subscribeGuest(notify: () => void) {
  window.addEventListener(changed, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(changed, notify);
    window.removeEventListener("storage", notify);
  };
}
