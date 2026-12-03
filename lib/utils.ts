import confetti from "canvas-confetti";

export type Screen = "lock" | "hub" | "bouquet" | "music" | "letter";

export const SCREENS: Screen[] = ["lock", "hub", "bouquet", "music", "letter"];
export const STORAGE_KEY = "love_website_screen";

/** Scroll the window (and the document roots) back to the top instantly. */
export function scrollToTop(): void {
  if (typeof window === "undefined") return;
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  if (document.documentElement) document.documentElement.scrollTop = 0;
  if (document.body) document.body.scrollTop = 0;
}

/** Format seconds as m:ss. */
export function formatTime(seconds: number): string {
  if (Number.isNaN(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

/** Confetti presets used across the app. */
export const fireConfetti = {
  unlock: () =>
    confetti({
      particleCount: 100,
      spread: 80,
      origin: { y: 0.6 },
      colors: ["#FF69B4", "#FFB6C1", "#FF1493", "#FFF0F5", "#FF85A1"],
    }),
  noteOpened: () =>
    confetti({
      particleCount: 35,
      spread: 60,
      origin: { y: 0.65 },
      colors: ["#FF69B4", "#FFB6C1", "#FFC0CB", "#FF1493"],
    }),
  allNotesOpened: () =>
    confetti({
      particleCount: 100,
      spread: 90,
      origin: { y: 0.6 },
      colors: ["#FF69B4", "#FFB6C1", "#FFC0CB", "#FF1493", "#FFD700", "#FF85A1"],
    }),
  envelopeOpened: () =>
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.5 },
      colors: ["#FF6B8B", "#FF85A2", "#FFD700", "#FFFFFF"],
    }),
  waxSeal: () =>
    confetti({
      particleCount: 50,
      spread: 70,
      origin: { y: 0.28, x: 0.5 },
      colors: ["#8B0000", "#B22222", "#D4AF37", "#FFD700", "#FFFFFF", "#FF6B8B"],
    }),
};
