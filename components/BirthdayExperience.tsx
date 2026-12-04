"use client";

import { useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BirthdayView, toPlayerConfig } from "@/lib/birthday";
import { startReply } from "@/lib/reply";

/**
 * Plays the Birthday letter template. The experience lives in /bday-player (its own page, so its
 * styles never clash with the app). This component only feeds it the data, checks the lock code on
 * the server and starts the Reply flow.
 */
export default function BirthdayExperience({ view }: { view: BirthdayView }) {
  const router = useRouter();
  const frame = useRef<HTMLIFrameElement>(null);
  const config = useMemo(() => toPlayerConfig(view), [view]);

  useEffect(() => {
    const onMessage = async (e: MessageEvent) => {
      const win = frame.current?.contentWindow;
      if (!win || e.source !== win || e.origin !== window.location.origin) return;
      const msg = e.data as { type?: string; id?: string; code?: string } | null;
      if (!msg || typeof msg.type !== "string") return;

      if (msg.type === "bdy-ready") {
        win.postMessage({ type: "bdy-config", config }, window.location.origin);
      } else if (msg.type === "bdy-verify") {
        const { data } = await createClient().rpc("verify_surprise", {
          p_username: view.username,
          p_slug: view.slug,
          p_code: String(msg.code ?? ""),
        });
        win.postMessage({ type: "bdy-verify-result", id: msg.id, ok: data === true }, window.location.origin);
      } else if (msg.type === "bdy-reply") {
        // receiver taps Reply: sign in, make their own surprise, share the link
        startReply({ name: view.senderName || view.username, gender: view.senderGender, from: view.recipientName });
        router.push("/login");
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [config, router, view]);

  return (
    <iframe
      ref={frame}
      src="/bday-player/player.html"
      title={`Birthday surprise for ${view.recipientName}`}
      allow="autoplay; fullscreen"
      className="fixed inset-0 h-full w-full border-0"
    />
  );
}
