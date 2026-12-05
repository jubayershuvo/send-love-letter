import { notFound, redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/supabase/session";
import { fetchSurpriseRows } from "@/lib/surprise-rows";
import { isTemplate } from "@/lib/birthday";
import TemplateList from "@/components/platform/TemplateList";

export const dynamic = "force-dynamic";

/** /dashboard/template/<love | birthday | flower>: the list and tools of one template. */
export default async function TemplatePage({
  params,
  searchParams,
}: {
  params: Promise<{ template: string }>;
  searchParams: Promise<{ share?: string }>;
}) {
  const [{ template }, { share }] = await Promise.all([params, searchParams]);
  if (!isTemplate(template)) notFound();

  const ctx = await getDashboardContext();
  if (!ctx || !ctx.profile) redirect("/login");

  const rows = (await fetchSurpriseRows(ctx.supabase)).filter((r) => r.template === template);
  return <TemplateList username={ctx.profile.username} template={template} rows={rows} autoShareSlug={share} />;
}
