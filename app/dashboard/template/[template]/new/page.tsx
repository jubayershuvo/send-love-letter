import { notFound, redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/supabase/session";
import { isTemplate } from "@/lib/birthday";
import { TEMPLATE_FORMS } from "@/components/platform/template-forms";
import type { Gender } from "@/components/platform/GenderPicker";

export const dynamic = "force-dynamic";

export default async function NewSurprise({ params }: { params: Promise<{ template: string }> }) {
  const { template } = await params;
  if (!isTemplate(template)) notFound();

  const ctx = await getDashboardContext();
  if (!ctx || !ctx.profile?.gender) redirect("/dashboard");

  return TEMPLATE_FORMS[template].renderNew({ userId: ctx.user.id, username: ctx.profile.username, gender: ctx.profile.gender as Gender });
}
