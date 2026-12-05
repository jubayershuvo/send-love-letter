import { redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/supabase/session";
import MusicManager from "@/components/platform/MusicManager";

export const dynamic = "force-dynamic";

export default async function MusicPage() {
  const ctx = await getDashboardContext();
  if (!ctx) redirect("/login");
  return <MusicManager userId={ctx.user.id} />;
}
