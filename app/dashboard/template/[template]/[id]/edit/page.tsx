import { notFound, redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/supabase/session";
import { Template, isTemplate } from "@/lib/birthday";
import { editHref } from "@/lib/dashboard";
import { TEMPLATE_FORMS } from "@/components/platform/template-forms";
import type { Gender } from "@/components/platform/GenderPicker";

export const dynamic = "force-dynamic";

export default async function EditSurprise({ params }: { params: Promise<{ template: string; id: string }> }) {
  const { template, id } = await params;
  if (!isTemplate(template)) notFound();

  const ctx = await getDashboardContext();
  if (!ctx || !ctx.profile?.gender) redirect("/dashboard");
  const { supabase, user, profile } = ctx;

  const { data: row } = await supabase
    .from("surprises")
    .select("id, slug, recipient_name, sender_name, passcode, receiver_gender, hint, letter_text, sender_photo, receiver_photo, extras")
    .eq("id", id)
    .maybeSingle();
  if (!row) notFound();

  // which template is it really? (the column only exists after the SQL migration, no column = Love Letter)
  const { data: t } = await supabase.from("surprises").select("template").eq("id", id).maybeSingle();
  const actual: Template = isTemplate(t?.template) ? t.template : "love";
  if (actual !== template) redirect(editHref(actual, id));

  return TEMPLATE_FORMS[actual].renderEdit({ userId: user.id, username: profile.username, gender: profile.gender as Gender }, row);
}
