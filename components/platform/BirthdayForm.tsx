"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "@/components/platform/LoadingLink";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { findSongCover } from "@/lib/songs";
import { mapPool, resizeImage, slugify } from "@/lib/form-utils";
import {
  BALANCE_ROWS,
  BirthdayData,
  DEFAULT_ATM_HINT,
  DEFAULT_CAPTIONS,
  DEFAULT_COUPONS,
  DEFAULT_GIFT_TEXT,
  DEFAULT_HERO_NOTE,
  DEFAULT_LETTER,
  DEFAULT_LOCK_HINT,
  DEFAULT_SIGNATURE,
  DEFAULT_BALANCE,
  MAX_MEMORIES,
  dobFromSaved,
  formatDate,
  nextBirthday,
  pinFromDate,
} from "@/lib/birthday";
import type { Extras } from "@/lib/extras";
import { parseLyrics } from "@/lib/extras";
import SongsEditor, { EditableTrack, validateTracks } from "./SongsEditor";
import AsyncButton from "./AsyncButton";
import { BTN, BTN_LIGHT, CARD, INPUT } from "./ui";

export interface BirthdayInitial {
  id: string;
  slug: string;
  recipient_name: string;
  sender_name: string | null;
  passcode: string;
  hint: string | null;
  letter_text: string | null;
  extras: Extras | null;
}

type Step = 1 | 2 | 3 | 4;
const STEP_TITLES: Record<Step, string> = {
  1: "",
  2: "Messages ✍️",
  3: "Photos & balance 📸",
  4: "Song 🎶",
};

interface PhotoItem {
  id: string;
  /** already-uploaded URL (when editing) */
  url: string | null;
  file: File | null;
  /** local preview of a newly picked file */
  preview: string | null;
  caption: string;
}

const newId = () => `p-${crypto.randomUUID()}`;
const label = "text-sm font-semibold text-pink-800";

export default function BirthdayForm({
  userId,
  username,
  initial,
}: {
  userId: string;
  username: string;
  initial?: BirthdayInitial;
}) {
  const router = useRouter();
  const saved = initial?.extras?.birthday ?? null;
  const [step, setStep] = useState<Step>(1);

  // ---- step 1: basics
  const [name, setName] = useState(initial?.recipient_name ?? "");
  const [from, setFrom] = useState(initial?.sender_name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!initial);
  // Date of birth is only used here: the turning age and the celebration date are worked out from it.
  const [dob, setDob] = useState(saved ? dobFromSaved(saved.date, saved.age) : "");
  const [dobTouched, setDobTouched] = useState(false);
  const derived = useMemo(() => {
    // editing without touching the date of birth: keep what was saved
    if (saved && !dobTouched) return { date: saved.date, age: saved.age };
    return nextBirthday(dob);
  }, [dob, dobTouched, saved]);
  const [code, setCode] = useState(initial?.passcode ?? "");
  const [hint, setHint] = useState(initial?.hint ?? "");

  // ---- step 2: messages
  const [heroNote, setHeroNote] = useState(saved?.heroNote ?? DEFAULT_HERO_NOTE);
  const [letter, setLetter] = useState(initial?.letter_text ?? DEFAULT_LETTER);
  const [signature, setSignature] = useState(saved?.signature ?? DEFAULT_SIGNATURE);
  const [prizeTitle, setPrizeTitle] = useState(saved?.prizeTitle ?? "UNLIMITED HUGS");
  const [prizeSub, setPrizeSub] = useState(saved?.prizeSub ?? "Valid forever, especially on difficult days");
  const [giftText, setGiftText] = useState(saved?.giftText ?? DEFAULT_GIFT_TEXT);
  const [coupons, setCoupons] = useState<string[]>(() => {
    const base = saved?.coupons ?? DEFAULT_COUPONS;
    return Array.from({ length: 4 }, (_, i) => base[i] ?? "");
  });

  // ---- step 3: photo ATM
  const [atmPin, setAtmPin] = useState(saved?.atmPin ?? "");
  const [pinTouched, setPinTouched] = useState(!!saved?.atmPin);
  const [atmHint, setAtmHint] = useState(saved?.atmHint ?? DEFAULT_ATM_HINT);
  const [photos, setPhotos] = useState<PhotoItem[]>(() =>
    (saved?.memories ?? []).map((m) => ({ id: newId(), url: m.img, file: null, preview: null, caption: m.caption })),
  );
  const [balance, setBalance] = useState(() =>
    Array.from({ length: BALANCE_ROWS }, (_, i) => {
      const b = saved?.balance?.[i] ?? DEFAULT_BALANCE[i];
      return { label: b.label, pct: String(b.pct) };
    }),
  );

  // ---- step 4: one song
  const [tracks, setTracks] = useState<EditableTrack[]>(() =>
    saved?.song
      ? [
          {
            id: newId(),
            sourceId: null,
            title: saved.song.title,
            artist: saved.song.artist,
            audioUrl: saved.song.url,
            cover: saved.song.cover ?? null,
            coverFile: null,
            lyricsText: saved.song.lyrics?.length ? JSON.stringify(saved.song.lyrics, null, 2) : "",
          },
        ]
      : [],
  );

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Old surprises were saved without a thumbnail: look it up again from the song link.
  useEffect(() => {
    const t = tracks[0];
    if (!t || t.cover || !t.audioUrl) return;
    const url = t.audioUrl;
    findSongCover(createClient(), url)
      .then((m) => {
        if (!m) return;
        setTracks((prev) =>
          prev.map((x) => (x.audioUrl === url && !x.cover && !x.coverFile ? { ...x, cover: m.cover, lyricsText: x.lyricsText || (m.lyrics.length ? JSON.stringify(m.lyrics, null, 2) : "") } : x)),
        );
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  useEffect(
    () => () => {
      photos.forEach((p) => p.preview && URL.revokeObjectURL(p.preview));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const onName = (v: string) => {
    setName(v);
    if (!slugTouched) setSlug(slugify(v));
  };
  const onDob = (v: string) => {
    setDob(v);
    setDobTouched(true);
    const next = nextBirthday(v);
    if (!pinTouched && next) setAtmPin(pinFromDate(next.date));
  };

  const validate = (s: Step): string | null => {
    if (s === 1) {
      if (!name.trim()) return "Enter their name.";
      if (!/^[a-z0-9-]{2,40}$/.test(slug)) return "Path: 2–40 letters (a–z), numbers or dashes.";
      if (!derived) return "Choose a valid date of birth (in the past).";
      if (!/^[0-9]{4,8}$/.test(code)) return "The lock code must be 4 to 8 digits.";
    }
    if (s === 2) {
      if (!letter.trim()) return "The letter can't be empty (use Reset to get the default back).";
      if (!prizeTitle.trim()) return "Enter the scratch card prize.";
      if (!giftText.trim()) return "The final message can't be empty.";
    }
    if (s === 3) {
      if (!/^[0-9]{4}$/.test(atmPin)) return "The ATM PIN must be exactly 4 digits.";
      if (photos.length === 0) return "Add at least one photo for the Photo ATM.";
      for (const [i, b] of balance.entries()) {
        const n = Number(b.pct);
        if (!b.label.trim()) return `Balance row ${i + 1}: enter a label.`;
        if (!Number.isFinite(n) || n < 0 || n > 100) return `Balance row ${i + 1}: use a percent from 0 to 100.`;
      }
    }
    if (s === 4) return validateTracks(tracks);
    return null;
  };

  const goNext = () => {
    const problem = validate(step);
    if (problem) return setError(problem);
    setError("");
    setStep((step + 1) as Step);
    window.scrollTo({ top: 0 });
  };
  const goBack = () => {
    setError("");
    setStep((step - 1) as Step);
    window.scrollTo({ top: 0 });
  };

  const addPhotos = (files: FileList | null) => {
    if (!files) return;
    const room = MAX_MEMORIES - photos.length;
    const picked = Array.from(files).slice(0, room);
    setPhotos((cur) => [
      ...cur,
      ...picked.map((f, i) => ({
        id: newId(),
        url: null,
        file: f,
        preview: URL.createObjectURL(f),
        caption: DEFAULT_CAPTIONS[(cur.length + i) % DEFAULT_CAPTIONS.length],
      })),
    ]);
  };
  const removePhoto = (id: string) =>
    setPhotos((cur) => {
      const p = cur.find((x) => x.id === id);
      if (p?.preview) URL.revokeObjectURL(p.preview);
      return cur.filter((x) => x.id !== id);
    });
  const patchPhoto = (id: string, caption: string) =>
    setPhotos((cur) => cur.map((p) => (p.id === id ? { ...p, caption } : p)));

  const upload = async (supabase: ReturnType<typeof createClient>, file: File) => {
    const blob = await resizeImage(file);
    const path = `${userId}/${crypto.randomUUID()}.jpg`;
    const { error } = await supabase.storage.from("photos").upload(path, blob, { contentType: "image/jpeg" });
    if (error) throw error;
    return supabase.storage.from("photos").getPublicUrl(path).data.publicUrl;
  };

  const save = async () => {
    setError("");
    for (const s of [1, 2, 3, 4] as Step[]) {
      const problem = validate(s);
      if (problem) {
        setStep(s);
        return setError(problem);
      }
    }

    setSaving(true);
    try {
      const supabase = createClient();

      // up to 100 photos: upload 4 at a time, keep the order
      const imgs = await mapPool(photos, 4, async (p) => (p.file ? await upload(supabase, p.file) : p.url));
      const memories: BirthdayData["memories"] = [];
      photos.forEach((p, i) => {
        const img = imgs[i];
        if (img) memories.push({ img, caption: p.caption.trim() });
      });

      const t = tracks[0];
      // keep the old thumbnail unless a new file was picked
      const songCover = t ? (t.coverFile ? await upload(supabase, t.coverFile) : t.cover) : null;
      const songLyrics = t ? parseLyrics(t.lyricsText).lines : [];
      const data: BirthdayData = {
        date: derived!.date,
        age: derived!.age,
        heroNote: heroNote.trim() || DEFAULT_HERO_NOTE,
        signature: signature.trim() || DEFAULT_SIGNATURE,
        prizeTitle: prizeTitle.trim(),
        prizeSub: prizeSub.trim(),
        atmPin,
        atmHint: atmHint.trim() || DEFAULT_ATM_HINT,
        memories,
        balance: balance.map((b) => ({ label: b.label.trim(), pct: Math.round(Number(b.pct)) })),
        giftText: giftText.trim(),
        coupons: coupons.map((c) => c.trim()).filter(Boolean),
        song: t && t.audioUrl ? { title: t.title.trim(), artist: t.artist.trim(), url: t.audioUrl, cover: songCover, lyrics: songLyrics } : null,
      };

      const values = {
        template: "birthday",
        extras: { birthday: data } satisfies Extras,
        slug,
        recipient_name: name.trim(),
        sender_name: from.trim() || null,
        passcode: code,
        hint: hint.trim() || null,
        letter_text: letter.trim() === DEFAULT_LETTER.trim() ? null : letter.trim(),
        receiver_gender: null,
        sender_photo: null,
        receiver_photo: null,
      };

      const result = initial
        ? await supabase.from("surprises").update(values).eq("id", initial.id)
        : await supabase.from("surprises").insert({ ...values, owner_id: userId });

      if (result.error) {
        const { code: c, message, details, hint: h } = result.error;
        console.error("Save failed:", { code: c, message, details, hint: h });
        setError(
          c === "23505"
            ? "You already use that path in this template. Go back and pick another (other templates can reuse it)."
            : c === "42703" || c === "PGRST204" || c === "23514" || /template|passcode/i.test(message)
              ? `Database not up to date: run supabase/schema.sql again in the Supabase SQL Editor. (${message})`
              : c === "42501"
                ? "You are signed out. Sign in again and retry."
                : `Could not save${c ? ` (${c})` : ""}: ${message || "unknown error"}`,
        );
        setSaving(false);
        return;
      }
      router.push(initial ? "/dashboard/template/birthday" : `/dashboard/template/birthday?share=${encodeURIComponent(slug)}`);
      router.refresh();
    } catch (e) {
      console.error(e);
      setError("Photo upload failed. Try a different image.");
      setSaving(false);
    }
  };

  return (
    <main className="flex items-start justify-center">
      <div className={CARD}>
        <p className="text-xs font-semibold text-pink-500">🎂 Birthday letter · Step {step} of 4</p>
        <h1 className="text-2xl font-bold text-pink-800">
          {step === 1 ? (initial ? "Edit birthday letter" : "New birthday letter") : STEP_TITLES[step]}
        </h1>

        {/* ================= STEP 1 ================= */}
        {step === 1 && (
          <div className="mt-5 space-y-4">
            <div>
              <label className={label}>Name (used in greetings)</label>
              <input className={INPUT} value={name} maxLength={40} onChange={(e) => onName(e.target.value)} placeholder="Birthday person's name" />
            </div>

            <div>
              <label className={label}>Your name (optional)</label>
              <input className={INPUT} value={from} maxLength={40} onChange={(e) => setFrom(e.target.value)} placeholder="Your name" />
            </div>

            <div>
              <label className={label}>Link path</label>
              <div className="flex items-center gap-1 text-sm text-pink-500">
                <span className="shrink-0">/{username}/birthday-wish/</span>
                <input
                  className={INPUT}
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                  }}
                  placeholder="happy-birthday"
                  maxLength={40}
                />
              </div>
            </div>

            <div>
              <label className={label}>Date of birth</label>
              <input className={INPUT} type="date" value={dob} onChange={(e) => onDob(e.target.value)} />
              <p className="mt-1 text-sm text-pink-600">
                {derived ? (
                  <>
                    🎂 Turns <b>{derived.age}</b> on <b>{formatDate(derived.date)}</b> (worked out automatically).
                  </>
                ) : (
                  "The age they are turning and the birthday date are worked out from this."
                )}
              </p>
            </div>

            <div>
              <label className={label}>Lock code (4–8 digits)</label>
              <input
                className={INPUT}
                inputMode="numeric"
                value={code}
                maxLength={8}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="25082006"
              />
            </div>

            <div>
              <label className={label}>Lock hint (shown on the lock screen)</label>
              <input className={INPUT} value={hint} maxLength={120} onChange={(e) => setHint(e.target.value)} placeholder={DEFAULT_LOCK_HINT} />
            </div>
          </div>
        )}

        {/* ================= STEP 2 ================= */}
        {step === 2 && (
          <div className="mt-5 space-y-5">
            <div>
              <label className={label}>Welcome note (under the big “Happiest Birthday”)</label>
              <textarea className={`${INPUT} min-h-[84px]`} value={heroNote} maxLength={300} onChange={(e) => setHeroNote(e.target.value)} />
            </div>

            <div>
              <label className={label}>Letter</label>
              <p className="text-xs text-pink-600">
                Leave a blank line between paragraphs. It opens with “My dearest {name.trim().toUpperCase() || "…"},”.
              </p>
              <textarea
                className={`${INPUT} mt-1 min-h-[220px] leading-relaxed`}
                value={letter}
                maxLength={3000}
                onChange={(e) => setLetter(e.target.value)}
              />
              <div className="mt-1 flex items-center justify-between text-xs text-pink-500">
                <button type="button" className="underline cursor-pointer" onClick={() => setLetter(DEFAULT_LETTER)}>
                  Reset to default letter
                </button>
                <span>{letter.length}/3000</span>
              </div>
            </div>

            <div>
              <label className={label}>Letter sign-off</label>
              <input className={INPUT} value={signature} maxLength={120} onChange={(e) => setSignature(e.target.value)} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={label}>Scratch card prize</label>
                <input className={INPUT} value={prizeTitle} maxLength={40} onChange={(e) => setPrizeTitle(e.target.value)} />
              </div>
              <div>
                <label className={label}>Prize small text</label>
                <input className={INPUT} value={prizeSub} maxLength={100} onChange={(e) => setPrizeSub(e.target.value)} />
              </div>
            </div>

            <div>
              <label className={label}>Final message (after opening the gift)</label>
              <textarea className={`${INPUT} mt-1 min-h-[150px]`} value={giftText} maxLength={1500} onChange={(e) => setGiftText(e.target.value)} />
              <button type="button" className="mt-1 cursor-pointer text-xs text-pink-500 underline" onClick={() => setGiftText(DEFAULT_GIFT_TEXT)}>
                Reset to default message
              </button>
            </div>

            <div>
              <label className={label}>Gift coupons (up to 4)</label>
              <div className="mt-1 grid gap-2 sm:grid-cols-2">
                {coupons.map((c, i) => (
                  <input
                    key={i}
                    className={INPUT}
                    value={c}
                    maxLength={40}
                    placeholder={DEFAULT_COUPONS[i]}
                    onChange={(e) => setCoupons(coupons.map((x, j) => (j === i ? e.target.value : x)))}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 3 ================= */}
        {step === 3 && (
          <div className="mt-5 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-pink-800">
                📸 Photo ATM ({photos.length}/{MAX_MEMORIES})
              </h2>
              <p className="text-sm text-pink-600">The photos she or he sees at the “Photo Bank”. Add 1 to {MAX_MEMORIES}.</p>

              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {photos.map((p) => (
                  <li key={p.id} className="rounded-2xl border border-pink-100 bg-white/90 p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.preview || p.url || ""} alt="Photo" className="h-40 w-full rounded-xl border border-pink-200 object-cover" />
                    <input
                      className={`${INPUT} mt-2 !min-h-10 !py-2 text-sm`}
                      value={p.caption}
                      maxLength={80}
                      placeholder="Caption"
                      onChange={(e) => patchPhoto(p.id, e.target.value)}
                    />
                    <button type="button" className="mt-2 cursor-pointer text-xs font-semibold text-rose-600 underline" onClick={() => removePhoto(p.id)}>
                      Remove photo
                    </button>
                  </li>
                ))}
                {photos.length < MAX_MEMORIES && (
                  <li>
                    <label className="flex h-full min-h-40 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-pink-300 bg-pink-50 p-4 text-center text-sm text-pink-500">
                      🖼️ Add photos
                      <span className="text-xs">you can choose several</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          addPhotos(e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </li>
                )}
              </ul>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={label}>ATM PIN (4 digits)</label>
                <input
                  className={INPUT}
                  inputMode="numeric"
                  value={atmPin}
                  maxLength={4}
                  onChange={(e) => {
                    setPinTouched(true);
                    setAtmPin(e.target.value.replace(/\D/g, ""));
                  }}
                  placeholder="2508"
                />
                <p className="mt-1 text-xs text-pink-500">Filled from the birthday date (day + month). You can change it.</p>
              </div>
              <div>
                <label className={label}>PIN hint</label>
                <input className={INPUT} value={atmHint} maxLength={80} onChange={(e) => setAtmHint(e.target.value)} />
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold text-pink-800">💖 Love balance</h2>
              <p className="text-sm text-pink-600">Four rows shown in the ATM (label and percent).</p>
              <div className="mt-2 space-y-2">
                {balance.map((b, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      className={INPUT}
                      value={b.label}
                      maxLength={30}
                      onChange={(e) => setBalance(balance.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                    />
                    <input
                      className={`${INPUT} !w-24`}
                      inputMode="numeric"
                      value={b.pct}
                      maxLength={3}
                      onChange={(e) => setBalance(balance.map((x, j) => (j === i ? { ...x, pct: e.target.value.replace(/\D/g, "") } : x)))}
                    />
                    <span className="text-sm text-pink-500">%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 4 ================= */}
        {step === 4 && <SongsEditor userId={userId} tracks={tracks} onTracksChange={setTracks} single />}

        {error && <p className="mt-4 text-sm text-rose-600">{error}</p>}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {step === 1 && (
            <>
              <button type="button" className={BTN} onClick={goNext}>
                Next: messages →
              </button>
              <Link href="/dashboard/template/birthday" className={BTN_LIGHT}>
                Cancel
              </Link>
            </>
          )}
          {(step === 2 || step === 3) && (
            <>
              <button type="button" className={BTN} onClick={goNext}>
                {step === 2 ? "Next: photos →" : "Next: song →"}
              </button>
              <button type="button" className={BTN_LIGHT} onClick={goBack}>
                ← Back
              </button>
            </>
          )}
          {step === 4 && (
            <>
              <AsyncButton className={BTN} onClick={save} loading={saving} minMs={0}>
                {saving ? "Saving…" : initial ? "Save changes" : "Create birthday letter"}
              </AsyncButton>
              <button type="button" className={BTN_LIGHT} onClick={goBack} disabled={saving}>
                ← Back
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
