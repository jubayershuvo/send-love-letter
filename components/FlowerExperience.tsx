"use client";

import { useMemo } from "react";
import PlayerFrame from "@/components/PlayerFrame";
import { FlowerView, toFlowerConfig } from "@/lib/flower";

/** Plays the Flower gift template (/flower-player). */
export default function FlowerExperience({ view }: { view: FlowerView }) {
  const config = useMemo(() => toFlowerConfig(view), [view]);
  const reply = useMemo(
    () => ({ name: view.senderName || view.username, gender: view.senderGender, from: view.recipientName }),
    [view],
  );
  return (
    <PlayerFrame
      src="/flower-player/player.html"
      title={`A gift of flowers for ${view.recipientName}`}
      config={config}
      username={view.username}
      slug={view.slug}
      template="flower"
      reply={reply}
    />
  );
}
