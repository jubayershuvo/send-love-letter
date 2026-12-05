import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import SurprisePage, { surpriseMetadata } from "@/components/SurprisePage";
import { TEMPLATE_PATH, templateFromPath } from "@/lib/birthday";

export const dynamic = "force-dynamic";

// URL: /<username>/<kind>/<name>. The folder is called [slug] because it shares its level with
// the old /<username>/<name> route; here `slug` is the template part (love | birthday-wish).
type Params = { params: Promise<{ username: string; slug: string; name: string }> };

/**
 * /<username>/love/<name>           Love Letter
 * /<username>/birthday-wish/<name>  Birthday letter
 * (the short-lived /love/<username>/<name> and /birthday/<username>/<name> links are forwarded here)
 */
function resolve(p: { username: string; slug: string; name: string }) {
  if (p.username === "love" || p.username === "birthday") {
    // old format: username = template, slug = the real username, name = the surprise
    redirect(`/${p.slug}/${TEMPLATE_PATH[p.username]}/${p.name}`);
  }
  const template = templateFromPath(p.slug);
  if (!template) notFound();
  return template;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await params;
  const template = resolve(p);
  return surpriseMetadata(p.username, p.name, template);
}

export default async function Page({ params }: Params) {
  const p = await params;
  const template = resolve(p);
  return <SurprisePage username={p.username} slug={p.name} expected={template} />;
}
