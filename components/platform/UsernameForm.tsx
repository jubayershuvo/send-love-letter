"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import GenderPicker, { Gender } from "./GenderPicker";
import AsyncButton from "./AsyncButton";
import { BTN, CARD, INPUT } from "./ui";

interface Props {
  userId: string;
  /** Set when the profile already exists but has no gender yet. */
  existingUsername?: string;
}

export default function UsernameForm({ userId, existingUsername }: Props) {
  const router = useRouter();
  const [username, setUsername] = useState(existingUsername ?? "");
  const [gender, setGender] = useState<Gender | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(value)) {
      setError("Use 3–20 letters, numbers or underscore.");
      return;
    }
    if (!gender) {
      setError("Please choose your gender.");
      return;
    }
    setSaving(true);
    setError("");
    const supabase = createClient();
    const { error } = existingUsername
      ? await supabase.from("profiles").update({ gender }).eq("id", userId)
      : await supabase.from("profiles").insert({ id: userId, username: value, gender });
    if (error) {
      console.error("Profile save failed:", error);
      if (error.code === "23505") setError("That username is taken.");
      else if (error.code === "23514") setError("That username is reserved or invalid, try another.");
      else if (error.code === "42P01" || error.code === "PGRST205" || error.code === "42703" || error.code === "PGRST204")
        setError("Database not up to date: run supabase/schema.sql again in the Supabase SQL Editor.");
      else if (error.code === "42501") setError("Permission denied (RLS). Re-run supabase/schema.sql, then sign out and in again.");
      else if (error.code === "23503") setError("Your login session is out of date. Sign out and sign in again.");
      else setError(`Could not save: ${error.message}`);
      setSaving(false);
      return;
    }
    router.refresh();
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={submit} className={`${CARD} max-w-md`}>
        <h1 className="text-2xl font-bold text-pink-800">
          {existingUsername ? "One more thing" : "Create your profile"}
        </h1>
        <p className="mt-1 text-sm text-pink-600">Your username becomes part of your share links.</p>

        <label className="mt-5 block text-sm font-semibold text-pink-800">Username</label>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-pink-500">/</span>
          <input
            className={INPUT}
            value={username}
            disabled={!!existingUsername}
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
            placeholder="yourname"
            maxLength={20}
            autoFocus={!existingUsername}
          />
        </div>

        <label className="mt-5 block text-sm font-semibold text-pink-800">I am</label>
        <div className="mt-1">
          <GenderPicker value={gender} onChange={setGender} />
        </div>

        {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
        <AsyncButton type="submit" className={`${BTN} mt-5 w-full`} loading={saving}>
          {saving ? "Saving…" : "Continue"}
        </AsyncButton>
      </form>
    </main>
  );
}
