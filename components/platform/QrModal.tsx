
"use client";

import AsyncButton from "./AsyncButton";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, Download, Share2, X } from "lucide-react";
import { renderLoveCard } from "@/lib/qr";
import { SITE } from "@/data/site";
import type { Template } from "@/lib/birthday";

interface Props {
  url: string;
  recipient: string;
  slug: string;
  /** birthday letters get the cake style card */
  template?: Template | null;
  onClose: () => void;
}

export default function QrModal({
  url,
  recipient,
  slug,
  template,
  onClose,
}: Props) {
  const birthday = template === "birthday";
  const flower = template === "flower";
  const kind = birthday ? "birthday" : flower ? "flower" : "love";
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  // Mount portal on client
  useEffect(() => {
    setMounted(true);
  }, []);

  // Detect sharing support
  useEffect(() => {
    setCanShare(
      typeof navigator !== "undefined" &&
        typeof navigator.share === "function"
    );
  }, []);

  // Lock background scrolling and handle Escape
  useEffect(() => {
    if (!mounted) return;

    const previousOverflow = document.body.style.overflow;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mounted, onClose]);

  // Render QR card
  useEffect(() => {
    if (!mounted || !canvasRef.current) return;

    let cancelled = false;

    setReady(false);

    renderLoveCard(canvasRef.current, {
      url,
      recipient,
      siteName: SITE.name,
      theme: kind,
    })
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch((error) => {
        console.error("QR rendering failed:", error);
      });

    return () => {
      cancelled = true;
    };
  }, [mounted, url, recipient, kind]);

  // Convert canvas to PNG
  const toBlob = (): Promise<Blob | null> => {
    return new Promise((resolve) => {
      if (!canvasRef.current || !ready) {
        resolve(null);
        return;
      }

      canvasRef.current.toBlob(
        (blob) => resolve(blob),
        "image/png"
      );
    });
  };

  // Download QR image
  const download = async () => {
    const blob = await toBlob();
    if (!blob) return;

    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = objectUrl;
    anchor.download = `${kind}-qr-${slug}.png`;
    anchor.click();

    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  // Copy link
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch (error) {
      console.error("Clipboard error:", error);
    }
  };

  // Share QR image or link
  const share = async () => {
    const title = `A surprise for ${recipient}`;

    try {
      const blob = await toBlob();

      if (blob) {
        const file = new File(
          [blob],
          `${kind}-qr-${slug}.png`,
          { type: "image/png" }
        );

        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            files: [file],
            title,
            url,
          });

          onClose();
          return;
        }
      }

      await navigator.share({
        title,
        url,
      });

      onClose();
    } catch {
      // User cancelled sharing
    }
  };

  // Wait for client mount
  if (!mounted) return null;

  return createPortal(
    <div
      className="
        fixed inset-0 z-[99999]
        flex items-center justify-center
        overflow-hidden
        bg-pink-950/50
        p-2 sm:p-4 md:p-5
        backdrop-blur-md
      "
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Share with QR code"
    >
      {/* Modal */}
      <div
        className="
          relative
          flex flex-col
          h-[min(850px,calc(100dvh-32px))]
          w-[min(850px,calc(100vw-32px))]
          shrink-0
          overflow-hidden
          rounded-2xl sm:rounded-[2rem]
          border-2 border-white/90
          bg-white/95
          shadow-[0_25px_80px_rgba(244,114,182,0.35)]
          backdrop-blur-xl
        "
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header - Always visible */}
        <div className="
          relative shrink-0
          border-b border-pink-100
          px-4 py-4 pr-16
          sm:px-7 sm:py-6
        ">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="
              absolute right-3 top-3
              sm:right-5 sm:top-5
              flex h-10 w-10
              items-center justify-center
              rounded-full
              bg-pink-100 text-pink-600
              transition-all duration-200
              hover:rotate-90 hover:bg-pink-200
              active:scale-90
            "
          >
            <X size={21} />
          </button>

          <h2 className="
            font-handwriting
            text-2xl sm:text-3xl md:text-4xl
            font-bold text-pink-800
          ">
            Share with QR {birthday ? "🎂" : flower ? "🌸" : "💕"}
          </h2>

          <p className="mt-1 text-sm sm:text-base text-pink-600">
            Print it, post it or send it. Scanning opens the surprise.
          </p>
        </div>

        {/* Scrollable Body */}
        <div className="
          min-h-0 flex-1
          overflow-y-auto overscroll-contain
          p-3 sm:p-6 md:p-7
        ">
          {/* QR Preview */}
          <div className="
            relative mx-auto
            w-full max-w-[650px]
            overflow-hidden
            rounded-2xl sm:rounded-3xl
            border-2 border-pink-100
            bg-pink-50
          ">
            <canvas
              ref={canvasRef}
              className={`
                mx-auto block h-auto w-full
                transition-opacity duration-500
                ${ready ? "opacity-100" : "opacity-0"}
              `}
            />

            {!ready && (
              <div className="
                absolute inset-0
                flex items-center justify-center
              ">
                <span className="animate-float text-5xl">
                  {birthday ? "🎂" : flower ? "🌸" : "💖"}
                </span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="
            mx-auto mt-5
            grid w-full max-w-[650px]
            grid-cols-1
            gap-3
            sm:grid-cols-2
            md:grid-cols-3
          ">
            {/* Download */}
            <AsyncButton
              onClick={download}
              minMs={600}
              loading={!ready}
              className="
                flex min-h-12
                items-center justify-center gap-2
                rounded-full
                bg-key-pink
                px-5 py-3
                font-semibold text-white
                shadow-md shadow-pink-200
                transition
                hover:brightness-105
                active:scale-95
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              <Download size={18} />
              Download QR
            </AsyncButton>

            {/* Copy Link */}
            <AsyncButton
              onClick={copyLink}
              minMs={400}
              className="
                flex min-h-12
                items-center justify-center gap-2
                rounded-full
                border border-pink-200
                bg-white
                px-5 py-3
                font-semibold text-pink-700
                transition
                hover:bg-pink-50
                active:scale-95
              "
            >
              <Copy size={18} />
              {copied ? "Copied ✓" : "Copy link"}
            </AsyncButton>

            {/* Share */}
            {canShare && (
              <AsyncButton
                  onClick={share}
                minMs={400}
                loading={!ready}
                className="
                  flex min-h-12
                  items-center justify-center gap-2
                  rounded-full
                  border border-pink-200
                  bg-white
                  px-5 py-3
                  font-semibold text-pink-700
                  transition
                  hover:bg-pink-50
                  active:scale-95
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                <Share2 size={18} />
                Share
              </AsyncButton>
            )}
          </div>

          {/* Footer */}
          <p className="
            mx-auto mt-5
            max-w-[650px]
            text-center
            text-xs sm:text-sm
            leading-relaxed
            text-pink-500
          ">
            The QR only holds your link. Send the secret code separately 🔒
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}
