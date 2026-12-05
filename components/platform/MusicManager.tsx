"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Search, Trash2, Upload } from "lucide-react";
import { parseLyrics } from "@/lib/extras";
import { createClient } from "@/lib/supabase/client";
import { LibrarySong, dbMessage, rowToSong, uploadAudioFile, uploadCoverFile } from "@/lib/songs";
import MarketplaceModal from "./MarketplaceModal";
import SongForm, { SongFormValues } from "./SongForm";
import AsyncButton from "./AsyncButton";
import { themeOf } from "./template-theme";
import { MINI, PlayBtn, usePreview } from "./song-ui";

type Table = "songs" | "saved_songs";

const DANGER = "!text-rose-600 !border-rose-200 hover:!bg-rose-50";

/** Dashboard page "My Music": upload, edit and delete the songs of this account. */
export default function MusicManager({ userId }: { userId: string }) {
  const supabase = useMemo(() => createClient(), []);
  const preview = usePreview();

  const [tab, setTab] = useState<Table>("songs");
  const [mine, setMine] = useState<LibrarySong[]>([]);
  const [saved, setSaved] = useState<LibrarySong[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");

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

  const switchTab = (t: Table) => {
    setTab(t);
    setEditing(null);
    setShowUpload(false);
    setFormError("");
    setQuery("");
  };

  const lyricsValue = (text: string) => {
    const { lines } = parseLyrics(text);
    return lines.length ? lines : null;
  };

  /* ---------------- actions ---------------- */
  const createSong = async (v: SongFormValues) => {
    if (!v.audioFile) return;
    setBusy(true);
    setFormError("");
    try {
      const audio_url = await uploadAudioFile(supabase, userId, v.audioFile);
      const cover_url = v.coverFile ? await uploadCoverFile(supabase, userId, v.coverFile) : null;
      const { data, error } = await supabase
        .from("songs")
        .insert({ owner_id: userId, title: v.title, artist: v.artist || null, audio_url, cover_url, lyrics: lyricsValue(v.lyricsText), is_public: v.isPublic })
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

  const updateSong = async (table: Table, id: string, v: SongFormValues) => {
    setBusy(true);
    setFormError("");
    try {
      const cover_url = v.coverFile ? await uploadCoverFile(supabase, userId, v.coverFile) : v.cover;
      const values: Record<string, unknown> = { title: v.title, artist: v.artist || null, cover_url, lyrics: lyricsValue(v.lyricsText) };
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

  const deleteSong = async (table: Table, s: LibrarySong) => {
    const msg =
      table === "songs"
        ? `Delete "${s.title}" from My Uploads? Surprises that already use it keep working.`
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
  const list = tab === "songs" ? mine : saved;
  const q = query.trim().toLowerCase();
  const shown = q ? list.filter((s) => s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q)) : list;

  const renderRow = (s: LibrarySong) => {
    const key = `lib:${s.id}`;
    return (
      <li key={s.id} className="rounded-2xl border border-pink-100 bg-white/90 p-3">
        <div className="flex items-center gap-3">
          {s.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.cover} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
          ) : (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-pink-100 text-2xl">🎵</span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-pink-900">{s.title}</p>
            <p className="truncate text-xs text-pink-500">
              {s.artist || "Unknown artist"}
              {tab === "songs" && s.isPublic && " · 🌍 shared"}
              {tab === "songs" && !!s.saveCount && ` · ${s.saveCount} saved`}
              {s.lyrics.length > 0 && ` · ${s.lyrics.length} lyric lines`}
            </p>
          </div>
          <PlayBtn
            active={preview.playing === key}
            loading={preview.loadingKey === key}
            onClick={() => preview.toggle(key, s.audioUrl, { title: s.title, artist: s.artist, cover: s.cover, lyrics: s.lyrics })}
          />
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={MINI}
            onClick={() => {
              setFormError("");
              setShowUpload(false);
              setEditing(editing === s.id ? null : s.id);
            }}
          >
            <Pencil className="h-3.5 w-3.5" /> {editing === s.id ? "Close" : "Edit"}
          </button>
          <AsyncButton className={`${MINI} ${DANGER}`} minMs={300} onClick={() => deleteSong(tab, s)}>
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </AsyncButton>
        </div>

        {editing === s.id && (
          <div className="mt-3">
            <SongForm
              mode="edit"
              preview={preview}
              audioUrl={s.audioUrl}
              allowShare={tab === "songs"}
              initial={{ title: s.title, artist: s.artist, cover: s.cover, lyricsText: s.lyrics.length ? JSON.stringify(s.lyrics, null, 2) : "", isPublic: !!s.isPublic }}
              busy={busy}
              error={formError}
              onSubmit={(v) => updateSong(tab, s.id, v)}
              onCancel={() => setEditing(null)}
              onDelete={() => deleteSong(tab, s)}
            />
          </div>
        )}
      </li>
    );
  };

  const tabBtn = (t: Table, label: string, n: number) => (
    <button
      type="button"
      onClick={() => switchTab(t)}
      className={`flex-1 rounded-full px-3 py-2 text-sm font-semibold cursor-pointer transition ${tab === t ? "bg-key-pink text-white shadow" : "text-pink-700 hover:bg-pink-100"}`}
    >
      {label} <span className="opacity-70">({n})</span>
    </button>
  );

  return (
    <div className={preview.hasBar ? "pb-28" : ""}>
      {preview.element}

      <div className={`rounded-[1.75rem] border-2 border-t-4 border-white/90 ${themeOf("music").bar} bg-white/90 p-5 shadow-[0_20px_50px_rgba(244,114,182,0.15)] backdrop-blur-xl sm:p-6`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl ${themeOf("music").chip}`}>🎶</span>
            <div>
              <h1 className="text-xl font-bold text-pink-800 sm:text-2xl">My Music</h1>
              <p className="text-sm text-pink-600">Upload songs, edit their title, thumbnail and lyrics, or delete them.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {tab === "songs" ? (
              <button
                type="button"
                className={`${MINI} !bg-pink-500 !text-white !border-pink-500 !px-4 !py-2.5 !text-sm`}
                onClick={() => {
                  setFormError("");
                  setEditing(null);
                  setShowUpload((v) => !v);
                }}
              >
                <Upload className="h-4 w-4" /> {showUpload ? "Close" : "Upload song"}
              </button>
            ) : (
              <button type="button" className={`${MINI} !bg-pink-500 !text-white !border-pink-500 !px-4 !py-2.5 !text-sm`} onClick={() => setMarket(true)}>
                🛍️ Marketplace
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex gap-1 rounded-full border border-pink-200 bg-white/80 p-1">
          {tabBtn("songs", "My Uploads", mine.length)}
          {tabBtn("saved_songs", "Saved", saved.length)}
        </div>

        {list.length > 3 && (
          <label className="relative mt-3 block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pink-300" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title or artist"
              className="min-h-11 w-full rounded-full border border-pink-200 bg-white/90 py-2 pl-10 pr-4 text-sm text-pink-900 placeholder:text-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-300"
            />
          </label>
        )}
      </div>

      {loadError && <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">{loadError}</p>}

      <div className="mt-4">
        {tab === "songs" && showUpload && (
          <div className="mb-3">
            <SongForm mode="upload" preview={preview} allowShare busy={busy} error={formError} onSubmit={createSong} onCancel={() => setShowUpload(false)} />
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-sm text-pink-400">Loading…</p>
        ) : shown.length ? (
          <ul className="space-y-2.5">{shown.map(renderRow)}</ul>
        ) : list.length ? (
          <p className="py-10 text-center text-sm text-pink-500">No song matches “{query}”.</p>
        ) : tab === "songs" ? (
          !showUpload && <p className="py-10 text-center text-sm text-pink-500">No uploads yet. Tap “Upload song” to add your first one 🎶</p>
        ) : (
          <p className="py-10 text-center text-sm text-pink-500">Nothing saved yet. Open the Marketplace to find songs from other users 💕</p>
        )}
      </div>

      {market && <MarketplaceModal preview={preview} onClose={() => setMarket(false)} onSaved={loadSaved} />}
    </div>
  );
}
