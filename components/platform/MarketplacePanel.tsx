"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { LibrarySong, dbMessage, rowToSong } from "@/lib/songs";
import AsyncButton from "./AsyncButton";
import { MINI, MINI_ON, PlayBtn, Preview } from "./song-ui";

const PAGE = 20;

interface Props {
  preview: Preview;
  /** Called after a song was saved so the Saved list can refresh. */
  onSaved: () => void;
  /** ids already in this person's playlist (marketplace ids and saved copies are different, so this is best effort) */
  addedIds?: Set<string>;
  /** add a marketplace song straight to the playlist (saves a copy first) */
  onAdd?: (songs: LibrarySong[]) => void;
  single?: boolean;
}

/** Inline marketplace: search box + list of songs shared by other users. */
export default function MarketplacePanel({ preview, onSaved, onAdd, addedIds, single = false }: Props) {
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
    const { data, error: err } = await createClient().rpc("list_marketplace_songs", { p_query: q, p_limit: PAGE, p_offset: offset });
    if (id !== reqId.current) return;
    setLoading(false);
    if (err) return setError(dbMessage(err));
    const rows = ((data ?? []) as Record<string, unknown>[]).map(rowToSong);
    setSongs((prev) => (offset === 0 ? rows : [...prev, ...rows]));
    setMore(rows.length === PAGE);
  }, []);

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

  const add = async (song: LibrarySong) => {
    if (!onAdd) return;
    onAdd([song]);
  };

  return (
    <div className="mt-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pink-300" />
        <input
          className="h-11 w-full rounded-full border border-pink-200 bg-white/90 pl-10 pr-4 text-sm text-pink-900 placeholder:text-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-300"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search marketplace by title or artist…"
          type="search"
        />
      </div>
      <p className="mb-2 mt-2 text-xs text-pink-600">🛍️ Songs shared by other users. Play, save to My Music, or add straight to your playlist.</p>

      {error && <p className="mb-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</p>}

      {!loading && !songs.length && !error && (
        <p className="px-2 py-8 text-center text-sm text-pink-500">
          {query ? "No songs match your search." : "No shared songs yet. Be the first: upload a song in My Music and share it 💕"}
        </p>
      )}

      <ul className="space-y-2">
        {songs.map((s) => (
          <li key={s.id} className="rounded-2xl border border-pink-100 bg-white/90 p-2.5">
            <div className="flex items-center gap-3">
              {s.cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.cover} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
              ) : (
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pink-100 text-xl">🎵</span>
              )}
              <div className="min-w-0 flex-1">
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
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <AsyncButton className={s.alreadySaved ? MINI_ON : MINI} disabled={s.alreadySaved} loading={busyId === s.id} minMs={0} onClick={() => save(s)}>
                {s.alreadySaved ? "Saved ✓" : busyId === s.id ? "Saving…" : "💾 Save to my music"}
              </AsyncButton>
              {onAdd && (
                <AsyncButton className={addedIds?.has(s.id) ? MINI_ON : MINI} disabled={addedIds?.has(s.id)} minMs={300} onClick={() => add(s)}>
                  {addedIds?.has(s.id) ? (single ? "Selected ✓" : "In playlist ✓") : <><Plus className="h-3.5 w-3.5" /> {single ? "Use this song" : "Add to playlist"}</>}
                </AsyncButton>
              )}
            </div>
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
  );
}
