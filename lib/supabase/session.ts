import { cache } from "react";
import { createClient } from "./server";

/**
 * Signed-in user + profile for the current request.
 * `cache` makes the layout and the page share one lookup instead of asking Supabase twice.
 */
export const getDashboardContext = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("username, gender").eq("id", user.id).maybeSingle();
  return { supabase, user, profile };
});
