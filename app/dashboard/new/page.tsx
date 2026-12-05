import { redirect } from "next/navigation";
import { isTemplate } from "@/lib/birthday";
import { DASH, newHref } from "@/lib/dashboard";

/** Old URL /dashboard/new?template=x. Kept so saved links and bookmarks keep working. */
export default async function LegacyNew({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  const { template } = await searchParams;
  redirect(isTemplate(template) ? newHref(template) : DASH);
}
