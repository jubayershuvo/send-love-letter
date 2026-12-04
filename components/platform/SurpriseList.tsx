"use client";

import { useEffect, useState } from "react";
import Link from "@/components/platform/LoadingLink";
import { useRouter } from "next/navigation";
import { QrCode } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import QrModal from "./QrModal";
import AsyncButton from "./AsyncButton";
import { TEMPLATES, Template, surprisePath } from "@/lib/birthday";

// Compact action button: fills its grid cell on mobile, natural width on >= sm
const ACTION =
  "inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-1.5 rounded-full bg-white/90 px-3 sm:px-5 py-2.5 text-sm font-semibold text-pink-700 border border-pink-200 hover:bg-white cursor-pointer transition";

export interface SurpriseRow {
  id: string;
  slug: string;
  recipient_name: string;
  passcode: string;
  /** missing on databases that did not run the template migration yet = love */
  template?: Template | null;
}

export default function SurpriseList({ username, rows, autoShareSlug }: { username: string; rows: SurpriseRow[]; autoShareSlug?: string }) {
  const router = useRouter();
  const [copied, setCopied] = useState<string | null>(null);
  const [qrRow, setQrRow] = useState<SurpriseRow | null>(() => (autoShareSlug ? rows.find((r) => r.slug === autoShareSlug) ?? null : null));

  // window only exists in the browser; the list is also rendered on the server (e.g. ?share=...)
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const linkFor = (row: SurpriseRow) => `${origin || window.location.origin}${surprisePath(row.template, username, row.slug)}`;

  const copy = async (row: SurpriseRow) => {
    const url = linkFor(row);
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

  // Love Letters and Birthday letters are managed in separate lists
  const groups = (Object.keys(TEMPLATES) as Template[])
    .map((t) => ({ t, items: rows.filter((r) => (r.template ?? "love") === t) }))
    .filter((g) => g.items.length);

  return (
    <>
      {groups.map(({ t, items }) => (
      <section key={t} className="mb-6">
        <h2 className="mb-2 text-sm font-bold text-pink-700">
          {TEMPLATES[t].emoji} {TEMPLATES[t].label} ({items.length})
        </h2>
      <ul className="space-y-3">
        {items.map((row) => (
          <li key={row.id} className="rounded-2xl border border-pink-100 bg-white/90 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              {/* Info: full width on mobile, takes remaining space on desktop */}
              <div className="min-w-0 sm:flex-1">
                <p className="font-semibold text-pink-900 truncate">For {row.recipient_name}</p>
                <p className="text-xs text-pink-500 break-all">
                  {surprisePath(row.template, username, row.slug)}
                </p>
                <p className="text-xs text-pink-500">code {row.passcode}</p>
              </div>

              {/* Actions: 3 + 2 grid on mobile, single wrapping row on desktop */}
              <div className="grid grid-cols-6 gap-2 sm:flex sm:shrink-0 sm:flex-wrap sm:justify-end">
                <AsyncButton className={`${ACTION} col-span-2`} onClick={() => copy(row)}>
                  {copied === row.id ? "Copied ✓" : "Share"}
                </AsyncButton>
                <AsyncButton
                  className={`${ACTION} col-span-2`}
                  minMs={400}
                  onClick={() => setQrRow(row)}
                  aria-label={`Show QR code for ${row.recipient_name}`}
                >
                  <QrCode size={15} />
                  QR
                </AsyncButton>
                <Link
                  className={`${ACTION} col-span-2`}
                  href={surprisePath(row.template, username, row.slug)}
                  target="_blank"
                >
                  Open
                </Link>
                <Link className={`${ACTION} col-span-3`} href={`/dashboard/${row.id}/edit`}>
                  Edit
                </Link>
                <AsyncButton className={`${ACTION} col-span-3`} onClick={() => remove(row)}>
                  Delete
                </AsyncButton>
              </div>
            </div>
          </li>
        ))}
      </ul>
      </section>
      ))}
      {qrRow && origin && (
        <QrModal
          url={linkFor(qrRow)}
          recipient={qrRow.recipient_name}
          slug={qrRow.slug}
          template={qrRow.template}
          onClose={() => setQrRow(null)}
        />
      )}
    </>
  );
}