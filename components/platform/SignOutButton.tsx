"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AsyncButton from "./AsyncButton";
import { BTN_LIGHT } from "./ui";

export default function SignOutButton() {
  const router = useRouter();
  return (
    <AsyncButton
      className={BTN_LIGHT}
      minMs={1500}
      onClick={async () => {
        await createClient().auth.signOut();
        router.push("/");
        router.refresh();
      }}
    >
      Sign out
    </AsyncButton>
  );
}
