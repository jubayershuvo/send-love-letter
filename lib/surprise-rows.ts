import type { SupabaseClient } from "@supabase/supabase-js";
import { Template, isTemplate } from "@/lib/birthday";

export interface SurpriseRow {
  id: string;
  slug: string;
  recipient_name: string;
  passcode: string;
  template: Template;
  created_at: string | null;
}

/**
 * All of the signed-in person's surprises (row level security limits it to their own), newest first.
 * `template` only exists after the SQL migration; before it every row counts as a Love Letter.
 */
export async function fetchSurpriseRows(supabase: SupabaseClient): Promise<SurpriseRow[]> {
  let data: Record<string, unknown>[] | null = null;
  const withTemplate = await supabase
    .from("surprises")
    .select("id, slug, recipient_name, passcode, template, created_at")
    .order("created_at", { ascending: false });
  data = withTemplate.data;
  if (!data) {
    const old = await supabase
      .from("surprises")
      .select("id, slug, recipient_name, passcode, created_at")
      .order("created_at", { ascending: false });
    data = old.data;
  }
  return (data ?? []).map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    recipient_name: String(r.recipient_name),
    passcode: String(r.passcode),
    template: isTemplate(r.template) ? r.template : "love",
    created_at: r.created_at ? String(r.created_at) : null,
  }));
}
