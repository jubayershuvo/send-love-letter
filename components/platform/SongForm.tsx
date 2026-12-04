"use client";

import { useEffect, useMemo, useState } from "react";
import { Upload } from "lucide-react";
import { LYRICS_SAMPLE, parseLyrics } from "@/lib/extras";
import { checkAudio } from "@/lib/songs";
import { INPUT } from "./ui";
import AsyncButton from "./AsyncButton";
import { MINI, PlayBtn, Preview } from "./song-ui";

export interface SongFormValues {
  title: string;
  artist: string;
  cover: string | null;
  coverFile: File | null;
  lyricsText: string;
  isPublic: boolean;
  audioFile: File | null;
}

interface Props {
  /** upload = new song (audio required), edit = change details of a saved song */
  mode: "upload" | "edit";
  /** Shared preview player (plays in the bottom card, with lyrics) */
  preview: Preview;
  /** Existing audio (edit mode) */
  audioUrl?: string | null;
  /** Show the "share to marketplace" switch (only for My Uploads) */
  allowShare: boolean;
  initial?: Partial<SongFormValues>;
  busy: boolean;
  error: string;
  onSubmit: (v: SongFormValues) => void;
  onCancel: () => void;
  onDelete?: () => void;
}

export default function SongForm({ mode, preview, audioUrl = null, allowShare, initial, busy, error, onSubmit, onCancel, onDelete }: Props) {
  const [v, setV] = useState<SongFormValues>({
    title: initial?.title ?? "",
    artist: initial?.artist ?? "",
    cover: initial?.cover ?? null,
    coverFile: null,
    lyricsText: initial?.lyricsText ?? "",
    isPublic: initial?.isPublic ?? false,
    audioFile: null,
  });
  const [localError, setLocalError] = useState("");

  const coverPreview = useMemo(() => (v.coverFile ? URL.createObjectURL(v.coverFile) : null), [v.coverFile]);
  useEffect(
    () => () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    },
    [coverPreview],
  );
  const coverSrc = coverPreview || v.cover;
  const lyr = parseLyrics(v.lyricsText);

  const audioSrc = preview.srcOf(audioUrl, v.audioFile);
  const playKey = "form:audio";

  const submit = () => {
    setLocalError("");
    if (!v.title.trim()) return setLocalError("Enter a song title.");
    if (mode === "upload" && !v.audioFile) return setLocalError("Choose an audio file.");
    if (lyr.error) return setLocalError(lyr.error);
    onSubmit({ ...v, title: v.title.trim(), artist: v.artist.trim() });
  };

  return (
    <div className="rounded-2xl border border-pink-200 bg-pink-50/60 p-3 space-y-3">
      {mode === "upload" && (
        <label className={`${MINI} w-full justify-center !py-2.5`}>
          <Upload className="h-3.5 w-3.5" />
          {v.audioFile ? v.audioFile.name : "Choose audio file (mp3, m4a, wav · max 15 MB)"}
          <input
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              const problem = checkAudio(f);
              if (problem) return setLocalError(problem);
              setLocalError("");
              setV((p) => ({ ...p, audioFile: f, title: p.title || f.name.replace(/\.[^.]+$/, "") }));
            }}
          />
        </label>
      )}

      {audioSrc && (
        <div className="flex items-center gap-3 rounded-xl bg-white p-2">
          <PlayBtn
            active={preview.playing === playKey}
            loading={preview.loadingKey === playKey}
            onClick={() =>
              preview.toggle(playKey, audioSrc, {
                title: v.title.trim() || v.audioFile?.name.replace(/\.[^.]+$/, "") || "Your song",
                artist: v.artist.trim(),
                cover: coverSrc,
                lyrics: lyr.lines,
              })
            }
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-pink-900">{v.audioFile ? v.audioFile.name : "Current audio"}</p>
            <p className="text-xs text-pink-500">Play preview (shows your thumbnail and lyrics)</p>
          </div>
        </div>
      )}

      <div className="flex items-start gap-3">
        <label className="shrink-0 cursor-pointer" title="Choose thumbnail">
          {coverSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coverSrc} alt="Thumbnail" className="h-20 w-20 rounded-xl border border-pink-200 object-cover" />
          ) : (
            <span className="flex h-20 w-20 flex-col items-center justify-center rounded-xl border-2 border-dashed border-pink-300 bg-white text-center text-[11px] text-pink-400">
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
              if (f) setV((p) => ({ ...p, coverFile: f }));
            }}
          />
        </label>
        <div className="min-w-0 flex-1 space-y-2">
          <input
            className={`${INPUT} !min-h-10 !py-2 text-sm`}
            value={v.title}
            maxLength={80}
            onChange={(e) => setV({ ...v, title: e.target.value })}
            placeholder="Song title"
          />
          <input
            className={`${INPUT} !min-h-10 !py-2 text-sm`}
            value={v.artist}
            maxLength={80}
            onChange={(e) => setV({ ...v, artist: e.target.value })}
            placeholder="Artist"
          />
          {coverSrc && (
            <button type="button" className="text-xs text-pink-500 underline cursor-pointer" onClick={() => setV({ ...v, cover: null, coverFile: null })}>
              Remove thumbnail
            </button>
          )}
        </div>
      </div>

      <details>
        <summary className="cursor-pointer text-xs font-semibold text-pink-600">
          Lyrics (optional, JSON){lyr.lines.length > 0 && ` · ${lyr.lines.length} lines`}
        </summary>
        <textarea
          className={`${INPUT} mt-2 min-h-[130px] font-mono text-xs`}
          value={v.lyricsText}
          onChange={(e) => setV({ ...v, lyricsText: e.target.value })}
          placeholder={LYRICS_SAMPLE}
          spellCheck={false}
        />
        <div className="mt-1 flex items-center justify-between text-xs">
          <label className="cursor-pointer text-pink-600 underline">
            Upload .json file
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) setV({ ...v, lyricsText: await f.text() });
              }}
            />
          </label>
          {v.lyricsText && (
            <button type="button" className="text-pink-500 underline cursor-pointer" onClick={() => setV({ ...v, lyricsText: "" })}>
              Clear
            </button>
          )}
        </div>
        <p className={`mt-1 text-xs ${lyr.error ? "text-rose-600" : "text-pink-400"}`}>
          {lyr.error ?? 'A list of { "time": seconds, "text": "line" }. Use only lyrics you have the rights to.'}
        </p>
      </details>

      {allowShare && (
        <label className="flex cursor-pointer items-start gap-2 text-sm text-pink-800">
          <input type="checkbox" className="mt-1" checked={v.isPublic} onChange={(e) => setV({ ...v, isPublic: e.target.checked })} />
          <span>
            Share in the Marketplace
            <span className="block text-xs text-pink-500">Other users can preview and save this song. Only share music you have the rights to.</span>
          </span>
        </label>
      )}

      {(localError || error) && <p className="text-sm text-rose-600">{localError || error}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <AsyncButton className={`${MINI} !bg-pink-500 !text-white !border-pink-500`} loading={busy} minMs={0} onClick={submit}>
          {busy ? "Saving…" : mode === "upload" ? "Upload & save" : "Save changes"}
        </AsyncButton>
        <button type="button" className={MINI} disabled={busy} onClick={onCancel}>
          Cancel
        </button>
        {onDelete && (
          <AsyncButton className={`${MINI} !text-rose-600 !border-rose-200 ml-auto`} disabled={busy} onClick={onDelete}>
            Delete
          </AsyncButton>
        )}
      </div>
    </div>
  );
}
