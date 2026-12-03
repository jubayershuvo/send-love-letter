"use client";

import { useEffect, useState } from "react";
import { config } from "@/data/config";

interface Heart {
  id: number;
  size: number;
  left: number;
  duration: number;
  delay: number;
  opacity: string;
}

const HEART_PATH =
  "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";

/** Decorative hearts floating up the screen. Randomised on the client only (no hydration mismatch). */
export default function FloatingHearts() {
  const count = config.settings.floatingHeartsCount || 16;
  const [hearts, setHearts] = useState<Heart[]>([]);

  useEffect(() => {
    setHearts(
      Array.from({ length: count }).map((_, i) => ({
        id: i,
        size: Math.floor(Math.random() * 18) + 14,
        left: Math.floor(Math.random() * 95),
        duration: Math.floor(Math.random() * 8) + 8,
        delay: Math.floor(Math.random() * 10),
        opacity: (Math.random() * 0.4 + 0.2).toFixed(2),
      })),
    );
  }, [count]);

  if (!config.settings.enableBackgroundParticles) return null;

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      {hearts.map((h) => (
        <span
          key={h.id}
          className="absolute animate-float text-pink-300"
          style={{
            left: `${h.left}%`,
            bottom: "-20px",
            opacity: h.opacity,
            animationDuration: `${h.duration}s`,
            animationDelay: `${h.delay}s`,
          }}
        >
          <svg
            width={h.size}
            height={h.size}
            viewBox="0 0 24 24"
            fill="currentColor"
            className="filter drop-shadow-sm"
          >
            <path d={HEART_PATH} />
          </svg>
        </span>
      ))}
    </div>
  );
}
