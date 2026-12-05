import Link from "@/components/platform/LoadingLink";
import { redirect } from "next/navigation";
import { ArrowRight, Music2, Plus } from "lucide-react";
import { getDashboardContext } from "@/lib/supabase/session";
import { fetchSurpriseRows } from "@/lib/surprise-rows";
import { MUSIC_HREF, newHref, templateHref } from "@/lib/dashboard";
import { TEMPLATES, Template, surprisePath } from "@/lib/birthday";
import { themeOf } from "@/components/platform/template-theme";
import { BTN } from "@/components/platform/ui";

export const dynamic = "force-dynamic";

const PANEL = "rounded-[1.75rem] border-2 border-white/90 bg-white/90 backdrop-blur-xl shadow-[0_20px_50px_rgba(244,114,182,0.15)]";

async function count(p: PromiseLike<{ count: number | null }>) {
  try {
    return (await p).count ?? 0;
  } catch {
    return 0;
  }
}

export default async function DashboardHome({ searchParams }: { searchParams: Promise<{ share?: string }> }) {
  const { share } = await searchParams;
  const ctx = await getDashboardContext();
  if (!ctx || !ctx.profile) redirect("/login");
  const { supabase, user, profile } = ctx;

  const rows = await fetchSurpriseRows(supabase);

  // old share links (/dashboard?share=...) open the window on the right template page
  if (share) {
    const hit = rows.find((r) => r.slug === share);
    if (hit) redirect(`${templateHref(hit.template)}?share=${encodeURIComponent(share)}`);
  }

  const [uploads, saved] = await Promise.all([
    count(supabase.from("songs").select("id", { count: "exact", head: true }).eq("owner_id", user.id)),
    count(supabase.from("saved_songs").select("id", { count: "exact", head: true }).eq("user_id", user.id)),
  ]);

  const templates = Object.keys(TEMPLATES) as Template[];
  const countOf = (t: Template) => rows.filter((r) => r.template === t).length;
  const recent = rows.slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-pink-800 sm:text-3xl">Hi @{profile.username} 💕</h1>
        <p className="mt-1 text-sm text-pink-600">
          {rows.length
            ? `You have ${rows.length} surprise${rows.length === 1 ? "" : "s"} across ${templates.filter((t) => countOf(t)).length} template${templates.filter((t) => countOf(t)).length === 1 ? "" : "s"}.`
            : "Pick a template to create your first surprise."}
        </p>
      </div>

      {/* one card per template, each with its own manage page */}
      <section aria-label="Templates" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((t) => (
          <div key={t} className={`${PANEL} border-t-4 ${themeOf(t).bar} p-5`}>
            <div className="flex items-start justify-between gap-3">
              <span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl ${themeOf(t).chip}`}>{TEMPLATES[t].emoji}</span>
              <span className="text-3xl font-bold text-pink-800">{countOf(t)}</span>
            </div>
            <h2 className="mt-3 text-lg font-bold text-pink-800">{TEMPLATES[t].label}</h2>
            <p className="mt-1 min-h-[3.5rem] text-sm text-pink-600">{TEMPLATES[t].blurb}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={templateHref(t)} className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-pink-200 bg-white px-4 py-2 text-sm font-semibold text-pink-700 transition hover:bg-pink-50">
                Manage <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href={newHref(t)} aria-label={`Create a ${TEMPLATES[t].label}`} className="inline-flex min-h-10 items-center justify-center gap-1 rounded-full bg-key-pink px-4 py-2 text-sm font-semibold text-white shadow-md shadow-pink-200">
                <Plus className="h-4 w-4" /> New
              </Link>
            </div>
          </div>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* recent */}
        <section className={`${PANEL} p-5 lg:col-span-3`}>
          <h2 className="text-lg font-bold text-pink-800">Recent surprises</h2>
          {recent.length ? (
            <ul className="mt-3 space-y-2">
              {recent.map((r) => (
                <li key={r.id}>
                  <Link
                    href={templateHref(r.template)}
                    className="flex items-center gap-3 rounded-2xl border border-pink-100 bg-white p-3 transition hover:border-pink-300"
                  >
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ${themeOf(r.template).chip}`}>{TEMPLATES[r.template].emoji}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-pink-900">For {r.recipient_name}</span>
                      <span className="block truncate text-xs text-pink-500">{surprisePath(r.template, profile.username, r.slug)}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-pink-400" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-pink-500">Nothing here yet. Create one from a template above 💕</p>
          )}
        </section>

        {/* music */}
        <section className={`${PANEL} border-t-4 ${themeOf("music").bar} p-5 lg:col-span-2`}>
          <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${themeOf("music").chip} ${themeOf("music").text}`}>
            <Music2 className="h-6 w-6" />
          </span>
          <h2 className="mt-3 text-lg font-bold text-pink-800">My Music</h2>
          <p className="mt-1 text-sm text-pink-600">
            {uploads} upload{uploads === 1 ? "" : "s"} · {saved} saved. Edit titles, thumbnails and lyrics, or delete songs you no longer need.
          </p>
          <Link href={MUSIC_HREF} className={`${BTN} mt-4 w-full`}>
            Manage music
          </Link>
        </section>
      </div>
    </div>
  );
}

