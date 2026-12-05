import type { LyricLine } from "@/data/config";
import { BirthdayData, normalizeBirthday } from "@/lib/birthday";
import { FlowerData, normalizeFlower } from "@/lib/flower";

/** One of the 6 flowers: the line + optional photo shown when the flower is tapped. */
export interface FlowerExtra {
  text: string;
  photo: string | null;
}

/** One song of a custom playlist. */
export interface TrackExtra {
  id: string;
  title: string;
  artist: string;
  audioUrl: string;
  cover: string | null;
  lyrics: LyricLine[];
}

/** Everything that can be customised beyond the basic fields (stored in surprises.extras). */
export interface Extras {
  flowers?: FlowerExtra[] | null;
  tracks?: TrackExtra[] | null;
  /** Birthday letter template data */
  birthday?: BirthdayData | null;
  /** Flower gift template data */
  flower?: FlowerData | null;
}

export const MAX_AUDIO_MB = 15;
export const LYRICS_SAMPLE = `[
  { "time": 4, "text": "First line" },
  { "time": 9, "text": "Second line" }
]`;

/** Parse the optional lyrics JSON: [{ "time": seconds, "text": "line" }]. Empty text = no lyrics. */
export function parseLyrics(input: string): { lines: LyricLine[]; error: string | null } {
  const raw = input.trim();
  if (!raw) return { lines: [], error: null };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { lines: [], error: "Lyrics must be valid JSON." };
  }
  const list: unknown =
    Array.isArray(data) ? data : data && typeof data === "object" ? (data as { lines?: unknown }).lines : null;
  if (!Array.isArray(list)) {
    return { lines: [], error: 'Lyrics must be a list like [{ "time": 4, "text": "First line" }].' };
  }
  const lines: LyricLine[] = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i] as { time?: unknown; text?: unknown } | null;
    const time = Number(item?.time);
    if (!item || typeof item.text !== "string" || !Number.isFinite(time) || time < 0) {
      return { lines: [], error: `Lyric line ${i + 1} needs a "time" (seconds) and a "text".` };
    }
    lines.push({ time, text: item.text });
  }
  lines.sort((a, b) => a.time - b.time);
  return { lines, error: null };
}

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.slice(0, max) : "");

/** Defensive read of whatever the database returns (never trust the shape). */
export function normalizeExtras(raw: unknown): Extras | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const out: Extras = {};

  if (Array.isArray(r.flowers)) {
    out.flowers = r.flowers.slice(0, 6).map((f) => {
      const o = (f ?? {}) as Record<string, unknown>;
      return { text: str(o.text, 400), photo: str(o.photo, 1000) || null };
    });
  }

  if (r.birthday) out.birthday = normalizeBirthday(r.birthday);
  if (r.flower) out.flower = normalizeFlower(r.flower);

  if (Array.isArray(r.tracks)) {
    const tracks: TrackExtra[] = [];
    r.tracks.slice(0, 30).forEach((t, i) => {
      const o = (t ?? {}) as Record<string, unknown>;
      const audioUrl = str(o.audioUrl, 1000);
      if (!audioUrl) return;
      const lyrics = parseLyrics(JSON.stringify(Array.isArray(o.lyrics) ? o.lyrics : [])).lines;
      tracks.push({
        id: str(o.id, 80) || `track-${i}`,
        title: str(o.title, 80) || "Untitled",
        artist: str(o.artist, 80),
        audioUrl,
        cover: str(o.cover, 1000) || null,
        lyrics,
      });
    });
    if (tracks.length) out.tracks = tracks;
  }
  return out;
}
