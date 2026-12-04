"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CARD } from "@/components/platform/ui";
import Spinner from "@/components/platform/Spinner";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const signIn = async () => {
    setLoading(true);
    setError("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className={`${CARD} text-center max-w-md`}>
        <h1 className="text-3xl font-bold text-pink-800">Welcome 💌</h1>
        <p className="mt-2 text-pink-700">Sign in to create and share your surprises.</p>
        <button
          onClick={signIn}
          disabled={loading}
          className="mt-6 w-full inline-flex items-center justify-center gap-3 rounded-full bg-white px-6 py-3 font-semibold text-gray-700 border border-gray-200 shadow-md hover:shadow-lg disabled:opacity-60 cursor-pointer"
        >
          {loading ? <Spinner className="h-5 w-5" /> : <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.5 17.7 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
            <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z" />
            <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
          </svg>}
          {loading ? "Opening Google…" : "Continue with Google"}
        </button>
        {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
      </div>
    </main>
  );
}
