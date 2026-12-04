"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { takePendingReply } from "@/lib/reply";

/** After sign-in from a "Reply" tap, send the person straight to the new-surprise form. */
export default function ReplyRedirect() {
  const router = useRouter();
  useEffect(() => {
    if (takePendingReply()) router.replace("/dashboard/new?template=love");
  }, [router]);
  return null;
}
