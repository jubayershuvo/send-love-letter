"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { startReply } from "@/lib/reply";
import type { Template } from "@/lib/birthday";

/**
 * Plays a template that lives in its own page under /public (an iframe, so its styles never clash
 * with the app). This component feeds it the data, checks the lock code on the server and starts the
 * Reply flow. Used by the Birthday letter and the Flower gift.
 */
export default function PlayerFrame({
  src,
  title,
  config,
  username,
  slug,
  template,
  reply,
}: {
  src: string;
  title: string;
  /** plain object sent to the player */
  config: unknown;
  username: string;
  slug: string;
  /** the same path can exist in several templates, so the code check names the template too */
  template: Template;
  /** who the Reply flow is for: the sender, signed by the receiver */
  reply: { name: string; gender: "male" | "female" | null; from: string };
}) {
  const router = useRouter();
  const frame = useRef<HTMLIFrameElement>(null);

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
          p_username: username,
          p_slug: slug,
          p_code: String(msg.code ?? ""),
          p_template: template,
        });
        win.postMessage({ type: "bdy-verify-result", id: msg.id, ok: data === true }, window.location.origin);
      } else if (msg.type === "bdy-reply") {
        // receiver taps Reply: sign in, make their own surprise, share the link
        startReply(reply);
        router.push("/login");
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [config, router, username, slug, template, reply]);

  return (
    <iframe
      ref={frame}
      src={src}
      title={title}
      allow="autoplay; fullscreen"
      className="fixed inset-0 h-full w-full border-0"
    />
  );
}
