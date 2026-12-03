"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BTN_LIGHT } from "./ui";

export default function SignOutButton() {
  const router = useRouter();
  return (
    <button
      className={BTN_LIGHT}
      onClick={async () => {
        await createClient().auth.signOut();
        router.push("/");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
