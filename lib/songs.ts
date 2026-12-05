import { config, type LyricLine } from "@/data/config";
import { MAX_AUDIO_MB, parseLyrics } from "@/lib/extras";
import { resizeImage } from "@/lib/form-utils";
import { createClient } from "@/lib/supabase/client";

type Supabase = ReturnType<typeof createClient>;

/** A song in one of the libraries (default / my uploads / saved / marketplace). */
export interface LibrarySong {
  id: string;
  title: string;
  artist: string;
  audioUrl: string;
  cover: string | null;
  lyrics: LyricLine[];
  isPublic?: boolean;
  saveCount?: number;
  username?: string;
  alreadySaved?: boolean;
}

/** Map a row of songs / saved_songs / list_marketplace_songs to a LibrarySong. */
export function rowToSong(r: Record<string, unknown>): LibrarySong {
  return {
    id: String(r.id),
    title: String(r.title ?? ""),
    artist: String(r.artist ?? ""),
    audioUrl: String(r.audio_url ?? ""),
    cover: r.cover_url ? String(r.cover_url) : null,
    lyrics: Array.isArray(r.lyrics) ? parseLyrics(JSON.stringify(r.lyrics)).lines : [],
    isPublic: Boolean(r.is_public),
    saveCount: Number(r.save_count ?? 0),
    username: r.username ? String(r.username) : undefined,
    alreadySaved: Boolean(r.already_saved),
  };
}

/** null = ok, otherwise a message for the user. */
export function checkAudio(file: File): string | null {
  if (!file.type.startsWith("audio/")) return "Please choose an audio file (mp3, m4a, wav…).";
  if (file.size > MAX_AUDIO_MB * 1024 * 1024) return `That file is too big. Max ${MAX_AUDIO_MB} MB per song.`;
  return null;
}

export async function uploadAudioFile(supabase: Supabase, userId: string, file: File): Promise<string> {
  const ext = (file.name.split(".").pop() || "mp3").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "mp3";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("audio").upload(path, file, { contentType: file.type || "audio/mpeg" });
  if (error) throw error;
  return supabase.storage.from("audio").getPublicUrl(path).data.publicUrl;
}

export async function uploadCoverFile(supabase: Supabase, userId: string, file: File): Promise<string> {
  const blob = await resizeImage(file, 600);
  const path = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from("photos").upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw error;
  return supabase.storage.from("photos").getPublicUrl(path).data.publicUrl;
}

/** Friendly text for a Supabase error. */
export function dbMessage(e: unknown): string {
  const err = e as { code?: string; message?: string } | null;
  if (err?.code === "42P01" || err?.code === "PGRST202" || err?.code === "PGRST205") {
    return "Database not up to date: run supabase/schema.sql again in the Supabase SQL Editor.";
  }
  return err?.message || "Something went wrong. Please try again.";
}

/**
 * Old surprises were saved without a thumbnail. Find it again from the song's audio link:
 * the bundled default songs, then this account's uploads, then its saved songs.
 */
export async function findSongCover(supabase: Supabase, audioUrl: string): Promise<{ cover: string | null; lyrics: LyricLine[] } | null> {
  const def = config.playlist.tracks.find((t) => t.audioUrl === audioUrl);
  if (def?.albumCover) return { cover: def.albumCover, lyrics: [] };
  for (const table of ["songs", "saved_songs"] as const) {
    const { data } = await supabase.from(table).select("cover_url, lyrics").eq("audio_url", audioUrl).limit(1);
    const r = data?.[0] as Record<string, unknown> | undefined;
    if (r?.cover_url) return { cover: String(r.cover_url), lyrics: rowToSong({ id: "x", ...r }).lyrics };
  }
  return null;
}
