"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { resizeImage, slugify } from "@/lib/form-utils";
import { config } from "@/data/config";
import { Extras, FlowerExtra, TrackExtra, parseLyrics } from "@/lib/extras";
import GenderPicker, { Gender } from "./GenderPicker";
import FlowerEditor, { EditableFlower, defaultFlowers } from "./FlowerEditor";
import SongsEditor, { EditableBg, EditableTrack, emptyBg, validateTracks } from "./SongsEditor";
import { BTN, BTN_LIGHT, CARD, INPUT } from "./ui";

export interface SurpriseInitial {
  id: string;
  slug: string;
  recipient_name: string;
  sender_name: string | null;
  passcode: string;
  receiver_gender: Gender | null;
  hint: string | null;
  letter_text: string | null;
  sender_photo: string | null;
  receiver_photo: string | null;
  extras: Extras | null;
}

type Step = 1 | 2 | 3 | 4;
const STEP_TITLES: Record<Step, string> = {
  1: "",
  2: "Flowers 🌷",
  3: "Songs 🎶",
  4: "Write the letter 💌",
};

interface Props {
  userId: string;
  username: string;
  senderGender: Gender;
  initial?: SurpriseInitial;
}

const defaultPhoto = (g: Gender | null) => (g === "male" ? "/assets/boy.jpg" : "/assets/girl.jpg");
const DEFAULT_LETTER = config.letter.paragraphs.join("\n\n");

function PhotoPicker({
  label,
  fallback,
  current,
  onPick,
}: {
  label: string;
  fallback: string;
  current: string | null;
  onPick: (file: File) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  return (
    <label className="flex flex-col items-center gap-2 cursor-pointer">
      <span className="text-sm font-semibold text-pink-800">{label}</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={preview || current || fallback}
        alt={label}
        className="h-28 w-28 rounded-2xl object-cover border-2 border-pink-200 shadow"
      />
      <span className="text-xs text-pink-500 underline">Choose photo</span>
      <input
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setPreview(URL.createObjectURL(file));
          onPick(file);
        }}
      />
    </label>
  );
}

export default function SurpriseForm({ userId, username, senderGender, initial }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);

  // step 1
  const [name, setName] = useState(initial?.recipient_name ?? "");
  const [receiverGender, setReceiverGender] = useState<Gender | null>(initial?.receiver_gender ?? null);
  const [from, setFrom] = useState(initial?.sender_name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [code, setCode] = useState(initial?.passcode ?? "");
  const [hint, setHint] = useState(initial?.hint ?? "");
  const [myFile, setMyFile] = useState<File | null>(null);
  const [theirFile, setTheirFile] = useState<File | null>(null);

  // step 2: six flowers (line + photo each)
  const [flowers, setFlowers] = useState<EditableFlower[]>(() => {
    const base = defaultFlowers();
    const saved = initial?.extras?.flowers;
    if (!saved) return base;
    return base.map((f, i) => ({
      text: saved[i]?.text?.trim() || f.text,
      photo: saved[i]?.photo ?? null,
      file: null,
    }));
  });

  // step 3: initial audio + playlist
  const [bg, setBg] = useState<EditableBg>(() => {
    const b = initial?.extras?.bgSong;
    return b ? { title: b.title, url: b.url, file: null } : emptyBg();
  });
  const [tracks, setTracks] = useState<EditableTrack[]>(() =>
    (initial?.extras?.tracks ?? []).map((t) => ({
      id: t.id,
      sourceId: null,
      title: t.title,
      artist: t.artist,
      audioUrl: t.audioUrl,
      audioFile: null,
      cover: t.cover,
      coverFile: null,
      lyricsText: t.lyrics.length ? JSON.stringify(t.lyrics, null, 2) : "",
    })),
  );

  // step 4
  const [letter, setLetter] = useState(initial?.letter_text ?? DEFAULT_LETTER);

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const onName = (v: string) => {
    setName(v);
    if (!slugTouched) setSlug(slugify(v));
  };

  const goNext = () => {
    setError("");
    if (!name.trim()) return setError("Enter their name.");
    if (!receiverGender) return setError("Choose their gender.");
    if (!/^[a-z0-9-]{2,40}$/.test(slug)) return setError("Path: 2–40 letters (a–z), numbers or dashes.");
    if (!/^[0-9]{3,8}$/.test(code)) return setError("Code must be 3–8 digits.");
    setStep(2);
    window.scrollTo({ top: 0 });
  };

  const goTo = (next: Step) => {
    setError("");
    if (step === 3 && next === 4) {
      const problem = validateTracks(tracks);
      if (problem) return setError(problem);
    }
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  const upload = async (supabase: ReturnType<typeof createClient>, file: File) => {
    const blob = await resizeImage(file);
    const path = `${userId}/${crypto.randomUUID()}.jpg`;
    const { error } = await supabase.storage.from("photos").upload(path, blob, { contentType: "image/jpeg" });
    if (error) throw error;
    return supabase.storage.from("photos").getPublicUrl(path).data.publicUrl;
  };

  const uploadAudio = async (supabase: ReturnType<typeof createClient>, file: File) => {
    const ext = (file.name.split(".").pop() || "mp3").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "mp3";
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage
      .from("audio")
      .upload(path, file, { contentType: file.type || "audio/mpeg" });
    if (error) throw error;
    return supabase.storage.from("audio").getPublicUrl(path).data.publicUrl;
  };

  const save = async () => {
    setError("");
    const text = letter.trim();
    if (!text) return setError("The letter can't be empty (use Reset to get the default back).");

    setSaving(true);
    try {
      const supabase = createClient();
      const sender_photo = myFile ? await upload(supabase, myFile) : initial?.sender_photo ?? null;
      const receiver_photo = theirFile ? await upload(supabase, theirFile) : initial?.receiver_photo ?? null;

      // ---- flowers
      const flowersOut: FlowerExtra[] = [];
      for (let i = 0; i < flowers.length; i++) {
        const f = flowers[i];
        const photo = f.file ? await upload(supabase, f.file) : f.photo;
        flowersOut.push({ text: f.text.trim() || config.bouquet.notes[i]?.text || "", photo });
      }

      // ---- initial audio
      const bgUrl = bg.file ? await uploadAudio(supabase, bg.file) : bg.url;

      // ---- playlist
      const tracksOut: TrackExtra[] = [];
      for (const t of tracks) {
        tracksOut.push({
          id: t.id,
          title: t.title.trim(),
          artist: t.artist.trim(),
          audioUrl: t.audioFile ? await uploadAudio(supabase, t.audioFile) : (t.audioUrl as string),
          cover: t.coverFile ? await upload(supabase, t.coverFile) : t.cover,
          lyrics: parseLyrics(t.lyricsText).lines,
        });
      }

      const extras: Extras = {
        flowers: flowersOut,
        bgSong: bgUrl ? { title: bg.title.trim() || bg.file?.name || "", url: bgUrl } : null,
        tracks: tracksOut.length ? tracksOut : null,
      };

      const values = {
        extras,
        slug,
        recipient_name: name.trim(),
        receiver_gender: receiverGender,
        sender_name: from.trim() || null,
        passcode: code,
        hint: hint.trim() || null,
        letter_text: text === DEFAULT_LETTER.trim() ? null : text,
        sender_photo,
        receiver_photo,
      };

      const result = initial
        ? await supabase.from("surprises").update(values).eq("id", initial.id)
        : await supabase.from("surprises").insert({ ...values, owner_id: userId });

      if (result.error) {
        console.error("Save failed:", result.error);
        const c = result.error.code;
        setError(
          c === "23505"
            ? "You already use that path. Go back and pick another."
            : c === "42703" || c === "PGRST204"
              ? "Database not up to date: run supabase/schema.sql again in the Supabase SQL Editor."
              : `Could not save: ${result.error.message}`,
        );
        setSaving(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch (e) {
      console.error(e);
      setError("Upload failed. Check your photo / audio files (audio max 15 MB) and try again.");
      setSaving(false);
    }
  };

  const label = "text-sm font-semibold text-pink-800";

  return (
    <main className="min-h-screen flex items-start justify-center p-4 pt-10">
      <div className={CARD}>
        <p className="text-xs font-semibold text-pink-500">Step {step} of 4</p>
        <h1 className="text-2xl font-bold text-pink-800">
          {step === 1 ? (initial ? "Edit surprise" : "New surprise") : STEP_TITLES[step]}
        </h1>

        {step === 1 && (
          <div className="mt-5 space-y-4">
            <div>
              <label className={label}>Name (used in greetings)</label>
              <input className={INPUT} value={name} maxLength={40} onChange={(e) => onName(e.target.value)} placeholder="Name of the person" />
            </div>

            <div>
              <label className={label}>Their gender</label>
              <div className="mt-1">
                <GenderPicker value={receiverGender} onChange={setReceiverGender} />
              </div>
            </div>

            <div>
              <label className={label}>Your name (letter signature, optional)</label>
              <input className={INPUT} value={from} maxLength={40} onChange={(e) => setFrom(e.target.value)} placeholder="Your name" />
            </div>

            <div>
              <label className={label}>Link path</label>
              <div className="flex items-center gap-1 text-sm text-pink-500">
                <span className="shrink-0">/{username}/</span>
                <input
                  className={INPUT}
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                  }}
                  placeholder="my-surprise"
                  maxLength={40}
                />
              </div>
            </div>

            <div>
              <label className={label}>Lock code (3–8 digits)</label>
              <input
                className={INPUT}
                inputMode="numeric"
                value={code}
                maxLength={8}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="1024"
              />
            </div>

            <div>
              <label className={label}>Code hint message (shown under “Need a hint?”)</label>
              <input
                className={INPUT}
                value={hint}
                maxLength={120}
                onChange={(e) => setHint(e.target.value)}
                placeholder="The day we first met (DDMM)"
              />
            </div>

            <div className="flex items-start justify-around pt-2">
              <PhotoPicker label="Your photo" fallback={defaultPhoto(senderGender)} current={initial?.sender_photo ?? null} onPick={setMyFile} />
              <PhotoPicker
                label={`${name.trim() || "Their"} photo`}
                fallback={defaultPhoto(receiverGender)}
                current={initial?.receiver_photo ?? null}
                onPick={setTheirFile}
              />
            </div>
          </div>
        )}

        {step === 2 && <FlowerEditor flowers={flowers} onChange={setFlowers} />}

        {step === 3 && <SongsEditor bg={bg} onBgChange={setBg} tracks={tracks} onTracksChange={setTracks} />}

        {step === 4 && (
          <div className="mt-4">
            <p className="text-sm text-pink-600">
              Write your own letter. Leave a blank line between paragraphs. It opens with “Dear {name.trim() || "…"},” and
              ends with your signature.
            </p>
            <textarea
              className={`${INPUT} mt-3 min-h-[280px] leading-relaxed`}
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
        )}

        {error && <p className="mt-4 text-sm text-rose-600">{error}</p>}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {step === 1 && (
            <>
              <button type="button" className={BTN} onClick={goNext}>
                Next: flowers →
              </button>
              <Link href="/dashboard" className={BTN_LIGHT}>
                Cancel
              </Link>
            </>
          )}
          {(step === 2 || step === 3) && (
            <>
              <button type="button" className={BTN} onClick={() => goTo((step + 1) as Step)}>
                {step === 2 ? "Next: songs →" : "Next: letter →"}
              </button>
              <button type="button" className={BTN_LIGHT} onClick={() => goTo((step - 1) as Step)}>
                ← Back
              </button>
            </>
          )}
          {step === 4 && (
            <>
              <button type="button" className={BTN} onClick={save} disabled={saving}>
                {saving ? "Saving…" : initial ? "Save changes" : "Create surprise"}
              </button>
              <button type="button" className={BTN_LIGHT} onClick={() => goTo(3)} disabled={saving}>
                ← Back
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
