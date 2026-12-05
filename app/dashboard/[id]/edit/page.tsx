import { notFound, redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/supabase/session";
import { isTemplate } from "@/lib/birthday";
import { editHref } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

/** Old URL /dashboard/<id>/edit. Forwards to /dashboard/template/<template>/<id>/edit. */
export default async function LegacyEdit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getDashboardContext();
  if (!ctx) redirect("/login");
  const { data: row } = await ctx.supabase.from("surprises").select("id").eq("id", id).maybeSingle();
  if (!row) notFound();
  const { data: t } = await ctx.supabase.from("surprises").select("template").eq("id", id).maybeSingle();
  redirect(editHref(isTemplate(t?.template) ? t.template : "love", id));
}
