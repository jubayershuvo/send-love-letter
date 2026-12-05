import { redirect } from "next/navigation";
import Link from "@/components/platform/LoadingLink";
import { createClient } from "@/lib/supabase/server";
import SurpriseForm from "@/components/platform/SurpriseForm";
import BirthdayForm from "@/components/platform/BirthdayForm";
import FlowerForm from "@/components/platform/FlowerForm";
import { BTN_LIGHT, CARD } from "@/components/platform/ui";
import { TEMPLATES, Template } from "@/lib/birthday";

export const dynamic = "force-dynamic";

export default async function NewSurprise({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  const { template } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("username, gender").eq("id", user.id).maybeSingle();
  if (!profile || !profile.gender) redirect("/dashboard");

  if (template === "love") {
    return <SurpriseForm userId={user.id} username={profile.username} senderGender={profile.gender} />;
  }
  if (template === "birthday") {
    return <BirthdayForm userId={user.id} username={profile.username} />;
  }

  if (template === "flower") {
    return <FlowerForm userId={user.id} username={profile.username} />;
  }

  // no template chosen yet: pick one
  return (
    <main className="min-h-screen flex items-start justify-center p-4 pt-10">
      <div className={CARD}>
        <h1 className="text-2xl font-bold text-pink-800">Choose a template</h1>
        <p className="text-sm text-pink-600">Each template has its own form and its own list in your dashboard.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {(Object.keys(TEMPLATES) as Template[]).map((t) => (
            <Link
              key={t}
              href={`/dashboard/new?template=${t}`}
              className="block rounded-2xl border-2 border-pink-100 bg-white/90 p-5 text-center transition hover:border-pink-300"
            >
              <div className="text-4xl">{TEMPLATES[t].emoji}</div>
              <div className="mt-2 text-lg font-bold text-pink-800">{TEMPLATES[t].label}</div>
              <p className="mt-1 text-sm text-pink-600">{TEMPLATES[t].blurb}</p>
            </Link>
          ))}
        </div>
        <div className="mt-6">
          <Link href="/dashboard" className={BTN_LIGHT}>
            Cancel
          </Link>
        </div>
      </div>
    </main>
  );
}
