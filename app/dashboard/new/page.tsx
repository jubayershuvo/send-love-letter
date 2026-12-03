import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SurpriseForm from "@/components/platform/SurpriseForm";

export const dynamic = "force-dynamic";

export default async function NewSurprise() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("username, gender").eq("id", user.id).maybeSingle();
  if (!profile || !profile.gender) redirect("/dashboard");
  return <SurpriseForm userId={user.id} username={profile.username} senderGender={profile.gender} />;
}
