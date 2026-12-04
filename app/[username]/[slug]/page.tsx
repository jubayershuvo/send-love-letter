import type { Metadata } from "next";
import SurprisePage, { surpriseMetadata } from "@/components/SurprisePage";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ username: string; slug: string }> };

/** Old links: /<username>/<name> (Love Letters keep working, Birthday letters are forwarded). */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { username, slug } = await params;
  return surpriseMetadata(username, slug);
}

export default async function LegacySurprisePage({ params }: Params) {
  const { username, slug } = await params;
  return <SurprisePage username={username} slug={slug} />;
}
