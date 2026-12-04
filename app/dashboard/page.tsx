import Link from "@/components/platform/LoadingLink";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import UsernameForm from "@/components/platform/UsernameForm";
import SignOutButton from "@/components/platform/SignOutButton";
import ReplyRedirect from "@/components/platform/ReplyRedirect";
import SurpriseList, { SurpriseRow } from "@/components/platform/SurpriseList";
import { BTN, CARD } from "@/components/platform/ui";

export const dynamic = "force-dynamic";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ share?: string }> }) {
  const { share } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("username, gender").eq("id", user.id).maybeSingle();
  if (!profile || !profile.gender) return <UsernameForm userId={user.id} existingUsername={profile?.username} />;

  const { data: rows } = await supabase
    .from("surprises")
    .select("id, slug, recipient_name, passcode")
    .order("created_at", { ascending: false });

  return (
    <main className="min-h-screen flex items-start justify-center p-3 pt-6 sm:p-4 sm:pt-10">
      <ReplyRedirect />
      <div className={CARD}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-pink-800 truncate">My Surprises</h1>
            <p className="text-sm text-pink-500 truncate">@{profile.username}</p>
          </div>
          <SignOutButton />
        </div>

        <div className="my-5">
          <Link href="/dashboard/new" className={`${BTN} w-full sm:w-auto`}>
            + New surprise
          </Link>
        </div>

        <SurpriseList username={profile.username} rows={(rows ?? []) as SurpriseRow[]} autoShareSlug={share} />
      </div>
    </main>
  );
}