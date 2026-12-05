/**
 * "Birthday letter" template: everything the creator can customise.
 * Stored in surprises.extras.birthday (the lock code, name, hint and letter use the normal columns).
 */
/**
 * THE list of templates. To add one, add its key here, then TypeScript points at everything else
 * that needs an entry (TEMPLATES and TEMPLATE_PATH below, TEMPLATE_FORMS in components/platform/template-forms.tsx).
 * The dashboard nav, overview and list pages build themselves from this list.
 */
export const TEMPLATE_KEYS = ["love", "birthday", "flower"] as const;
export type Template = (typeof TEMPLATE_KEYS)[number];

export const TEMPLATES: Record<Template, { label: string; emoji: string; blurb: string }> = {
  love: { label: "Love Letter", emoji: "💌", blurb: "Lock code, flowers, songs with lyrics and your own letter." },
  birthday: {
    label: "Birthday letter",
    emoji: "🎂",
    blurb: "A birthday journey: letter, scratch card, love meter, photo ATM, cake and gift.",
  },
  flower: {
    label: "Flower gift",
    emoji: "🌸",
    blurb: "A gift box that rains flowers, a lock, a photo wall and a letter.",
  },
};

export const isTemplate = (v: unknown): v is Template => typeof v === "string" && (TEMPLATE_KEYS as readonly string[]).includes(v);

/** The template part of a share link. */
export const TEMPLATE_PATH: Record<Template, string> = { love: "love", birthday: "birthday-wish", flower: "flower" };

export const templateFromPath = (seg: string): Template | null =>
  (Object.keys(TEMPLATE_PATH) as Template[]).find((t) => TEMPLATE_PATH[t] === seg) ?? null;

/** Public share link for a surprise: /<username>/<love | birthday-wish>/<name> */
export const surprisePath = (template: Template | null | undefined, username: string, slug: string) =>
  `/${username}/${TEMPLATE_PATH[template && isTemplate(template) ? template : "love"]}/${slug}`;

export interface BirthdayMemory {
  img: string;
  caption: string;
}
export interface BirthdayBalance {
  label: string;
  pct: number;
}
export interface BirthdaySong {
  title: string;
  artist: string;
  url: string;
  /** thumbnail (optional) */
  cover?: string | null;
  /** synced lyrics (optional) */
  lyrics?: { time: number; text: string }[];
}

export interface BirthdayData {
  /** celebration date, YYYY-MM-DD */
  date: string;
  age: number;
  heroNote: string;
  signature: string;
  prizeTitle: string;
  prizeSub: string;
  /** 4 digits, shown as a game PIN in the photo ATM */
  atmPin: string;
  atmHint: string;
  memories: BirthdayMemory[];
  balance: BirthdayBalance[];
  /** paragraphs separated by a blank line */
  giftText: string;
  coupons: string[];
  /** exactly one song (or none = silent) */
  song: BirthdaySong | null;
}

export const MAX_MEMORIES = 100;
export const BALANCE_ROWS = 4;

export const DEFAULT_LETTER = `Today is not just another year added to your life. It is a reminder of how lucky this world is to have you in it.

Thank you for your smile, your patience and the way you make ordinary days feel softer. I hope this birthday gives you everything you quietly wish for.

Whatever the year brings, I hope you always remember how loved you are.`;

export const DEFAULT_HERO_NOTE = "To someone special. The reason ordinary days feel magical.";
export const DEFAULT_SIGNATURE = "Always yours, with all my love.";
export const DEFAULT_LOCK_HINT = "Your birthday date, month and year (numbers only)";
export const DEFAULT_ATM_HINT = "day + month of your birthday";
export const DEFAULT_GIFT_TEXT = `The real gift is not in this box. It is every chapter you just walked through: the locked door, the scratch card, the love meter, the letter, the photo bank and a cake cut with your own hands.

Consider all of it yours. Forever. No expiry, no conditions.`;
export const DEFAULT_COUPONS = ["Unlimited hugs", "Late night calls", "One wish, granted", "Me, always"];
export const DEFAULT_CAPTIONS = [
  "Favorite Photo ❤️",
  "Looking Good ✨",
  "Just Vibing 🌙",
  "Today, Your Big Day 🎂",
  "That Look ✨",
  "Effortless 🖤",
];
export const DEFAULT_BALANCE: BirthdayBalance[] = [
  { label: "Smile", pct: 100 },
  { label: "Funny Moments", pct: 97 },
  { label: "Late Replies", pct: 89 },
  { label: "Kindness", pct: 100 },
];

export function defaultBirthday(): BirthdayData {
  return {
    date: "",
    age: 20,
    heroNote: DEFAULT_HERO_NOTE,
    signature: DEFAULT_SIGNATURE,
    prizeTitle: "UNLIMITED HUGS",
    prizeSub: "Valid forever, especially on difficult days",
    atmPin: "",
    atmHint: DEFAULT_ATM_HINT,
    memories: [],
    balance: DEFAULT_BALANCE.map((b) => ({ ...b })),
    giftText: DEFAULT_GIFT_TEXT,
    coupons: [...DEFAULT_COUPONS],
    song: null,
  };
}

/** "25 of a YYYY-MM-DD date" -> DDMM, used as the default ATM PIN */
export function pinFromDate(date: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  return m ? `${m[3]}${m[2]}` : "";
}

export const splitParagraphs = (text: string): string[] =>
  text
    .split(/\n\s*\n/)
    .map((t) => t.trim())
    .filter(Boolean);

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/** Defensive read of whatever the database returns. */
export function normalizeBirthday(raw: unknown): BirthdayData | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const base = defaultBirthday();

  const memories: BirthdayMemory[] = [];
  if (Array.isArray(r.memories)) {
    r.memories.slice(0, MAX_MEMORIES).forEach((m) => {
      const o = (m ?? {}) as Record<string, unknown>;
      const img = str(o.img, 1000);
      if (img) memories.push({ img, caption: str(o.caption, 80) });
    });
  }

  const balance: BirthdayBalance[] = [];
  if (Array.isArray(r.balance)) {
    r.balance.slice(0, BALANCE_ROWS).forEach((b) => {
      const o = (b ?? {}) as Record<string, unknown>;
      const label = str(o.label, 30);
      const pct = Math.max(0, Math.min(100, Math.round(Number(o.pct))));
      if (label && Number.isFinite(pct)) balance.push({ label, pct });
    });
  }

  const coupons = Array.isArray(r.coupons)
    ? r.coupons.slice(0, 4).map((c) => str(c, 40).trim()).filter(Boolean)
    : base.coupons;

  const s = (r.song ?? null) as Record<string, unknown> | null;
  const songUrl = s ? str(s.url, 1000) : "";

  const age = Math.round(Number(r.age));
  return {
    date: /^\d{4}-\d{2}-\d{2}$/.test(str(r.date, 10)) ? str(r.date, 10) : "",
    age: Number.isFinite(age) ? Math.max(1, Math.min(120, age)) : base.age,
    heroNote: str(r.heroNote, 300) || base.heroNote,
    signature: str(r.signature, 120) || base.signature,
    prizeTitle: str(r.prizeTitle, 40) || base.prizeTitle,
    prizeSub: str(r.prizeSub, 100),
    atmPin: /^\d{4}$/.test(str(r.atmPin, 4)) ? str(r.atmPin, 4) : "",
    atmHint: str(r.atmHint, 80) || base.atmHint,
    memories,
    balance: balance.length ? balance : base.balance,
    giftText: str(r.giftText, 1500) || base.giftText,
    coupons: coupons.length ? coupons : base.coupons,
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

/** What the public page hands to the birthday player (an iframe). */
export interface BirthdayView {
  username: string;
  slug: string;
  recipientName: string;
  senderName: string | null;
  senderGender: "male" | "female" | null;
  codeLength: number;
  hint: string | null;
  letter: string | null;
  data: BirthdayData;
}

/** The plain object sent to /bday-player/player.html (see config.js there). */
export function toPlayerConfig(v: BirthdayView) {
  const d = v.data;
  return {
    name: v.recipientName,
    age: d.age,
    date: d.date,
    codeLength: v.codeLength,
    hint: v.hint || DEFAULT_LOCK_HINT,
    heroNote: d.heroNote,
    paragraphs: splitParagraphs(v.letter || DEFAULT_LETTER),
    signature: d.signature,
    prizeTitle: d.prizeTitle,
    prizeSub: d.prizeSub,
    atmPin: d.atmPin || pinFromDate(d.date) || "0000",
    atmHint: d.atmHint,
    memories: d.memories,
    balance: d.balance.map((b) => ({ label: b.label, value: `${b.pct}%`, pct: b.pct })),
    giftParagraphs: splitParagraphs(d.giftText),
    coupons: d.coupons,
    song: d.song ? { title: d.song.title, url: d.song.url, cover: d.song.cover ?? null } : null,
    canReply: true,
  };
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad2 = (n: number) => String(n).padStart(2, "0");

/** "2026-08-25" -> "25 August 2026" (fixed English names, same on server and browser) */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${Number(m[3])} ${MONTH_NAMES[Number(m[2]) - 1] ?? ""} ${m[1]}` : "";
}

/**
 * From a date of birth: the next birthday (today counts) and the age they turn on it.
 * null = not a valid past date.
 */
export function nextBirthday(dob: string, now: Date = new Date()): { date: string; age: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (new Date(y, mo - 1, d) > today) return null; // born in the future
  let year = today.getFullYear();
  if (new Date(year, mo - 1, d) < today) year += 1;
  const age = year - y;
  if (age < 1 || age > 120) return null;
  const celebration = new Date(year, mo - 1, d); // Feb 29 in a non-leap year becomes 1 March
  return {
    date: `${celebration.getFullYear()}-${pad2(celebration.getMonth() + 1)}-${pad2(celebration.getDate())}`,
    age,
  };
}

/** Rebuild the date of birth from a saved celebration date + age (the date of birth itself is never stored). */
export function dobFromSaved(date: string, age: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  return m ? `${Number(m[1]) - age}-${m[2]}-${m[3]}` : "";
}
