"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { LibrarySong, dbMessage, rowToSong } from "@/lib/songs";
import { INPUT } from "./ui";
import { MINI, PlayBtn, Preview } from "./song-ui";

const PAGE = 20;

interface Props {
  preview: Preview;
  onClose: () => void;
  /** Called after a song was saved so the Saved list can refresh. */
  onSaved: () => void;
}

export default function MarketplaceModal({ preview, onClose, onSaved }: Props) {
  const [query, setQuery] = useState("");
  const [songs, setSongs] = useState<LibrarySong[]>([]);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const reqId = useRef(0);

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

  const close = () => {
    preview.stop();
    onClose();
  };

  const save = async (song: LibrarySong) => {
    setBusyId(song.id);
    setError("");
    const { error: err } = await createClient().rpc("save_marketplace_song", { p_song_id: song.id });
    setBusyId(null);
    if (err) return setError(dbMessage(err));
    setSongs((prev) => prev.map((s) => (s.id === song.id ? { ...s, alreadySaved: true } : s)));
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-pink-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={close}>
      <div
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#FFFDFB] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-pink-100 px-5 py-4">
          <div>
            <h3 className="text-lg font-bold text-pink-800">🛍️ Marketplace</h3>
            <p className="text-xs text-pink-500">Songs shared by other users. Play, then save to your Saved list.</p>
          </div>
          <button type="button" onClick={close} title="Close" className="rounded-full p-2 text-pink-400 hover:bg-pink-50 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative px-5 pt-3">
          <Search className="pointer-events-none absolute left-8 top-1/2 mt-1.5 h-4 w-4 -translate-y-1/2 text-pink-300" />
          <input
            className={`${INPUT} !pl-10 !min-h-11 !py-2 text-sm`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title or artist…"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-3">
          {error && <p className="mb-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</p>}

          {!loading && !songs.length && !error && (
            <p className="py-10 text-center text-sm text-pink-500">
              {query ? "No songs match your search." : "No shared songs yet. Be the first: upload a song in My Uploads and share it 💕"}
            </p>
          )}

          <ul className="space-y-2">
            {songs.map((s) => (
              <li key={s.id} className="flex items-center gap-3 rounded-2xl border border-pink-100 bg-white p-2.5">
                {s.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.cover} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                ) : (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pink-100 text-xl">🎵</span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-pink-900">{s.title}</p>
                  <p className="truncate text-xs text-pink-500">
                    {s.artist || "Unknown artist"} · by @{s.username}
                    {!!s.saveCount && ` · ${s.saveCount} saved`}
                  </p>
                </div>
                <PlayBtn active={preview.playing === `mk:${s.id}`} onClick={() =>
                    preview.toggle(`mk:${s.id}`, s.audioUrl, {
                      title: s.title,
                      artist: `${s.artist || "Unknown artist"} · @${s.username}`,
                      cover: s.cover,
                      lyrics: s.lyrics,
                    })
                  } />
                <button type="button" className={MINI} disabled={s.alreadySaved || busyId === s.id} onClick={() => save(s)}>
                  {s.alreadySaved ? "Saved ✓" : busyId === s.id ? "Saving…" : "Save"}
                </button>
              </li>
            ))}
          </ul>

          {loading && <p className="py-4 text-center text-sm text-pink-400">Loading…</p>}
          {more && !loading && (
            <div className="pt-3 text-center">
              <button type="button" className={MINI} onClick={() => load(query.trim(), songs.length)}>
                Load more
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
