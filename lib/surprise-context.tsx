"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { FlowerExtra, TrackExtra } from "@/lib/extras";

/** Data of one shared surprise: /<username>/<slug> */
export interface SurpriseData {
  username: string;
  slug: string;
  recipientName: string;
  senderName: string | null;
  leftPhoto: string; // sender photo ("Your photo"): BOTTOM frame on the lock screen
  rightPhoto: string; // receiver photo: TOP frame on the lock screen
  codeLength: number;
  hint: string | null;
  /** null = use the default letter */
  letterParagraphs: string[] | null;
  senderGender: "male" | "female" | null;
  receiverGender: "male" | "female" | null;
  /** null = use the default flower notes */
  flowers: FlowerExtra[] | null;
  /** null = use the default initial song */
  bgSongUrl: string | null;
  /** null = use the default playlist */
  tracks: TrackExtra[] | null;
}

const SurpriseContext = createContext<SurpriseData | null>(null);

/** Must be a real component (not Context.Provider) so Server Components can render it. */
export function SurpriseProvider({ value, children }: { value: SurpriseData; children: ReactNode }) {
  return <SurpriseContext.Provider value={value}>{children}</SurpriseContext.Provider>;
}

/** null when the app runs as the static /demo */
export const useSurprise = () => useContext(SurpriseContext);
