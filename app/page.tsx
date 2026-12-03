import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { BTN, BTN_LIGHT, CARD } from "@/components/platform/ui";

export const dynamic = "force-dynamic";

export default async function Home() {
  let signedIn = false;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    signedIn = !!data.user;
  } catch {
    /* Supabase not configured yet */
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className={`${CARD} text-center`}>
        <h1 className="text-3xl sm:text-4xl font-bold text-pink-800">💖 Create a Surprise</h1>
        <p className="mt-3 text-pink-700">
          Make a lock-screen love surprise for someone special, give it your own code and name, and share the
          link.
        </p>
        <p className="mt-2 text-sm text-pink-500">yoursite.com/&lt;your-username&gt;/&lt;their-name&gt;</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href={signedIn ? "/dashboard" : "/login"} className={BTN}>
            {signedIn ? "Go to my dashboard" : "Sign in with Google"}
          </Link>
          <Link href="/demo" className={BTN_LIGHT}>
            See a demo
          </Link>
        </div>
      </div>
    </main>
  );
}
