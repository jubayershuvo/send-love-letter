"use client";

import { useMemo } from "react";
import PlayerFrame from "@/components/PlayerFrame";
import { BirthdayView, toPlayerConfig } from "@/lib/birthday";

/** Plays the Birthday letter template (/bday-player). */
export default function BirthdayExperience({ view }: { view: BirthdayView }) {
  const config = useMemo(() => toPlayerConfig(view), [view]);
  const reply = useMemo(
    () => ({ name: view.senderName || view.username, gender: view.senderGender, from: view.recipientName }),
    [view],
  );
  return (
    <PlayerFrame
      src="/bday-player/player.html"
      title={`Birthday surprise for ${view.recipientName}`}
      config={config}
      username={view.username}
      slug={view.slug}
      template="birthday"
      reply={reply}
    />
  );
}
