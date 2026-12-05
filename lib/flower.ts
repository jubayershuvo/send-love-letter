/**
 * "Flower gift" template: everything the creator can edit.
 * Stored in surprises.extras.flower (name, lock code, hint and letter use the normal columns).
 */
export interface FlowerSong {
  title: string;
  artist: string;
  url: string;
  /** thumbnail (optional) */
  cover?: string | null;
  /** synced lyrics (optional) */
  lyrics?: { time: number; text: string }[];
}

export interface FlowerData {
  /** the line under the gift box */
  giftCaption: string;
  heroTitle: string;
  heroSub: string;
  /** two lines; put {braces} around a word to highlight it */
  smileLines: string[];
  /** picture in the middle of the first page (empty = the default drawing) */
  centreImage: string;
  /** photos in the grid after unlocking, up to MAX_FLOWER_PHOTOS */
  photos: string[];
  footerTitle: string;
  footerFrom: string;
  /** exactly one song (or none = silent) */
  song: FlowerSong | null;
}

export const MAX_FLOWER_PHOTOS = 100;

export const FLOWER_DEFAULT_LETTER = `To My Dearest,

I am writing this little note just because you have been on my mind all day long, which is nothing new since you pretty much live there anyway. Every single time I think about your smile, my heart does a tiny happy dance.

You have this wonderful way of making the whole world feel brighter and sweeter just by being you. Thank you for all the warm hugs, the soft giggles we share, and the beautiful comfort of knowing you are mine.

Please never forget how deeply you are loved and cherished. You are my favorite person, my safest space, and my absolute dream come true.

Forever and always yours`;

export function defaultFlower(): FlowerData {
  return {
    giftCaption: "For you, my love.",
    heroTitle: "From me to you.",
    heroSub: "This is how much I love you.",
    smileLines: ["In your {smile}, I found my {peace}.", "In your {love}, I found my {home}."],
    centreImage: "",
    photos: [],
    footerTitle: "I will always love you",
    footerFrom: "From, your forever",
    song: null,
  };
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/** Defensive read of whatever the database returns. */
export function normalizeFlower(raw: unknown): FlowerData | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const base = defaultFlower();

  const lines = Array.isArray(r.smileLines) ? r.smileLines.slice(0, 2).map((l) => str(l, 120)) : [];
  const photos = Array.isArray(r.photos)
    ? r.photos.slice(0, MAX_FLOWER_PHOTOS).map((p) => str(p, 1000)).filter(Boolean)
    : [];

  const s = (r.song ?? null) as Record<string, unknown> | null;
  const songUrl = s ? str(s.url, 1000) : "";

  return {
    giftCaption: str(r.giftCaption, 80) || base.giftCaption,
    heroTitle: str(r.heroTitle, 80) || base.heroTitle,
    heroSub: str(r.heroSub, 120) || base.heroSub,
    smileLines: lines.some(Boolean) ? [lines[0] ?? "", lines[1] ?? ""] : base.smileLines,
    centreImage: str(r.centreImage, 1000),
    photos,
    footerTitle: str(r.footerTitle, 80) || base.footerTitle,
    footerFrom: str(r.footerFrom, 80) || base.footerFrom,
    song: songUrl
      ? {
          title: str(s?.title, 80),
          artist: str(s?.artist, 80),
          url: songUrl,
          cover: str(s?.cover, 1000) || null,
          lyrics: Array.isArray(s?.lyrics)
            ? (s.lyrics as Record<string, unknown>[])
                .map((l) => ({ time: Number(l?.time), text: str(l?.text, 300) }))
                .filter((l) => Number.isFinite(l.time) && l.text)
                .slice(0, 500)
            : [],
        }
      : null,
  };
}

/** What the public page hands to the flower player (an iframe). */
export interface FlowerView {
  username: string;
  slug: string;
  recipientName: string;
  senderName: string | null;
  senderGender: "male" | "female" | null;
  hint: string | null;
  letter: string | null;
  data: FlowerData;
}

/** The plain object sent to /flower-player/player.html (see app.js there). */
export function toFlowerConfig(v: FlowerView) {
  const d = v.data;
  return {
    giftCaption: d.giftCaption,
    heroTitle: d.heroTitle,
    heroSub: d.heroSub,
    smileLines: d.smileLines.filter(Boolean),
    centreImage: d.centreImage,
    photos: d.photos,
    letter: (v.letter || FLOWER_DEFAULT_LETTER).replace(/\s+/g, " ").trim(),
    footerTitle: d.footerTitle,
    footerFrom: d.footerFrom,
    hint: v.hint || "",
    song: d.song ? { title: d.song.title, url: d.song.url, cover: d.song.cover ?? null } : null,
    canReply: true,
  };
}
