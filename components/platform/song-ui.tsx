"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronUp, Pause, Play, X } from "lucide-react";
import Spinner from "./Spinner";
import type { LyricLine } from "@/data/config";
import { parseLyrics } from "@/lib/extras";

/** What the bottom preview card shows for the song that is playing. */
export interface PreviewMeta {
  title: string;
  artist?: string;
  cover?: string | null;
  lyrics?: LyricLine[];
  /** Fetched when `lyrics` is empty (used for the bundled default songs) */
  lyricsUrl?: string;
}

const fmt = (s: number) => {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${r < 10 ? "0" : ""}${r}`;
};

/**
 * One shared <audio> element + a bottom player card (cover, seek bar, synced lyrics).
 * Render `element` once in the page; call `toggle(key, src, meta)` from any play button.
 */
export function usePreview() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrls = useRef<Map<File, string>>(new Map());
  const fetchId = useRef(0);
  const [current, setCurrent] = useState<{ key: string; meta: PreviewMeta } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  /** key of the song that was clicked and is still buffering */
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [lyrics, setLyrics] = useState<LyricLine[]>([]);

  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      audioRef.current?.pause();
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  /** A saved URL, or one stable object URL per picked File. */
  const srcOf = (url: string | null, file: File | null) => {
    if (!file) return url;
    let u = objectUrls.current.get(file);
    if (!u) {
      u = URL.createObjectURL(file);
      objectUrls.current.set(file, u);
    }
    return u;
  };

  const toggle = (key: string, src: string | null, meta?: PreviewMeta) => {
    const a = audioRef.current;
    if (!a || !src) return;
    // same song: pause / resume
    if (current?.key === key) {
      if (a.paused) {
        setLoadingKey(key);
        a.play().catch(() => {
          setIsPlaying(false);
          setLoadingKey(null);
        });
      }
      else a.pause();
      return;
    }
    setLoadingKey(key);
    const m = meta ?? { title: "Preview" };
    const id = ++fetchId.current;
    a.src = src;
    a.currentTime = 0;
    setTime(0);
    setDuration(0);
    setCurrent({ key, meta: m });
    setLyrics(m.lyrics ?? []);
    if (m.lyricsUrl && !m.lyrics?.length) {
      fetch(m.lyricsUrl)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d && id === fetchId.current) setLyrics(parseLyrics(JSON.stringify(d)).lines);
        })
        .catch(() => {});
    }
    a.play().catch(() => {
      setIsPlaying(false);
      setLoadingKey(null);
    });
  };

  /** Stop and hide the bottom card. */
  const stop = () => {
    fetchId.current++;
    audioRef.current?.pause();
    setCurrent(null);
    setIsPlaying(false);
    setLoadingKey(null);
  };

  const seek = (t: number) => {
    if (audioRef.current) audioRef.current.currentTime = t;
    setTime(t);
  };

  const togglePlay = () => {
    const a = audioRef.current;
    if (!a || !current) return;
    if (a.paused) a.play().catch(() => setIsPlaying(false));
    else a.pause();
  };

  const element = (
    <>
      <audio
        ref={audioRef}
        onPlay={() => setIsPlaying(true)}
        onPlaying={() => setLoadingKey(null)}
        onPause={() => {
          setIsPlaying(false);
          setLoadingKey(null);
        }}
        onEnded={() => setIsPlaying(false)}
        onError={() => {
          setIsPlaying(false);
          setLoadingKey(null);
        }}
        onTimeUpdate={() => audioRef.current && setTime(audioRef.current.currentTime)}
        onLoadedMetadata={() => audioRef.current && setDuration(audioRef.current.duration || 0)}
      />
      {current &&
        typeof document !== "undefined" &&
        // Portal to <body>: a parent with backdrop-blur would otherwise trap "fixed" inside the page card.
        createPortal(
        <PreviewBar
          meta={current.meta}
          lyrics={lyrics}
          isPlaying={isPlaying}
          time={time}
          duration={duration}
          onToggle={togglePlay}
          onSeek={seek}
          onClose={stop}
        />,
        document.body,
      )}
    </>
  );

  return {
    /** key of the song that is playing right now (null when paused / nothing) */
    playing: isPlaying && current ? current.key : null,
    /** true while the bottom card is visible */
    /** key of the song that was clicked and is still loading */
    loadingKey,
    hasBar: !!current,
    toggle,
    stop,
    srcOf,
    element,
  };
}

export type Preview = ReturnType<typeof usePreview>;

function PreviewBar({
  meta,
  lyrics,
  isPlaying,
  time,
  duration,
  onToggle,
  onSeek,
  onClose,
}: {
  meta: PreviewMeta;
  lyrics: LyricLine[];
  isPlaying: boolean;
  time: number;
  duration: number;
  onToggle: () => void;
  onSeek: (t: number) => void;
  onClose: () => void;
}) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const lineRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const firstScroll = useRef(true);
  const idx = lyrics.reduce((acc, l, i) => (time >= l.time ? i : acc), -1);
  const progress = duration ? Math.min(100, (time / duration) * 100) : 0;
  const line = idx >= 0 ? lyrics[idx].text : "";

  // Keep the active line centred while the song plays (smooth, like Spotify).
  useEffect(() => {
    if (!open) {
      firstScroll.current = true;
      return;
    }
    const box = boxRef.current;
    const el = lineRefs.current[Math.max(idx, 0)];
    if (!box || !el) return;
    const top = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2;
    box.scrollTo({ top: Math.max(0, top), behavior: firstScroll.current ? "auto" : "smooth" });
    firstScroll.current = false;
  }, [idx, open, lyrics]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[70] flex justify-center px-2 pb-2 sm:px-4 md:bottom-0 md:pb-4">
      <div className="pointer-events-auto relative w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/95 text-white shadow-[0_10px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl">
        {/* ---- mini player row (always visible) ---- */}
        <div className="flex items-center gap-3 p-2.5 pb-3">
          {meta.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={meta.cover} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover shadow" />
          ) : (
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-pink-500/25 text-xl">🎵</span>
          )}

          <button type="button" onClick={() => setOpen((o) => !o)} className="min-w-0 flex-1 text-left cursor-pointer" title="Show lyrics">
            <p className="truncate text-sm font-bold leading-tight">{meta.title}</p>
            <p className="truncate text-xs leading-tight text-neutral-400">{meta.artist || "Preview"}</p>
            {!open && (
              <p className="mt-0.5 truncate text-[11px] leading-tight text-pink-300">
                {line ? `♪ ${line}` : lyrics.length ? (isPlaying ? "♪ ..." : "") : ""}
              </p>
            )}
          </button>

          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            title={open ? "Hide lyrics" : "Show lyrics"}
            className="shrink-0 rounded-full p-1.5 text-neutral-400 hover:bg-white/10 cursor-pointer"
          >
            {open ? <ChevronDown className="h-5 w-5" /> : <ChevronUp className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={onToggle}
            title={isPlaying ? "Pause" : "Play"}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-neutral-900 shadow transition-transform active:scale-95 cursor-pointer"
          >
            {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
          </button>
          <button type="button" onClick={onClose} title="Close player" className="shrink-0 rounded-full p-1.5 text-neutral-400 hover:bg-white/10 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* ---- expanded: lyrics + seek ---- */}
        {open && (
          <div className="px-3 pb-4">
            {lyrics.length === 0 ? (
              <div className="flex h-44 items-center justify-center rounded-xl bg-gradient-to-b from-pink-600/40 to-pink-950/70 px-4 text-center">
                <p className="text-xs italic text-pink-100/70">No lyrics for this song</p>
              </div>
            ) : (
              <div
                ref={boxRef}
                className="relative h-44 overflow-y-auto rounded-xl bg-gradient-to-b from-pink-600/40 to-pink-950/70 px-4 py-[72px] text-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                style={{
                  WebkitMaskImage: "linear-gradient(to bottom, transparent 0, #000 28%, #000 72%, transparent 100%)",
                  maskImage: "linear-gradient(to bottom, transparent 0, #000 28%, #000 72%, transparent 100%)",
                }}
              >
                {lyrics.map((l, i) => {
                  const active = i === idx;
                  const dist = Math.abs(i - idx);
                  return (
                    <button
                      key={i}
                      type="button"
                      ref={(el) => {
                        lineRefs.current[i] = el;
                      }}
                      onClick={() => onSeek(l.time)}
                      title="Jump to this line"
                      className={`block w-full origin-center cursor-pointer px-1 py-1.5 text-center font-bold leading-snug transition-all duration-500 ${
                        active
                          ? "scale-105 text-xl text-white drop-shadow sm:text-2xl"
                          : i < idx
                            ? "text-base text-pink-100/35"
                            : dist <= 2
                              ? "text-base text-pink-100/60"
                              : "text-base text-pink-100/40"
                      }`}
                    >
                      {l.text}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="mt-3 flex items-center gap-2 font-mono text-[11px] text-neutral-400">
              <span className="w-9 text-right">{fmt(time)}</span>
              <input
                type="range"
                min={0}
                max={duration || 0}
                step={0.1}
                value={Math.min(time, duration || 0)}
                onChange={(e) => onSeek(parseFloat(e.target.value))}
                className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full accent-pink-500"
                style={{ background: `linear-gradient(to right, #ec4899 ${progress}%, #404040 ${progress}%)` }}
                aria-label="Seek"
              />
              <span className="w-9">{fmt(duration)}</span>
            </div>
          </div>
        )}

        {/* ---- thin Spotify-style progress line ---- */}
        {!open && (
          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10">
            <div className="h-full bg-pink-500 transition-[width] duration-200" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}

export function PlayBtn({ active, onClick, disabled, loading }: { active: boolean; onClick: () => void; disabled?: boolean; loading?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={active ? "Pause preview" : "Play preview"}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-500 text-white shadow disabled:opacity-40 cursor-pointer"
    >
      {loading ? <Spinner className="h-4 w-4" /> : active ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
    </button>
  );
}

/** Small pill button style. */
export const MINI =
  "inline-flex items-center gap-1 rounded-full border border-pink-200 bg-white px-3 py-1.5 text-xs font-semibold text-pink-700 cursor-pointer hover:bg-pink-50 disabled:opacity-40 disabled:cursor-default";

export const MINI_ON =
  "inline-flex items-center gap-1 rounded-full border border-pink-500 bg-pink-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer";
