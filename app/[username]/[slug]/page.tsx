import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LoveApp from "@/components/LoveApp";
import { SurpriseProvider, SurpriseData } from "@/lib/surprise-context";
import { createClient } from "@/lib/supabase/server";
import { normalizeExtras } from "@/lib/extras";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ username: string; slug: string }> };

async function load(username: string, slug: string): Promise<SurpriseData | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_public_surprise", {
    p_username: username,
    p_slug: slug,
  });
  const row = Array.isArray(data) ? data[0] : data;
  if (error || !row) return null;
  const senderGender: "male" | "female" | null = row.sender_gender ?? null;
  const receiverGender: "male" | "female" | null = row.receiver_gender ?? null;
  const defaultPhoto = (g: string | null) => (g === "male" ? "/assets/boy.jpg" : "/assets/girl.jpg");
  const senderPhoto = row.sender_photo || defaultPhoto(senderGender);
  const receiverPhoto = row.receiver_photo || defaultPhoto(receiverGender);
  // Lock screen layout (any gender): the receiver's photo is the TOP frame ("rightPhoto"),
  // the sender's own photo ("Your photo") is the BOTTOM frame ("leftPhoto").
  // Custom flowers / songs. If the SQL migration was not run yet this simply returns nothing.
  const { data: extrasRaw } = await supabase.rpc("get_public_surprise_extras", {
    p_username: username,
    p_slug: slug,
  });
  const extras = normalizeExtras(extrasRaw);
  const paragraphs = row.letter_text
    ? String(row.letter_text).split(/\n\s*\n/).map((t: string) => t.trim()).filter(Boolean)
    : null;
  return {
    username: username.toLowerCase(),
    slug: slug.toLowerCase(),
    recipientName: row.recipient_name,
    senderName: row.sender_name,
    leftPhoto: senderPhoto, // bottom frame: your photo
    rightPhoto: receiverPhoto, // top frame: receiver photo
    codeLength: row.code_length,
    hint: row.hint || null,
    letterParagraphs: paragraphs && paragraphs.length ? paragraphs : null,
    senderGender,
    receiverGender,
    flowers: extras?.flowers && extras.flowers.length ? extras.flowers : null,
    bgSongUrl: extras?.bgSong?.url ?? null,
    tracks: extras?.tracks && extras.tracks.length ? extras.tracks : null,
  };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { username, slug } = await params;
  const s = await load(username, slug);
  return { title: s ? `A Special Surprise For ${s.recipientName} 💖` : "Surprise not found" };
}

export default async function SurprisePage({ params }: Params) {
  const { username, slug } = await params;
  const surprise = await load(username, slug);
  if (!surprise) notFound();

  return (
    <SurpriseProvider value={surprise}>
      <LoveApp />
    </SurpriseProvider>
  );
}
