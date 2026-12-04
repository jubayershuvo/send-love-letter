"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Upload } from "lucide-react";
import { config } from "@/data/config";
import { parseLyrics } from "@/lib/extras";
import { createClient } from "@/lib/supabase/client";
import { LibrarySong, dbMessage, rowToSong, uploadAudioFile, uploadCoverFile } from "@/lib/songs";
import MarketplaceModal from "./MarketplaceModal";
import SongForm, { SongFormValues } from "./SongForm";
import { MINI, MINI_ON, PlayBtn, Preview } from "./song-ui";

type Tab = "default" | "mine" | "saved";

interface Props {
  userId: string;
  preview: Preview;
  /** ids of songs already in this person's playlist */
  addedIds: Set<string>;
  /** audio URL currently used as intro (null = default intro) */
  introUrl: string | null;
  onAdd: (songs: LibrarySong[]) => void;
  onUseIntro: (title: string, url: string | null) => void;
}

const DEFAULT_SONGS: LibrarySong[] = config.playlist.tracks.map((t) => ({
  id: t.id,
  title: t.title,
  artist: t.artist,
  audioUrl: t.audioUrl,
  cover: t.albumCover,
  lyrics: [],
}));

async function withDefaultLyrics(s: LibrarySong): Promise<LibrarySong> {
  try {
    const res = await fetch(`/lyrics/${s.id}.json`);
    if (res.ok) return { ...s, lyrics: parseLyrics(JSON.stringify(await res.json())).lines };
  } catch {
    /* lyrics are optional */
  }
  return s;
}

export default function SongLibrary({ userId, preview, addedIds, introUrl, onAdd, onUseIntro }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [tab, setTab] = useState<Tab>("default");
  const [mine, setMine] = useState<LibrarySong[]>([]);
  const [saved, setSaved] = useState<LibrarySong[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [showUpload, setShowUpload] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [market, setMarket] = useState(false);

  const loadSaved = useCallback(async () => {
    const { data, error } = await supabase.from("saved_songs").select("*").eq("user_id", userId).order("created_at", { ascending: false });
    if (error) return setLoadError(dbMessage(error));
    setSaved((data ?? []).map((r) => rowToSong(r as Record<string, unknown>)));
  }, [supabase, userId]);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from("songs").select("*").eq("owner_id", userId).order("created_at", { ascending: false });
      if (error) setLoadError(dbMessage(error));
      else setMine((data ?? []).map((r) => rowToSong(r as Record<string, unknown>)));
      await loadSaved();
      setLoading(false);
    })();
  }, [supabase, userId, loadSaved]);

  const switchTab = (t: Tab) => {
    setTab(t);
    setEditing(null);
    setShowUpload(false);
    setFormError("");
  };

  /* ---------------- actions ---------------- */
  const addDefault = async (s: LibrarySong) => onAdd([await withDefaultLyrics(s)]);
  const addAllDefaults = async () => {
    const todo = DEFAULT_SONGS.filter((s) => !addedIds.has(s.id));
    onAdd(await Promise.all(todo.map(withDefaultLyrics)));
  };

  const lyricsValue = (text: string) => {
    const { lines } = parseLyrics(text);
    return lines.length ? lines : null;
  };

  const createSong = async (v: SongFormValues) => {
    if (!v.audioFile) return;
    setBusy(true);
    setFormError("");
    try {
      const audio_url = await uploadAudioFile(supabase, userId, v.audioFile);
      const cover_url = v.coverFile ? await uploadCoverFile(supabase, userId, v.coverFile) : null;
      const { data, error } = await supabase
        .from("songs")
        .insert({
          owner_id: userId,
          title: v.title,
          artist: v.artist || null,
          audio_url,
          cover_url,
          lyrics: lyricsValue(v.lyricsText),
          is_public: v.isPublic,
        })
        .select("*")
        .single();
      if (error) throw error;
      setMine((p) => [rowToSong(data as Record<string, unknown>), ...p]);
      setShowUpload(false);
    } catch (e) {
      setFormError(dbMessage(e));
    }
    setBusy(false);
  };

  const updateSong = async (table: "songs" | "saved_songs", id: string, v: SongFormValues) => {
    setBusy(true);
    setFormError("");
    try {
      const cover_url = v.coverFile ? await uploadCoverFile(supabase, userId, v.coverFile) : v.cover;
      const values: Record<string, unknown> = {
        title: v.title,
        artist: v.artist || null,
        cover_url,
        lyrics: lyricsValue(v.lyricsText),
      };
      if (table === "songs") values.is_public = v.isPublic;
      const { data, error } = await supabase.from(table).update(values).eq("id", id).select("*").single();
      if (error) throw error;
      const next = rowToSong(data as Record<string, unknown>);
      (table === "songs" ? setMine : setSaved)((p) => p.map((s) => (s.id === id ? next : s)));
      setEditing(null);
    } catch (e) {
      setFormError(dbMessage(e));
    }
    setBusy(false);
  };

  const deleteSong = async (table: "songs" | "saved_songs", s: LibrarySong) => {
    const msg =
      table === "songs"
        ? `Delete "${s.title}" from My Uploads? Playlists that already use it keep working.`
        : `Remove "${s.title}" from your Saved songs?`;
    if (!confirm(msg)) return;
    setBusy(true);
    const { error } = await supabase.from(table).delete().eq("id", s.id);
    setBusy(false);
    if (error) return setFormError(dbMessage(error));
    if (preview.playing === `lib:${s.id}`) preview.stop();
    (table === "songs" ? setMine : setSaved)((p) => p.filter((x) => x.id !== s.id));
    setEditing(null);
  };

  /* ---------------- rendering ---------------- */
  const renderRow = (s: LibrarySong, table?: "songs" | "saved_songs") => {
    const added = addedIds.has(s.id);
    const isIntro = introUrl === s.audioUrl;
    return (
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
            <p className="truncate text-xs text-pink-500">
              {s.artist || "Unknown artist"}
              {table === "songs" && s.isPublic && " · 🌍 shared"}
              {table === "songs" && !!s.saveCount && ` · ${s.saveCount} saved`}
            </p>
          </div>
          <PlayBtn active={preview.playing === `lib:${s.id}`} onClick={() =>
              preview.toggle(`lib:${s.id}`, s.audioUrl, {
                title: s.title,
                artist: s.artist,
                cover: s.cover,
                lyrics: s.lyrics,
                // bundled default songs keep their lyrics in /public/lyrics
                lyricsUrl: table ? undefined : `/lyrics/${s.id}.json`,
              })
            } />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className={added ? MINI_ON : MINI} disabled={added} onClick={() => (table ? onAdd([s]) : addDefault(s))}>
            {added ? "In playlist ✓" : <><Plus className="h-3.5 w-3.5" /> Add to playlist</>}
          </button>
          <button type="button" className={isIntro ? MINI_ON : MINI} disabled={isIntro} onClick={() => onUseIntro(s.title, s.audioUrl)}>
            {isIntro ? "Intro ✓" : "🎧 Use as intro"}
          </button>
          {table && (
            <button
              type="button"
              className={MINI}
              onClick={() => {
                setFormError("");
                setEditing(editing === s.id ? null : s.id);
              }}
            >
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
          )}
        </div>

        {table && editing === s.id && (
          <div className="mt-3">
            <SongForm
              mode="edit"
              preview={preview}
              audioUrl={s.audioUrl}
              allowShare={table === "songs"}
              initial={{
                title: s.title,
                artist: s.artist,
                cover: s.cover,
                lyricsText: s.lyrics.length ? JSON.stringify(s.lyrics, null, 2) : "",
                isPublic: !!s.isPublic,
              }}
              busy={busy}
              error={formError}
              onSubmit={(v) => updateSong(table, s.id, v)}
              onCancel={() => setEditing(null)}
              onDelete={() => deleteSong(table, s)}
            />
          </div>
        )}
      </li>
    );
  };

  const tabBtn = (t: Tab, label: string, count?: number) => (
    <button
      type="button"
      onClick={() => switchTab(t)}
      className={`flex-1 rounded-full px-3 py-2 text-xs font-semibold cursor-pointer transition sm:text-sm ${
        tab === t ? "bg-pink-500 text-white shadow" : "text-pink-700 hover:bg-pink-100"
      }`}
    >
      {label}
      {count !== undefined && <span className="opacity-70"> ({count})</span>}
    </button>
  );

  const allDefaultsAdded = DEFAULT_SONGS.every((s) => addedIds.has(s.id));

  return (
    <div>
      <div className="flex gap-1 rounded-full border border-pink-200 bg-white/80 p-1">
        {tabBtn("default", "1. Default", DEFAULT_SONGS.length)}
        {tabBtn("mine", "2. My Uploads", mine.length)}
        {tabBtn("saved", "3. Saved", saved.length)}
      </div>

      {loadError && tab !== "default" && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">{loadError}</p>}

      {/* ---------- 1. DEFAULT ---------- */}
      {tab === "default" && (
        <div className="mt-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs text-pink-600">Play a song to hear it, then add it with one click.</p>
            <button type="button" className={MINI} disabled={allDefaultsAdded} onClick={addAllDefaults}>
              <Plus className="h-3.5 w-3.5" /> {allDefaultsAdded ? "All added" : "Add all"}
            </button>
          </div>
          <ul className="space-y-2">
            <li className="rounded-2xl border border-pink-100 bg-white/90 p-2.5">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pink-100 text-xl">🎧</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-pink-900">Default intro song</p>
                  <p className="truncate text-xs text-pink-500">The original start-up song</p>
                </div>
                <PlayBtn active={preview.playing === "lib:intro"} onClick={() => preview.toggle("lib:intro", config.playlist.backgroundSong, { title: "Default intro song", artist: "Initial audio" })} />
              </div>
              <div className="mt-2">
                <button type="button" className={introUrl === null ? MINI_ON : MINI} disabled={introUrl === null} onClick={() => onUseIntro("", null)}>
                  {introUrl === null ? "Intro ✓" : "🎧 Use as intro"}
                </button>
              </div>
            </li>
            {DEFAULT_SONGS.map((s) => renderRow(s))}
          </ul>
        </div>
      )}

      {/* ---------- 2. MY UPLOADS ---------- */}
      {tab === "mine" && (
        <div className="mt-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs text-pink-600">Upload a song once, then reuse it for any person.</p>
            <button
              type="button"
              className={MINI}
              onClick={() => {
                setFormError("");
                setShowUpload((v) => !v);
              }}
            >
              <Upload className="h-3.5 w-3.5" /> {showUpload ? "Close" : "Upload song"}
            </button>
          </div>

          {showUpload && (
            <div className="mb-3">
              <SongForm mode="upload" preview={preview} allowShare busy={busy} error={formError} onSubmit={createSong} onCancel={() => setShowUpload(false)} />
            </div>
          )}

          {loading ? (
            <p className="py-6 text-center text-sm text-pink-400">Loading…</p>
          ) : mine.length ? (
            <ul className="space-y-2">
              {mine.map((s) => renderRow(s, "songs"))}
            </ul>
          ) : (
            !showUpload && <p className="py-6 text-center text-sm text-pink-500">No uploads yet. Tap “Upload song” to add your first one 🎶</p>
          )}
        </div>
      )}

      {/* ---------- 3. SAVED ---------- */}
      {tab === "saved" && (
        <div className="mt-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs text-pink-600">Songs you saved from other users. You can edit them freely.</p>
            <button type="button" className={`${MINI} !bg-pink-500 !text-white !border-pink-500`} onClick={() => setMarket(true)}>
              🛍️ Marketplace
            </button>
          </div>

          {loading ? (
            <p className="py-6 text-center text-sm text-pink-400">Loading…</p>
          ) : saved.length ? (
            <ul className="space-y-2">
              {saved.map((s) => renderRow(s, "saved_songs"))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-pink-500">Nothing saved yet. Open the Marketplace to find songs from other users 💕</p>
          )}
        </div>
      )}

      {market && <MarketplaceModal preview={preview} onClose={() => setMarket(false)} onSaved={loadSaved} />}
    </div>
  );
}
