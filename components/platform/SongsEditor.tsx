"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Pause, Play, Plus, Trash2, Upload } from "lucide-react";
import { config } from "@/data/config";
import { LYRICS_SAMPLE, MAX_AUDIO_MB, parseLyrics } from "@/lib/extras";
import { INPUT } from "./ui";

/* ------------------------------------------------------------------ */
/* Types shared with SurpriseForm                                      */
/* ------------------------------------------------------------------ */

export interface EditableTrack {
  /** Stable id (also stored as the track id) */
  id: string;
  /** Which bundled default song this came from (null = custom) */
  sourceId: string | null;
  title: string;
  artist: string;
  audioUrl: string | null;
  audioFile: File | null;
  cover: string | null;
  coverFile: File | null;
  /** Optional lyrics JSON text */
  lyricsText: string;
}

/** The initial audio. url + file both empty = use the default intro song. */
export interface EditableBg {
  title: string;
  url: string | null;
  file: File | null;
}

export const emptyBg = (): EditableBg => ({ title: "", url: null, file: null });

const newId = () => `t-${crypto.randomUUID()}`;

/** Returns an error message, or null when every song is valid. */
export function validateTracks(tracks: EditableTrack[]): string | null {
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i];
    const n = `Song ${i + 1}`;
    if (!t.title.trim()) return `${n}: enter a title.`;
    if (!t.audioUrl && !t.audioFile) return `${n} (${t.title}): choose an audio file.`;
    const { error } = parseLyrics(t.lyricsText);
    if (error) return `${n} (${t.title}): ${error}`;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Preview player (one shared <audio>)                                 */
/* ------------------------------------------------------------------ */

function usePreview() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrls = useRef<Map<File, string>>(new Map());
  const [playing, setPlaying] = useState<string | null>(null);

  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      audioRef.current?.pause();
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  const srcOf = (url: string | null, file: File | null) => {
    if (file) {
      // One object URL per File, so re-renders never leak or change the src.
      let u = objectUrls.current.get(file);
      if (!u) {
        u = URL.createObjectURL(file);
        objectUrls.current.set(file, u);
      }
      return u;
    }
    return url;
  };

  const toggle = (key: string, src: string | null) => {
    const a = audioRef.current;
    if (!a || !src) return;
    if (playing === key) {
      a.pause();
      setPlaying(null);
      return;
    }
    a.src = src;
    a.currentTime = 0;
    setPlaying(key);
    a.play().catch(() => setPlaying(null));
  };

  const stop = () => {
    audioRef.current?.pause();
    setPlaying(null);
  };

  const element = <audio ref={audioRef} onEnded={() => setPlaying(null)} onError={() => setPlaying(null)} />;
  return { playing, toggle, stop, srcOf, element };
}

function PlayBtn({ active, onClick, disabled }: { active: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={active ? "Pause preview" : "Play preview"}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-500 text-white shadow disabled:opacity-40 cursor-pointer"
    >
      {active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
    </button>
  );
}

const MINI = "inline-flex items-center gap-1 rounded-full border border-pink-200 bg-white px-3 py-1.5 text-xs font-semibold text-pink-700 cursor-pointer hover:bg-pink-50 disabled:opacity-40";

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

interface Props {
  bg: EditableBg;
  onBgChange: (bg: EditableBg) => void;
  tracks: EditableTrack[];
  onTracksChange: (t: EditableTrack[]) => void;
}

export default function SongsEditor({ bg, onBgChange, tracks, onTracksChange }: Props) {
  const preview = usePreview();
  const [error, setError] = useState("");
  const [openLyrics, setOpenLyrics] = useState<string | null>(null);

  const defaults = config.playlist.tracks;

  const checkAudio = (file: File): boolean => {
    if (!file.type.startsWith("audio/")) {
      setError("Please choose an audio file (mp3, m4a, wav…).");
      return false;
    }
    if (file.size > MAX_AUDIO_MB * 1024 * 1024) {
      setError(`That file is too big. Max ${MAX_AUDIO_MB} MB per song.`);
      return false;
    }
    setError("");
    return true;
  };

  const patch = (id: string, p: Partial<EditableTrack>) =>
    onTracksChange(tracks.map((t) => (t.id === id ? { ...t, ...p } : t)));

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= tracks.length) return;
    const next = [...tracks];
    [next[i], next[j]] = [next[j], next[i]];
    onTracksChange(next);
  };

  /* ---- default library ---- */
  const addDefault = async (id: string): Promise<EditableTrack | null> => {
    const d = defaults.find((x) => x.id === id);
    if (!d) return null;
    let lyricsText = "";
    try {
      const res = await fetch(`/lyrics/${d.id}.json`);
      if (res.ok) lyricsText = JSON.stringify(await res.json(), null, 2);
    } catch {
      /* no lyrics file: fine, lyrics are optional */
    }
    return {
      id: newId(),
      sourceId: d.id,
      title: d.title,
      artist: d.artist,
      audioUrl: d.audioUrl,
      audioFile: null,
      cover: d.albumCover,
      coverFile: null,
      lyricsText,
    };
  };

  const addOneDefault = async (id: string) => {
    const t = await addDefault(id);
    if (t) onTracksChange([...tracks, t]);
  };

  const addAllDefaults = async () => {
    const have = new Set(tracks.map((t) => t.sourceId));
    const added: EditableTrack[] = [];
    for (const d of defaults) {
      if (have.has(d.id)) continue;
      const t = await addDefault(d.id);
      if (t) added.push(t);
    }
    if (added.length) onTracksChange([...tracks, ...added]);
  };

  const addCustom = () =>
    onTracksChange([
      ...tracks,
      { id: newId(), sourceId: null, title: "", artist: "", audioUrl: null, audioFile: null, cover: null, coverFile: null, lyricsText: "" },
    ]);

  const allAdded = defaults.every((d) => tracks.some((t) => t.sourceId === d.id));

  /* ---- initial audio ---- */
  const bgIsDefault = !bg.url && !bg.file;
  const bgSrc = bg.file || bg.url ? preview.srcOf(bg.url, bg.file) : config.playlist.backgroundSong;
  const bgLabel = bgIsDefault ? "Default intro song" : bg.title || bg.file?.name || "Custom song";

  const introOptions = [
    { key: "intro", title: "Default intro song", artist: "", url: config.playlist.backgroundSong },
    ...defaults.map((d) => ({ key: d.id, title: d.title, artist: d.artist, url: d.audioUrl })),
  ];

  return (
    <div className="mt-4 space-y-8">
      {preview.element}

      {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</p>}

      {/* ============ 1. INITIAL AUDIO ============ */}
      <section>
        <h2 className="text-lg font-bold text-pink-800">🎧 Initial audio</h2>
        <p className="text-sm text-pink-600">The song that starts playing as soon as the lock screen is opened.</p>

        <div className="mt-3 rounded-2xl border border-pink-100 bg-white/90 p-3">
          <div className="flex items-center gap-3">
            <PlayBtn active={preview.playing === "bg"} onClick={() => preview.toggle("bg", bgSrc)} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-pink-900">{bgLabel}</p>
              <p className="text-xs text-pink-500">{bgIsDefault ? "Bundled with the app" : "Your own song"}</p>
            </div>
            {!bgIsDefault && (
              <button type="button" className={MINI} onClick={() => { preview.stop(); onBgChange(emptyBg()); }}>
                Use default
              </button>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className={MINI}>
              <Upload className="h-3.5 w-3.5" /> Upload my own
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f || !checkAudio(f)) return;
                  preview.stop();
                  onBgChange({ title: f.name.replace(/\.[^.]+$/, ""), url: null, file: f });
                }}
              />
            </label>
          </div>

          {!bgIsDefault && (
            <input
              className={`${INPUT} mt-3 text-sm`}
              value={bg.title}
              maxLength={80}
              onChange={(e) => onBgChange({ ...bg, title: e.target.value })}
              placeholder="Song name (optional)"
            />
          )}

          <details className="mt-3">
            <summary className="cursor-pointer text-xs font-semibold text-pink-600">Or pick one of the default songs</summary>
            <ul className="mt-2 space-y-2">
              {introOptions.map((o) => (
                <li key={o.key} className="flex items-center gap-2">
                  <PlayBtn active={preview.playing === `intro:${o.key}`} onClick={() => preview.toggle(`intro:${o.key}`, o.url)} />
                  <span className="min-w-0 flex-1 truncate text-sm text-pink-900">
                    {o.title}
                    {o.artist && <span className="text-pink-400"> · {o.artist}</span>}
                  </span>
                  <button
                    type="button"
                    className={MINI}
                    onClick={() => {
                      preview.stop();
                      onBgChange(o.key === "intro" ? emptyBg() : { title: o.title, url: o.url, file: null });
                    }}
                  >
                    Use
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </section>

      {/* ============ 2. DEFAULT LIBRARY ============ */}
      <section>
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-pink-800">⭐ Default songs</h2>
            <p className="text-sm text-pink-600">Play one to hear it, then add it with one click.</p>
          </div>
          <button type="button" className={MINI} onClick={addAllDefaults} disabled={allAdded}>
            <Plus className="h-3.5 w-3.5" /> {allAdded ? "All added" : "Add all"}
          </button>
        </div>

        <ul className="mt-3 space-y-2">
          {defaults.map((d) => {
            const added = tracks.some((t) => t.sourceId === d.id);
            return (
              <li key={d.id} className="flex items-center gap-3 rounded-2xl border border-pink-100 bg-white/90 p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={d.albumCover} alt="" className="h-12 w-12 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-pink-900">{d.title}</p>
                  <p className="truncate text-xs text-pink-500">{d.artist}</p>
                </div>
                <PlayBtn active={preview.playing === `def:${d.id}`} onClick={() => preview.toggle(`def:${d.id}`, d.audioUrl)} />
                <button type="button" className={MINI} disabled={added} onClick={() => addOneDefault(d.id)}>
                  {added ? "Added ✓" : <><Plus className="h-3.5 w-3.5" /> Add</>}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ============ 3. YOUR PLAYLIST ============ */}
      <section>
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-pink-800">🎶 Your playlist ({tracks.length})</h2>
            <p className="text-sm text-pink-600">
              {tracks.length ? "Edit, reorder or remove songs." : "Empty: the default playlist will be used. Add songs above or your own below."}
            </p>
          </div>
          <button type="button" className={MINI} onClick={addCustom}>
            <Plus className="h-3.5 w-3.5" /> My own song
          </button>
        </div>

        <ul className="mt-3 space-y-3">
          {tracks.map((t, i) => {
            const lyr = parseLyrics(t.lyricsText);
            const audioSrc = t.audioFile || t.audioUrl ? preview.srcOf(t.audioUrl, t.audioFile) : null;
            const coverSrc = preview.srcOf(t.cover, t.coverFile);
            return (
              <li key={t.id} className="rounded-2xl border border-pink-100 bg-white/90 p-3">
                <div className="flex items-start gap-3">
                  <label className="shrink-0 cursor-pointer" title="Change thumbnail">
                    {coverSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={coverSrc} alt="Thumbnail" className="h-20 w-20 rounded-xl object-cover border border-pink-200" />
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
                    <button type="button" title="Move up" className="p-1 text-pink-500 disabled:opacity-30 cursor-pointer" disabled={i === 0} onClick={() => move(i, -1)}>
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <button type="button" title="Move down" className="p-1 text-pink-500 disabled:opacity-30 cursor-pointer" disabled={i === tracks.length - 1} onClick={() => move(i, 1)}>
                      <ChevronDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="Remove"
                      className="p-1 text-rose-500 cursor-pointer"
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
                  <PlayBtn active={preview.playing === `trk:${t.id}`} disabled={!audioSrc} onClick={() => preview.toggle(`trk:${t.id}`, audioSrc)} />
                  <span className="min-w-0 flex-1 truncate text-xs text-pink-600">
                    {t.audioFile ? t.audioFile.name : t.audioUrl ? (t.sourceId ? "Default audio" : "Uploaded audio") : "No audio yet"}
                  </span>
                  <label className={MINI}>
                    <Upload className="h-3.5 w-3.5" /> {t.audioUrl || t.audioFile ? "Replace audio" : "Choose audio"}
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (!f || !checkAudio(f)) return;
                        preview.stop();
                        patch(t.id, { audioFile: f, title: t.title || f.name.replace(/\.[^.]+$/, "") });
                      }}
                    />
                  </label>
                  {(t.coverFile || t.cover) && (
                    <button type="button" className={MINI} onClick={() => patch(t.id, { coverFile: null, cover: null })}>
                      Remove thumbnail
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className="mt-3 text-xs font-semibold text-pink-600 underline cursor-pointer"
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
                      <label className="text-pink-600 underline cursor-pointer">
                        Upload .json file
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
                        <button type="button" className="text-pink-500 underline cursor-pointer" onClick={() => patch(t.id, { lyricsText: "" })}>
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
