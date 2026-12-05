"use client";

import { useEffect, useState } from "react";
import Link from "@/components/platform/LoadingLink";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { findSongCover } from "@/lib/songs";
import { mapPool, resizeImage, slugify } from "@/lib/form-utils";
import { FLOWER_DEFAULT_LETTER, FlowerData, MAX_FLOWER_PHOTOS, defaultFlower } from "@/lib/flower";
import type { Extras } from "@/lib/extras";
import { parseLyrics } from "@/lib/extras";
import SongsEditor, { EditableTrack, validateTracks } from "./SongsEditor";
import AsyncButton from "./AsyncButton";
import { BTN, BTN_LIGHT, CARD, INPUT } from "./ui";

export interface FlowerInitial {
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
  2: "Texts ✍️",
  3: "Pictures 📸",
  4: "Song 🎶",
};

/** A picture that is either already uploaded (url) or newly picked (file). */
interface Pic {
  id: string;
  url: string | null;
  file: File | null;
  preview: string | null;
}

const newId = () => `p-${crypto.randomUUID()}`;
const label = "text-sm font-semibold text-pink-800";

export default function FlowerForm({
  userId,
  username,
  initial,
}: {
  userId: string;
  username: string;
  initial?: FlowerInitial;
}) {
  const router = useRouter();
  const saved = initial?.extras?.flower ?? null;
  const base = defaultFlower();
  const [step, setStep] = useState<Step>(1);

  // ---- step 1: basics
  const [name, setName] = useState(initial?.recipient_name ?? "");
  const [from, setFrom] = useState(initial?.sender_name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [code, setCode] = useState(initial?.passcode ?? "");
  const [hint, setHint] = useState(initial?.hint ?? "");

  // ---- step 2: texts
  const [giftCaption, setGiftCaption] = useState(saved?.giftCaption ?? base.giftCaption);
  const [heroTitle, setHeroTitle] = useState(saved?.heroTitle ?? base.heroTitle);
  const [heroSub, setHeroSub] = useState(saved?.heroSub ?? base.heroSub);
  const [smile1, setSmile1] = useState(saved?.smileLines?.[0] ?? base.smileLines[0]);
  const [smile2, setSmile2] = useState(saved?.smileLines?.[1] ?? base.smileLines[1]);
  const [letter, setLetter] = useState(initial?.letter_text ?? FLOWER_DEFAULT_LETTER);
  const [footerTitle, setFooterTitle] = useState(saved?.footerTitle ?? base.footerTitle);
  const [footerFrom, setFooterFrom] = useState(saved?.footerFrom ?? base.footerFrom);

  // ---- step 3: pictures
  const [centre, setCentre] = useState<Pic | null>(
    saved?.centreImage ? { id: newId(), url: saved.centreImage, file: null, preview: null } : null,
  );
  const [photos, setPhotos] = useState<Pic[]>(() =>
    (saved?.photos ?? []).map((u) => ({ id: newId(), url: u, file: null, preview: null })),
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
      // free the local previews when leaving the form
      [centre, ...photos].forEach((p) => p?.preview && URL.revokeObjectURL(p.preview));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const onName = (v: string) => {
    setName(v);
    if (!slugTouched) setSlug(slugify(v));
  };

  const validate = (s: Step): string | null => {
    if (s === 1) {
      if (!name.trim()) return "Enter their name.";
      if (!/^[a-z0-9-]{2,40}$/.test(slug)) return "Path: 2–40 letters (a–z), numbers or dashes.";
      if (!/^[0-9]{4}$/.test(code)) return "The lock code must be exactly 4 digits.";
    }
    if (s === 2) {
      if (!letter.trim()) return "The letter can't be empty (use Reset to get the default back).";
      if (!smile1.trim() && !smile2.trim()) return "Write at least one line for the quote card.";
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

  const pickCentre = (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    if (centre?.preview) URL.revokeObjectURL(centre.preview);
    setCentre({ id: newId(), url: null, file: f, preview: URL.createObjectURL(f) });
  };
  const addPhotos = (files: FileList | null) => {
    if (!files) return;
    const picked = Array.from(files).slice(0, MAX_FLOWER_PHOTOS - photos.length);
    setPhotos((cur) => [
      ...cur,
      ...picked.map((f) => ({ id: newId(), url: null, file: f, preview: URL.createObjectURL(f) })),
    ]);
  };
  const removePhoto = (id: string) =>
    setPhotos((cur) => {
      const p = cur.find((x) => x.id === id);
      if (p?.preview) URL.revokeObjectURL(p.preview);
      return cur.filter((x) => x.id !== id);
    });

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

      const centreImage = centre ? (centre.file ? await upload(supabase, centre.file) : centre.url) : "";
      // up to 100 photos: upload 4 at a time, keep the order
      const uploaded = await mapPool(photos, 4, async (p) => (p.file ? await upload(supabase, p.file) : p.url));
      const photoUrls: string[] = uploaded.filter((u): u is string => !!u);

      const t = tracks[0];
      // keep the old thumbnail unless a new file was picked
      const songCover = t ? (t.coverFile ? await upload(supabase, t.coverFile) : t.cover) : null;
      const songLyrics = t ? parseLyrics(t.lyricsText).lines : [];
      const data: FlowerData = {
        giftCaption: giftCaption.trim() || base.giftCaption,
        heroTitle: heroTitle.trim() || base.heroTitle,
        heroSub: heroSub.trim() || base.heroSub,
        smileLines: [smile1.trim(), smile2.trim()],
        centreImage: centreImage ?? "",
        photos: photoUrls,
        footerTitle: footerTitle.trim() || base.footerTitle,
        footerFrom: footerFrom.trim() || base.footerFrom,
        song: t && t.audioUrl ? { title: t.title.trim(), artist: t.artist.trim(), url: t.audioUrl, cover: songCover, lyrics: songLyrics } : null,
      };

      const values = {
        template: "flower",
        extras: { flower: data } satisfies Extras,
        slug,
        recipient_name: name.trim(),
        sender_name: from.trim() || null,
        passcode: code,
        hint: hint.trim() || null,
        letter_text: letter.trim() === FLOWER_DEFAULT_LETTER.trim() ? null : letter.trim(),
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
            : c === "42703" || c === "PGRST204" || c === "23514" || /template/i.test(message)
              ? `Database not up to date: run supabase/schema.sql again in the Supabase SQL Editor. (${message})`
              : c === "42501"
                ? "You are signed out. Sign in again and retry."
                : `Could not save${c ? ` (${c})` : ""}: ${message || "unknown error"}`,
        );
        setSaving(false);
        return;
      }
      router.push(initial ? "/dashboard/template/flower" : `/dashboard/template/flower?share=${encodeURIComponent(slug)}`);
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
        <p className="text-xs font-semibold text-pink-500">🌸 Flower gift · Step {step} of 4</p>
        <h1 className="text-2xl font-bold text-pink-800">
          {step === 1 ? (initial ? "Edit flower gift" : "New flower gift") : STEP_TITLES[step]}
        </h1>

        {/* ================= STEP 1 ================= */}
        {step === 1 && (
          <div className="mt-5 space-y-4">
            <div>
              <label className={label}>Their name</label>
              <input className={INPUT} value={name} maxLength={40} onChange={(e) => onName(e.target.value)} placeholder="Who is this for?" />
            </div>
            <div>
              <label className={label}>Your name (optional)</label>
              <input className={INPUT} value={from} maxLength={40} onChange={(e) => setFrom(e.target.value)} placeholder="Your name" />
            </div>
            <div>
              <label className={label}>Link path</label>
              <div className="flex items-center gap-1 text-sm text-pink-500">
                <span className="shrink-0">/{username}/flower/</span>
                <input
                  className={INPUT}
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                  }}
                  placeholder="for-you"
                  maxLength={40}
                />
              </div>
            </div>
            <div>
              <label className={label}>Lock code (4 digits)</label>
              <input
                className={INPUT}
                inputMode="numeric"
                value={code}
                maxLength={4}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="1234"
              />
            </div>
            <div>
              <label className={label}>Lock hint (optional)</label>
              <input className={INPUT} value={hint} maxLength={120} onChange={(e) => setHint(e.target.value)} placeholder="e.g. the day we met" />
            </div>
          </div>
        )}

        {/* ================= STEP 2 ================= */}
        {step === 2 && (
          <div className="mt-5 space-y-5">
            <div>
              <label className={label}>Line under the gift box</label>
              <input className={INPUT} value={giftCaption} maxLength={80} onChange={(e) => setGiftCaption(e.target.value)} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={label}>Big title</label>
                <input className={INPUT} value={heroTitle} maxLength={80} onChange={(e) => setHeroTitle(e.target.value)} />
              </div>
              <div>
                <label className={label}>Small line under it</label>
                <input className={INPUT} value={heroSub} maxLength={120} onChange={(e) => setHeroSub(e.target.value)} />
              </div>
            </div>

            <div>
              <label className={label}>Quote card (2 lines)</label>
              <p className="text-xs text-pink-600">Put {"{braces}"} around a word to colour it, e.g. In your {"{smile}"}, I found my {"{peace}"}.</p>
              <input className={`${INPUT} mt-1`} value={smile1} maxLength={120} onChange={(e) => setSmile1(e.target.value)} />
              <input className={`${INPUT} mt-2`} value={smile2} maxLength={120} onChange={(e) => setSmile2(e.target.value)} />
            </div>

            <div>
              <label className={label}>Letter (opens after the lock)</label>
              <textarea
                className={`${INPUT} mt-1 min-h-[220px] leading-relaxed`}
                value={letter}
                maxLength={3000}
                onChange={(e) => setLetter(e.target.value)}
              />
              <div className="mt-1 flex items-center justify-between text-xs text-pink-500">
                <button type="button" className="underline cursor-pointer" onClick={() => setLetter(FLOWER_DEFAULT_LETTER)}>
                  Reset to default letter
                </button>
                <span>{letter.length}/3000</span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={label}>Closing title</label>
                <input className={INPUT} value={footerTitle} maxLength={80} onChange={(e) => setFooterTitle(e.target.value)} />
              </div>
              <div>
                <label className={label}>Closing line</label>
                <input className={INPUT} value={footerFrom} maxLength={80} onChange={(e) => setFooterFrom(e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 3 ================= */}
        {step === 3 && (
          <div className="mt-5 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-pink-800">💑 Picture in the middle (optional)</h2>
              <p className="text-sm text-pink-600">Shown under the big title. Leave empty to use the little drawing.</p>
              <div className="mt-2 flex items-center gap-3">
                {centre && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={centre.preview || centre.url || ""} alt="Middle picture" className="h-24 w-24 rounded-xl border border-pink-200 object-cover" />
                )}
                <label className="cursor-pointer rounded-full border-2 border-dashed border-pink-300 bg-pink-50 px-4 py-2 text-sm text-pink-600">
                  {centre ? "Change picture" : "🖼️ Choose picture"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      pickCentre(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
                {centre && (
                  <button
                    type="button"
                    className="cursor-pointer text-xs font-semibold text-rose-600 underline"
                    onClick={() => {
                      if (centre.preview) URL.revokeObjectURL(centre.preview);
                      setCentre(null);
                    }}
                  >
                    Use the drawing
                  </button>
                )}
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold text-pink-800">
                📸 Photo wall ({photos.length}/{MAX_FLOWER_PHOTOS})
              </h2>
              <p className="text-sm text-pink-600">The photos shown after unlocking. You can add none.</p>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((p) => (
                  <li key={p.id} className="rounded-2xl border border-pink-100 bg-white/90 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.preview || p.url || ""} alt="Photo" className="h-32 w-full rounded-xl border border-pink-200 object-cover" />
                    <button type="button" className="mt-1 cursor-pointer text-xs font-semibold text-rose-600 underline" onClick={() => removePhoto(p.id)}>
                      Remove
                    </button>
                  </li>
                ))}
                {photos.length < MAX_FLOWER_PHOTOS && (
                  <li>
                    <label className="flex h-full min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-pink-300 bg-pink-50 p-3 text-center text-sm text-pink-500">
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
          </div>
        )}

        {/* ================= STEP 4 ================= */}
        {step === 4 && <SongsEditor userId={userId} tracks={tracks} onTracksChange={setTracks} single />}

        {error && <p className="mt-4 text-sm text-rose-600">{error}</p>}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {step === 1 && (
            <>
              <button type="button" className={BTN} onClick={goNext}>
                Next: texts →
              </button>
              <Link href="/dashboard/template/flower" className={BTN_LIGHT}>
                Cancel
              </Link>
            </>
          )}
          {(step === 2 || step === 3) && (
            <>
              <button type="button" className={BTN} onClick={goNext}>
                {step === 2 ? "Next: pictures →" : "Next: song →"}
              </button>
              <button type="button" className={BTN_LIGHT} onClick={goBack}>
                ← Back
              </button>
            </>
          )}
          {step === 4 && (
            <>
              <AsyncButton className={BTN} onClick={save} loading={saving} minMs={0}>
                {saving ? "Saving…" : initial ? "Save changes" : "Create flower gift"}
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
