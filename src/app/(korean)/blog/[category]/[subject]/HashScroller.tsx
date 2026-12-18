"use client";

import { useEffect } from "react";

export default function HashScroller() {
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    try {
      document.getElementById(decodeURIComponent(hash))?.scrollIntoView();
    } catch {
      // Ignore malformed URL fragments.
    }
  }, []);

  return null;
}
