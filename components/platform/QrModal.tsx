"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Download, Share2, X } from "lucide-react";
import { renderLoveCard } from "@/lib/qr";
import { SITE } from "@/data/site";
import { BTN, BTN_LIGHT } from "./ui";

interface Props {
  url: string;
  recipient: string;
  slug: string;
  onClose: () => void;
}

/** Pop-up with a love-styled QR card the user can download, copy or share. */
export default function QrModal({ url, recipient, slug, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (canvasRef.current) {
      renderLoveCard(canvasRef.current, { url, recipient, siteName: SITE.name }).then(() => {
        if (!cancelled) setReady(true);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [url, recipient]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const toBlob = () =>
    new Promise<Blob | null>((resolve) => canvasRef.current?.toBlob((b) => resolve(b), "image/png") ?? resolve(null));

  const download = async () => {
    const blob = await toBlob();
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `love-qr-${slug}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const share = async () => {
    const title = `A surprise for ${recipient}`;
    try {
      const blob = await toBlob();
      if (blob) {
        const file = new File([blob], `love-qr-${slug}.png`, { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title, url });
          return;
        }
      }
      await navigator.share({ title, url });
    } catch {
      /* cancelled */
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-pink-900/40 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Share with QR code"
    >
      <div
        className="relative my-6 w-full max-w-md rounded-[2rem] border-2 border-white/90 bg-white/90 p-5 shadow-[0_20px_50px_rgba(244,114,182,0.3)] backdrop-blur-xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-pink-100 text-pink-600 hover:bg-pink-200"
        >
          <X size={18} />
        </button>

        <h2 className="pr-10 font-handwriting text-3xl font-bold text-pink-800">Share with QR 💕</h2>
        <p className="mt-1 text-sm text-pink-600">Print it, post it or send it. Scanning opens the surprise.</p>

        <div className="relative mt-4 overflow-hidden rounded-3xl border-2 border-pink-100 bg-pink-50">
          <canvas ref={canvasRef} className={`block h-auto w-full transition-opacity ${ready ? "opacity-100" : "opacity-0"}`} />
          {!ready && (
            <div className="absolute inset-0 flex items-center justify-center text-pink-400">
              <span className="animate-float text-4xl">💖</span>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={download} disabled={!ready} className={`${BTN} flex-1 !px-4 !py-2.5 text-sm`}>
            <Download size={16} /> Download
          </button>
          <button onClick={copyLink} className={`${BTN_LIGHT} flex-1 !py-2.5`}>
            <Copy size={16} /> {copied ? "Copied ✓" : "Copy link"}
          </button>
          {canShare && (
            <button onClick={share} disabled={!ready} className={`${BTN_LIGHT} flex-1 !py-2.5`}>
              <Share2 size={16} /> Share
            </button>
          )}
        </div>

        <p className="mt-3 text-center text-xs text-pink-500">
          The QR only holds your link. Send the secret code separately 🔒
        </p>
      </div>
    </div>
  );
}
