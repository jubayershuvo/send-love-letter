"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Trash2, Upload } from "lucide-react";
import { config } from "@/data/config";
import { LYRICS_SAMPLE, parseLyrics } from "@/lib/extras";
import { LibrarySong } from "@/lib/songs";
import { INPUT } from "./ui";
import SongLibrary from "./SongLibrary";
import { MINI, PlayBtn, usePreview } from "./song-ui";

/* ------------------------------------------------------------------ */
/* Types shared with SurpriseForm                                      */
/* ------------------------------------------------------------------ */

/** A song in THIS person's playlist (a per-person copy, freely editable). */
export interface EditableTrack {
  id: string;
  /** id of the library / default song it was added from (null = unknown) */
  sourceId: string | null;
  title: string;
  artist: string;
  audioUrl: string | null;
  cover: string | null;
  coverFile: File | null;
  /** Optional lyrics JSON text */
  lyricsText: string;
}

/** The initial audio. url = null means the default intro song. */
export interface EditableBg {
  title: string;
  url: string | null;
}

export const emptyBg = (): EditableBg => ({ title: "", url: null });

const newId = () => `t-${crypto.randomUUID()}`;

/** Returns an error message, or null when every song is valid. */
export function validateTracks(tracks: EditableTrack[]): string | null {
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i];
    const n = `Song ${i + 1}`;
    if (!t.title.trim()) return `${n}: enter a title.`;
    if (!t.audioUrl) return `${n} (${t.title}): this song has no audio. Remove it and add it again.`;
    const { error } = parseLyrics(t.lyricsText);
    if (error) return `${n} (${t.title}): ${error}`;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

interface Props {
  userId: string;
  bg: EditableBg;
  onBgChange: (bg: EditableBg) => void;
  tracks: EditableTrack[];
  onTracksChange: (t: EditableTrack[]) => void;
}

export default function SongsEditor({ userId, bg, onBgChange, tracks, onTracksChange }: Props) {
  const preview = usePreview();
  const [openLyrics, setOpenLyrics] = useState<string | null>(null);

  const patch = (id: string, p: Partial<EditableTrack>) =>
    onTracksChange(tracks.map((t) => (t.id === id ? { ...t, ...p } : t)));

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= tracks.length) return;
    const next = [...tracks];
    [next[i], next[j]] = [next[j], next[i]];
    onTracksChange(next);
  };

  /** Add songs from any library: each becomes an editable copy in this playlist. */
  const addSongs = (songs: LibrarySong[]) => {
    const have = new Set(tracks.map((t) => t.sourceId));
    const fresh = songs
      .filter((s) => !have.has(s.id))
      .map<EditableTrack>((s) => ({
        id: newId(),
        sourceId: s.id,
        title: s.title,
        artist: s.artist,
        audioUrl: s.audioUrl,
        cover: s.cover,
        coverFile: null,
        lyricsText: s.lyrics.length ? JSON.stringify(s.lyrics, null, 2) : "",
      }));
    if (fresh.length) onTracksChange([...tracks, ...fresh]);
  };

  const bgIsDefault = !bg.url;
  const bgLabel = bgIsDefault ? "Default intro song" : bg.title || "Custom intro song";
  const bgSrc = bg.url || config.playlist.backgroundSong;

  return (
    <div className={`mt-4 space-y-8 ${preview.hasBar ? "pb-32" : ""}`}>
      {preview.element}

      {/* ============ INITIAL AUDIO ============ */}
      <section>
        <h2 className="text-lg font-bold text-pink-800">🎧 Initial audio</h2>
        <p className="text-sm text-pink-600">Plays as soon as the lock screen is opened. Pick it from the library below.</p>
        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-pink-100 bg-white/90 p-3">
          <PlayBtn active={preview.playing === "bg"} onClick={() => preview.toggle("bg", bgSrc, { title: bgLabel, artist: "Initial audio" })} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-pink-900">{bgLabel}</p>
            <p className="text-xs text-pink-500">{bgIsDefault ? "Bundled with the app" : "From your library"}</p>
          </div>
          {!bgIsDefault && (
            <button
              type="button"
              className={MINI}
              onClick={() => {
                preview.stop();
                onBgChange(emptyBg());
              }}
            >
              Use default
            </button>
          )}
        </div>
      </section>

      {/* ============ LIBRARY (Default / My Uploads / Saved) ============ */}
      <section>
        <h2 className="text-lg font-bold text-pink-800">📚 Song library</h2>
        <p className="mb-3 text-sm text-pink-600">Choose the intro music and the songs for this person from any of the three lists.</p>
        <SongLibrary
          userId={userId}
          preview={preview}
          addedIds={new Set(tracks.map((t) => t.sourceId).filter((x): x is string => !!x))}
          introUrl={bg.url}
          onAdd={addSongs}
          onUseIntro={(title, url) => onBgChange(url ? { title, url } : emptyBg())}
        />
      </section>

      {/* ============ PLAYLIST FOR THIS PERSON ============ */}
      <section>
        <h2 className="text-lg font-bold text-pink-800">🎶 Playlist for this person ({tracks.length})</h2>
        <p className="text-sm text-pink-600">
          {tracks.length
            ? "Edit, reorder or remove songs. Changes here only affect this surprise."
            : "Empty: the default playlist will be used. Add songs from the library above."}
        </p>

        <ul className="mt-3 space-y-3">
          {tracks.map((t, i) => {
            const lyr = parseLyrics(t.lyricsText);
            const coverSrc = preview.srcOf(t.cover, t.coverFile);
            return (
              <li key={t.id} className="rounded-2xl border border-pink-100 bg-white/90 p-3">
                <div className="flex items-start gap-3">
                  <label className="shrink-0 cursor-pointer" title="Change thumbnail">
                    {coverSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={coverSrc} alt="Thumbnail" className="h-20 w-20 rounded-xl border border-pink-200 object-cover" />
                    ) : (
                      <span className="flex h-20 w-20 flex-col items-center justify-center rounded-xl border-2 border-dashed border-pink-300 bg-pink-50 text-center text-[11px] text-pink-400">
                        🖼️<br />Thumbnail
                      </span>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) patch(t.id, { coverFile: f });
                      }}
                    />
                  </label>

                  <div className="min-w-0 flex-1 space-y-2">
                    <input
                      className={`${INPUT} !min-h-10 !py-2 text-sm`}
                      value={t.title}
                      maxLength={80}
                      onChange={(e) => patch(t.id, { title: e.target.value })}
                      placeholder="Song title"
                    />
                    <input
                      className={`${INPUT} !min-h-10 !py-2 text-sm`}
                      value={t.artist}
                      maxLength={80}
                      onChange={(e) => patch(t.id, { artist: e.target.value })}
                      placeholder="Artist"
                    />
                  </div>

                  <div className="flex shrink-0 flex-col gap-1">
                    <button type="button" title="Move up" className="cursor-pointer p-1 text-pink-500 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)}>
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <button type="button" title="Move down" className="cursor-pointer p-1 text-pink-500 disabled:opacity-30" disabled={i === tracks.length - 1} onClick={() => move(i, 1)}>
                      <ChevronDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="Remove from playlist"
                      className="cursor-pointer p-1 text-rose-500"
                      onClick={() => {
                        if (preview.playing === `trk:${t.id}`) preview.stop();
                        onTracksChange(tracks.filter((x) => x.id !== t.id));
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <PlayBtn active={preview.playing === `trk:${t.id}`} disabled={!t.audioUrl} onClick={() =>
                      preview.toggle(`trk:${t.id}`, t.audioUrl, {
                        title: t.title || "Untitled",
                        artist: t.artist,
                        cover: coverSrc,
                        lyrics: lyr.lines,
                      })
                    } />
                  <span className="min-w-0 flex-1 truncate text-xs text-pink-600">Preview with lyrics</span>
                  {(t.coverFile || t.cover) && (
                    <button type="button" className={MINI} onClick={() => patch(t.id, { coverFile: null, cover: null })}>
                      Remove thumbnail
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className="mt-3 cursor-pointer text-xs font-semibold text-pink-600 underline"
                  onClick={() => setOpenLyrics(openLyrics === t.id ? null : t.id)}
                >
                  {openLyrics === t.id ? "Hide lyrics" : "Lyrics (optional, JSON)"}
                  {lyr.lines.length > 0 && ` · ${lyr.lines.length} lines`}
                </button>

                {openLyrics === t.id && (
                  <div className="mt-2">
                    <textarea
                      className={`${INPUT} min-h-[160px] font-mono text-xs`}
                      value={t.lyricsText}
                      onChange={(e) => patch(t.id, { lyricsText: e.target.value })}
                      placeholder={LYRICS_SAMPLE}
                      spellCheck={false}
                    />
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <label className="inline-flex cursor-pointer items-center gap-1 text-pink-600 underline">
                        <Upload className="h-3 w-3" /> Upload .json file
                        <input
                          type="file"
                          accept=".json,application/json"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            e.target.value = "";
                            if (f) patch(t.id, { lyricsText: await f.text() });
                          }}
                        />
                      </label>
                      {t.lyricsText && (
                        <button type="button" className="cursor-pointer text-pink-500 underline" onClick={() => patch(t.id, { lyricsText: "" })}>
                          Clear lyrics
                        </button>
                      )}
                    </div>
                    <p className={`mt-1 text-xs ${lyr.error ? "text-rose-600" : "text-pink-400"}`}>
                      {lyr.error ?? 'Format: a list of { "time": seconds, "text": "line" }. Use only lyrics you have the rights to.'}
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
