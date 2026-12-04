"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { LibrarySong, dbMessage, rowToSong } from "@/lib/songs";
import AsyncButton from "./AsyncButton";
import { MINI, PlayBtn, Preview } from "./song-ui";

const PAGE = 20;

interface Props {
  preview: Preview;
  onClose: () => void;
  /** Called after a song was saved so the Saved list can refresh. */
  onSaved: () => void;
}

export default function MarketplaceModal({ preview, onClose, onSaved }: Props) {
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [songs, setSongs] = useState<LibrarySong[]>([]);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const reqId = useRef(0);

  const close = useCallback(() => {
    preview.stop();
    onClose();
  }, [preview, onClose]);

  // Portal needs the client. Also lock the page scroll behind the popup and close on Escape.
  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = useCallback(async (q: string, offset: number) => {
    const id = ++reqId.current;
    setLoading(true);
    setError("");
    const { data, error: err } = await createClient().rpc("list_marketplace_songs", {
      p_query: q,
      p_limit: PAGE,
      p_offset: offset,
    });
    if (id !== reqId.current) return; // a newer search replaced this one
    setLoading(false);
    if (err) return setError(dbMessage(err));
    const rows = ((data ?? []) as Record<string, unknown>[]).map(rowToSong);
    setSongs((prev) => (offset === 0 ? rows : [...prev, ...rows]));
    setMore(rows.length === PAGE);
  }, []);

  // search with a small debounce
  useEffect(() => {
    const t = setTimeout(() => load(query.trim(), 0), 300);
    return () => clearTimeout(t);
  }, [query, load]);

  const save = async (song: LibrarySong) => {
    setBusyId(song.id);
    setError("");
    const { error: err } = await createClient().rpc("save_marketplace_song", { p_song_id: song.id });
    setBusyId(null);
    if (err) return setError(dbMessage(err));
    setSongs((prev) => prev.map((s) => (s.id === song.id ? { ...s, alreadySaved: true } : s)));
    onSaved();
  };

  if (!mounted) return null;

  // Portal to <body>: the dashboard / form cards use backdrop-blur, which would otherwise trap
  // "fixed" popups inside the card and break the layout.
  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-pink-950/55 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={close}
      role="dialog"
      aria-modal="true"
      aria-label="Song marketplace"
    >
      <div
        className="flex h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[1.75rem] bg-[#FFFDFB] shadow-2xl sm:h-[min(640px,85dvh)] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* grab handle (phones) */}
        <div className="flex justify-center pt-2 sm:hidden">
          <span className="h-1.5 w-10 rounded-full bg-pink-200" />
        </div>

        {/* header */}
        <div className="flex shrink-0 items-start justify-between gap-3 px-4 pb-3 pt-2 sm:px-5 sm:pt-4">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-pink-800">🛍️ Marketplace</h3>
            <p className="text-xs leading-snug text-pink-500">Songs shared by other users. Play, then save to your Saved list.</p>
          </div>
          <button
            type="button"
            onClick={close}
            title="Close"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-50 text-pink-500 hover:bg-pink-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* search */}
        <div className="shrink-0 border-b border-pink-100 px-4 pb-3 sm:px-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pink-300" />
            <input
              className="h-11 w-full rounded-xl border border-pink-200 bg-white pl-10 pr-3 text-sm text-pink-900 placeholder:text-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-300"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title or artist…"
              type="search"
            />
          </div>
        </div>

        {/* list */}
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 sm:px-5 ${preview.hasBar ? "pb-28" : "pb-[max(1rem,env(safe-area-inset-bottom))]"}`}>
          {error && <p className="mb-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</p>}

          {!loading && !songs.length && !error && (
            <p className="px-2 py-10 text-center text-sm text-pink-500">
              {query ? "No songs match your search." : "No shared songs yet. Be the first: upload a song in My Uploads and share it 💕"}
            </p>
          )}

          <ul className="space-y-2.5">
            {songs.map((s) => (
              <li
                key={s.id}
                className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-2xl border border-pink-100 bg-white p-2.5 sm:grid-cols-[3rem_minmax(0,1fr)_auto_auto]"
              >
                {s.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.cover} alt="" className="h-12 w-12 rounded-xl object-cover" />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-pink-100 text-xl">🎵</span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-pink-900">{s.title}</p>
                  <p className="truncate text-xs text-pink-500">{s.artist || "Unknown artist"}</p>
                  <p className="truncate text-[11px] text-pink-400">
                    by @{s.username}
                    {!!s.saveCount && ` · ${s.saveCount} saved`}
                  </p>
                </div>
                <PlayBtn
                  active={preview.playing === `mk:${s.id}`}
                  loading={preview.loadingKey === `mk:${s.id}`}
                  onClick={() =>
                    preview.toggle(`mk:${s.id}`, s.audioUrl, {
                      title: s.title,
                      artist: `${s.artist || "Unknown artist"} · @${s.username}`,
                      cover: s.cover,
                      lyrics: s.lyrics,
                    })
                  }
                />
                <AsyncButton
                  className={`${MINI} col-span-3 w-full justify-center !py-2 sm:col-span-1 sm:w-auto`}
                  disabled={s.alreadySaved}
                  loading={busyId === s.id}
                  minMs={0}
                  onClick={() => save(s)}
                >
                  {s.alreadySaved ? "Saved ✓" : busyId === s.id ? "Saving…" : "💾 Save to my list"}
                </AsyncButton>
              </li>
            ))}
          </ul>

          {loading && <p className="py-4 text-center text-sm text-pink-400">Loading…</p>}
          {more && !loading && (
            <div className="pt-3 text-center">
              <AsyncButton className={MINI} minMs={400} onClick={() => load(query.trim(), songs.length)}>
                Load more
              </AsyncButton>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
