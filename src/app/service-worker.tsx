"use client";

import { useEffect } from "react";

export function ServiceWorker() {
  useEffect(() => {
    // Development builds change constantly, so only the exported app caches.
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // The app works without the cache.
    });
  }, []);
  return null;
}
