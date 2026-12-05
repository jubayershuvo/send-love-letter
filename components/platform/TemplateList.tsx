"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "@/components/platform/LoadingLink";
import { useRouter } from "next/navigation";
import { CheckSquare, Pencil, QrCode, Search, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TEMPLATES, Template, surprisePath } from "@/lib/birthday";
import { editHref, newHref } from "@/lib/dashboard";
import type { SurpriseRow } from "@/lib/surprise-rows";
import QrModal from "./QrModal";
import AsyncButton from "./AsyncButton";
import { BTN } from "./ui";
import { themeOf } from "./template-theme";

// Compact action button: fills its grid cell on mobile, natural width on >= sm
const ACTION =
  "inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-1.5 rounded-full bg-white/90 px-3 sm:px-5 py-2.5 text-sm font-semibold text-pink-700 border border-pink-200 hover:bg-white cursor-pointer transition";
const DANGER = "!text-rose-600 !border-rose-200 hover:!bg-rose-50";

interface Props {
  username: string;
  template: Template;
  rows: SurpriseRow[];
  autoShareSlug?: string;
}

/** The list of ONE template, with share, QR, open, edit, delete and multi-select delete. */
export default function TemplateList({ username, template, rows, autoShareSlug }: Props) {
  const router = useRouter();
  const t = TEMPLATES[template];
  const [copied, setCopied] = useState<string | null>(null);
  const [qrRow, setQrRow] = useState<SurpriseRow | null>(() => (autoShareSlug ? rows.find((r) => r.slug === autoShareSlug) ?? null : null));
  const [query, setQuery] = useState("");
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");

  // window only exists in the browser; the list is also rendered on the server (e.g. ?share=...)
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const linkFor = (row: SurpriseRow) => `${origin || window.location.origin}${surprisePath(row.template, username, row.slug)}`;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? rows.filter((r) => r.recipient_name.toLowerCase().includes(q) || r.slug.includes(q)) : rows;
  }, [rows, query]);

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

  const removeMany = async (ids: string[], message: string) => {
    if (!ids.length || !confirm(message)) return;
    setError("");
    const { error: err } = await createClient().from("surprises").delete().in("id", ids);
    if (err) return setError(`Could not delete: ${err.message}`);
    setPicked(new Set());
    setSelecting(false);
    router.refresh();
  };

  const removeOne = (row: SurpriseRow) => removeMany([row.id], `Delete the surprise for ${row.recipient_name}? Its link will stop working.`);
  const removeSelected = () =>
    removeMany([...picked], `Delete ${picked.size} ${t.label} surprise${picked.size === 1 ? "" : "s"}? Their links will stop working. This cannot be undone.`);

  const toggle = (id: string) =>
    setPicked((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allShownPicked = shown.length > 0 && shown.every((r) => picked.has(r.id));
  const stopSelecting = () => {
    setSelecting(false);
    setPicked(new Set());
  };

  return (
    <>
      {/* header */}
      <div className={`rounded-[1.75rem] border-2 border-t-4 border-white/90 ${themeOf(template).bar} bg-white/90 p-5 shadow-[0_20px_50px_rgba(244,114,182,0.15)] backdrop-blur-xl sm:p-6`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl ${themeOf(template).chip}`}>{t.emoji}</span>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-pink-800 sm:text-2xl">
                {t.label}s <span className="text-base font-semibold text-pink-400">({rows.length})</span>
              </h1>
              <p className="text-sm text-pink-600">{t.blurb}</p>
            </div>
          </div>
          <Link href={newHref(template)} className={`${BTN} w-full shrink-0 sm:w-auto`}>
            + New {t.label}
          </Link>
        </div>

        {rows.length > 0 && (
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative block flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pink-300" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name"
                className="min-h-11 w-full rounded-full border border-pink-200 bg-white/90 py-2 pl-10 pr-4 text-sm text-pink-900 placeholder:text-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-300"
              />
            </label>
            {selecting ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={ACTION}
                  onClick={() => setPicked(allShownPicked ? new Set() : new Set(shown.map((r) => r.id)))}
                >
                  <CheckSquare className="h-4 w-4" /> {allShownPicked ? "Clear" : `Select all (${shown.length})`}
                </button>
                <AsyncButton className={`${ACTION} ${DANGER}`} disabled={!picked.size} minMs={400} onClick={removeSelected}>
                  <Trash2 className="h-4 w-4" /> Delete ({picked.size})
                </AsyncButton>
                <button type="button" className={ACTION} onClick={stopSelecting}>
                  <X className="h-4 w-4" /> Done
                </button>
              </div>
            ) : (
              <button type="button" className={ACTION} onClick={() => setSelecting(true)}>
                <CheckSquare className="h-4 w-4" /> Select
              </button>
            )}
          </div>
        )}
        {error && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</p>}
      </div>

      {/* list */}
      {!rows.length ? (
        <div className="mt-5 rounded-[1.75rem] border-2 border-dashed border-pink-200 bg-white/70 p-8 text-center">
          <div className="text-5xl">{t.emoji}</div>
          <p className="mt-3 font-semibold text-pink-800">No {t.label.toLowerCase()}s yet</p>
          <p className="mt-1 text-sm text-pink-600">Create your first one and share the link or QR code.</p>
          <Link href={newHref(template)} className={`${BTN} mt-4`}>
            + New {t.label}
          </Link>
        </div>
      ) : !shown.length ? (
        <p className="py-10 text-center text-sm text-pink-500">No surprise matches “{query}”.</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {shown.map((row) => {
            const isPicked = picked.has(row.id);
            return (
              <li
                key={row.id}
                className={`rounded-2xl border bg-white/90 p-4 transition ${isPicked ? "border-rose-300 ring-2 ring-rose-200" : "border-pink-100"}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <div className="flex min-w-0 items-start gap-3 sm:flex-1">
                    {selecting && (
                      <input
                        type="checkbox"
                        className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-rose-500"
                        checked={isPicked}
                        onChange={() => toggle(row.id)}
                        aria-label={`Select the surprise for ${row.recipient_name}`}
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-pink-900">For {row.recipient_name}</p>
                      <p className="break-all text-xs text-pink-500">{surprisePath(row.template, username, row.slug)}</p>
                      <p className="text-xs text-pink-500">code {row.passcode}</p>
                    </div>
                  </div>

                  {/* Actions: 3 + 2 grid on mobile, single wrapping row on desktop */}
                  {!selecting && (
                    <div className="grid grid-cols-6 gap-2 sm:flex sm:shrink-0 sm:flex-wrap sm:justify-end">
                      <AsyncButton className={`${ACTION} col-span-2`} onClick={() => copy(row)}>
                        {copied === row.id ? "Copied ✓" : "Share"}
                      </AsyncButton>
                      <AsyncButton className={`${ACTION} col-span-2`} minMs={400} onClick={() => setQrRow(row)} aria-label={`Show QR code for ${row.recipient_name}`}>
                        <QrCode size={15} />
                        QR
                      </AsyncButton>
                      <Link className={`${ACTION} col-span-2`} href={surprisePath(row.template, username, row.slug)} target="_blank">
                        Open
                      </Link>
                      <Link className={`${ACTION} col-span-3`} href={editHref(row.template, row.id)}>
                        <Pencil size={15} />
                        Edit
                      </Link>
                      <AsyncButton className={`${ACTION} ${DANGER} col-span-3`} onClick={() => removeOne(row)}>
                        <Trash2 size={15} />
                        Delete
                      </AsyncButton>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {qrRow && origin && (
        <QrModal url={linkFor(qrRow)} recipient={qrRow.recipient_name} slug={qrRow.slug} template={qrRow.template} onClose={() => setQrRow(null)} />
      )}
    </>
  );
}
