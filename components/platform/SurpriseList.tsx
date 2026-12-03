"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QrCode } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BTN_LIGHT } from "./ui";
import QrModal from "./QrModal";

export interface SurpriseRow {
  id: string;
  slug: string;
  recipient_name: string;
  passcode: string;
}

export default function SurpriseList({ username, rows }: { username: string; rows: SurpriseRow[] }) {
  const router = useRouter();
  const [copied, setCopied] = useState<string | null>(null);
  const [qrRow, setQrRow] = useState<SurpriseRow | null>(null);

  const linkFor = (slug: string) => `${window.location.origin}/${username}/${slug}`;

  const copy = async (row: SurpriseRow) => {
    const url = linkFor(row.slug);
    if (navigator.share) {
      try {
        await navigator.share({ title: `A surprise for ${row.recipient_name}`, url });
        return;
      } catch {
        /* cancelled, fall back to copy */
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(row.id);
    setTimeout(() => setCopied(null), 1800);
  };

  const remove = async (row: SurpriseRow) => {
    if (!confirm(`Delete the surprise for ${row.recipient_name}?`)) return;
    await createClient().from("surprises").delete().eq("id", row.id);
    router.refresh();
  };

  if (!rows.length) {
    return <p className="text-center text-pink-600 py-6">No surprises yet. Create your first one 💕</p>;
  }

  return (
    <>
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded-2xl border border-pink-100 bg-white/90 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-pink-900 truncate">For {row.recipient_name}</p>
                <p className="text-xs text-pink-500 truncate">
                  /{username}/{row.slug} · code {row.passcode}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap justify-end gap-2">
                <button className={BTN_LIGHT} onClick={() => copy(row)}>
                  {copied === row.id ? "Copied ✓" : "Share"}
                </button>
                <button
                  className={BTN_LIGHT}
                  onClick={() => setQrRow(row)}
                  aria-label={`Show QR code for ${row.recipient_name}`}
                >
                  <QrCode size={15} />
                  QR
                </button>
                <Link className={BTN_LIGHT} href={`/${username}/${row.slug}`} target="_blank">
                  Open
                </Link>
                <Link className={BTN_LIGHT} href={`/dashboard/${row.id}/edit`}>
                  Edit
                </Link>
                <button className={BTN_LIGHT} onClick={() => remove(row)}>
                  Delete
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {qrRow && (
        <QrModal
          url={linkFor(qrRow.slug)}
          recipient={qrRow.recipient_name}
          slug={qrRow.slug}
          onClose={() => setQrRow(null)}
        />
      )}
    </>
  );
}