import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/supabase/session";
import UsernameForm from "@/components/platform/UsernameForm";
import DashboardNav from "@/components/platform/DashboardNav";
import ReplyRedirect from "@/components/platform/ReplyRedirect";

export const dynamic = "force-dynamic";

/**
 * Shared frame of every /dashboard page: sign-in check, first-time profile setup and the nav.
 * Pages below can rely on a signed-in user with a username and gender.
 */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const ctx = await getDashboardContext();
  if (!ctx) redirect("/login");

  const { user, profile } = ctx;
  if (!profile || !profile.gender) {
    return <UsernameForm userId={user.id} existingUsername={profile?.username} />;
  }

  return (
    <div className="min-h-screen">
      <DashboardNav username={profile.username} />
      <ReplyRedirect />
      <div className="mx-auto w-full max-w-5xl px-3 pb-28 pt-5 sm:px-4 sm:pt-8 md:pb-16">{children}</div>
    </div>
  );
}
