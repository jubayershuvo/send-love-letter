import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import LoveApp from "@/components/LoveApp";
import BirthdayExperience from "@/components/BirthdayExperience";
import FlowerExperience from "@/components/FlowerExperience";
import { FlowerView, defaultFlower } from "@/lib/flower";
import { SurpriseProvider, SurpriseData } from "@/lib/surprise-context";
import { createClient } from "@/lib/supabase/server";
import { normalizeExtras } from "@/lib/extras";
import { BirthdayView, Template, defaultBirthday, isTemplate, surprisePath } from "@/lib/birthday";

type Loaded =
  | { template: "love"; data: SurpriseData }
  | { template: "birthday"; data: BirthdayView }
  | { template: "flower"; data: FlowerView };

/** `wanted` = template named in the link (null = any). The same path can exist once per template. */
async function load(username: string, slug: string, wanted: Template | null): Promise<Loaded | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_public_surprise", {
    p_username: username,
    p_slug: slug,
    p_template: wanted,
  });
  const row = Array.isArray(data) ? data[0] : data;
  if (error || !row) return null;
  // `template` only exists after the SQL migration: older rows / databases are Love Letters.
  const template: Template = isTemplate(row.template) ? row.template : "love";

  const senderGender: "male" | "female" | null = row.sender_gender ?? null;
  const receiverGender: "male" | "female" | null = row.receiver_gender ?? null;

  const { data: extrasRaw } = await supabase.rpc("get_public_surprise_extras", {
    p_username: username,
    p_slug: slug,
    p_template: template,
  });
  const extras = normalizeExtras(extrasRaw);

  if (template === "birthday") {
    return {
      template,
      data: {
        username: username.toLowerCase(),
        slug: slug.toLowerCase(),
        recipientName: row.recipient_name,
        senderName: row.sender_name,
        senderGender,
        codeLength: row.code_length,
        hint: row.hint || null,
        letter: row.letter_text || null,
        data: extras?.birthday ?? defaultBirthday(),
      },
    };
  }

  if (template === "flower") {
    return {
      template,
      data: {
        username: username.toLowerCase(),
        slug: slug.toLowerCase(),
        recipientName: row.recipient_name,
        senderName: row.sender_name,
        senderGender,
        hint: row.hint || null,
        letter: row.letter_text || null,
        data: extras?.flower ?? defaultFlower(),
      },
    };
  }

  const defaultPhoto = (g: string | null) => (g === "male" ? "/assets/boy.jpg" : "/assets/girl.jpg");
  const senderPhoto = row.sender_photo || defaultPhoto(senderGender);
  const receiverPhoto = row.receiver_photo || defaultPhoto(receiverGender);
  const paragraphs = row.letter_text
    ? String(row.letter_text).split(/\n\s*\n/).map((t: string) => t.trim()).filter(Boolean)
    : null;
  return {
    template,
    data: {
      username: username.toLowerCase(),
      slug: slug.toLowerCase(),
      recipientName: row.recipient_name,
      senderName: row.sender_name,
      // Lock screen layout: receiver photo = top frame, sender photo = bottom frame.
      leftPhoto: senderPhoto,
      rightPhoto: receiverPhoto,
      codeLength: row.code_length,
      hint: row.hint || null,
      letterParagraphs: paragraphs && paragraphs.length ? paragraphs : null,
      senderGender,
      receiverGender,
      flowers: extras?.flowers && extras.flowers.length ? extras.flowers : null,
      tracks: extras?.tracks && extras.tracks.length ? extras.tracks : null,
    },
  };
}

/** The surprise the link names; if that template has no such path, the one that does (it gets forwarded). */
async function loadBest(username: string, slug: string, expected?: Template): Promise<Loaded | null> {
  return (await load(username, slug, expected ?? "love")) ?? (await load(username, slug, null));
}

export async function surpriseMetadata(username: string, slug: string, expected?: Template): Promise<Metadata> {
  const s = await loadBest(username, slug, expected);
  if (!s) return { title: "Surprise not found" };
  return {
    title:
      s.template === "birthday"
        ? `Happy Birthday ${s.data.recipientName} 🎂`
        : s.template === "flower"
          ? `A gift of flowers for ${s.data.recipientName} 🌸`
          : `A Special Surprise For ${s.data.recipientName} 💖`,
  };
}

/**
 * Shared by /<username>/love/<name>, /<username>/birthday-wish/<name> and the old /<username>/<name> links.
 * `expected` = the template named in the URL: a link with the wrong one is sent to the right one.
 */
export default async function SurprisePage({
  username,
  slug,
  expected,
}: {
  username: string;
  slug: string;
  expected?: Template;
}) {
  const s = await loadBest(username, slug, expected);
  if (!s) notFound();

  // old links (no template in the URL) keep working for Love Letters
  const wanted = expected ?? "love";
  if (s.template !== wanted) redirect(surprisePath(s.template, s.data.username, s.data.slug));

  if (s.template === "birthday") return <BirthdayExperience view={s.data} />;
  if (s.template === "flower") return <FlowerExperience view={s.data} />;
  return (
    <SurpriseProvider value={s.data}>
      <LoveApp />
    </SurpriseProvider>
  );
}
