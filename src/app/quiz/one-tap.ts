"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * One-tap answer variant (A/B test, DESIGN_SPEC_BLEU_NUIT.md §4 screen 4). OFF
 * by default. On when the build sets NEXT_PUBLIC_QUIZ_ONE_TAP=1, or when the
 * quiz is opened with ?tap=1; the URL choice is kept for the browser tab
 * (sessionStorage), so a reload or a ?reprendre link keeps the same variant.
 * ?tap=0 clears it. Client side only: the variant is recorded nowhere on the
 * server (no column exists for it, and the spec says log nothing then).
 */
const KEY = "trajectoire.quiz.oneTap";
const BUILD_ON = process.env.NEXT_PUBLIC_QUIZ_ONE_TAP === "1";

function urlChoice(): "1" | "0" | null {
  const v = new URLSearchParams(window.location.search).get("tap");
  return v === "1" || v === "0" ? v : null;
}

function readOneTap(): boolean {
  if (BUILD_ON) return true;
  const fromUrl = urlChoice();
  if (fromUrl) return fromUrl === "1";
  try {
    return window.sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

const noSubscribe = () => () => {};

export function useOneTap(): boolean {
  const on = useSyncExternalStore(noSubscribe, readOneTap, () => BUILD_ON);
  // Keep a URL choice for the session (pages and reloads within this tab).
  useEffect(() => {
    const fromUrl = urlChoice();
    if (!fromUrl) return;
    try {
      if (fromUrl === "1") window.sessionStorage.setItem(KEY, "1");
      else window.sessionStorage.removeItem(KEY);
    } catch {
      // storage refused: the URL still sets the variant for this page view
    }
  }, []);
  return on;
}
