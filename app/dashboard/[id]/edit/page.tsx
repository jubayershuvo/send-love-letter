import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SurpriseForm, { SurpriseInitial } from "@/components/platform/SurpriseForm";

export const dynamic = "force-dynamic";

export default async function EditSurprise({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("username, gender").eq("id", user.id).maybeSingle();
  if (!profile || !profile.gender) redirect("/dashboard");

  const { data: row } = await supabase
    .from("surprises")
    .select("id, slug, recipient_name, sender_name, passcode, receiver_gender, hint, letter_text, sender_photo, receiver_photo, extras")
    .eq("id", id)
    .maybeSingle();
  if (!row) notFound();

  return <SurpriseForm userId={user.id} username={profile.username} senderGender={profile.gender} initial={row as SurpriseInitial} />;
}
