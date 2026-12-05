"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, LayoutDashboard, LayoutGrid, LogOut, Music2, Plus, type LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { DASH, MUSIC_HREF, newHref, templateHref } from "@/lib/dashboard";
import { TEMPLATES, TEMPLATE_KEYS } from "@/lib/birthday";
import { themeOf } from "./template-theme";
import { SITE } from "@/data/site";
import AsyncButton from "./AsyncButton";

/**
 * The nav has THREE fixed entries however many templates exist:
 *   Overview · Templates (a menu that lists every template, built from TEMPLATE_KEYS) · My Music
 * Adding a template never changes the nav layout, it only adds a row to the Templates menu.
 *
 * Phones (< md): slim top bar + bottom tab bar; Templates opens a bottom sheet.
 * Desktop (>= md): pills in the top bar; Templates opens a dropdown.
 */

interface Entry {
  key: "home" | "templates" | "music";
  label: string;
  short: string;
  Icon: LucideIcon;
  href?: string;
}

const ENTRIES: Entry[] = [
  { key: "home", label: "Overview", short: "Home", Icon: LayoutDashboard, href: DASH },
  { key: "templates", label: "Templates", short: "Templates", Icon: LayoutGrid },
  { key: "music", label: "My Music", short: "Music", Icon: Music2, href: MUSIC_HREF },
];

const TEMPLATE_ROOT = `${DASH}/template`;

export default function DashboardNav({ username }: { username: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  // close the menu on navigation and on Escape
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const inTemplates = pathname === TEMPLATE_ROOT || pathname.startsWith(`${TEMPLATE_ROOT}/`);
  const currentTemplate = TEMPLATE_KEYS.find((t) => pathname === templateHref(t) || pathname.startsWith(`${templateHref(t)}/`));
  const isActive = (e: Entry) =>
    e.key === "home" ? pathname === DASH : e.key === "templates" ? inTemplates : pathname === e.href || pathname.startsWith(`${e.href}/`);

  /** the list of every template: one row = open its page + quick "new" */
  const templateRows = (
    <ul className="space-y-1">
      {TEMPLATE_KEYS.map((t) => {
        const on = currentTemplate === t;
        return (
          <li key={t} className={`flex items-center gap-1 rounded-2xl p-1 ${on ? "bg-pink-50" : ""}`}>
            <Link href={templateHref(t)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 transition hover:bg-pink-50">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl ${themeOf(t).chip}`}>{TEMPLATES[t].emoji}</span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-pink-800">{TEMPLATES[t].label}</span>
                <span className="block truncate text-xs text-pink-500">{TEMPLATES[t].blurb}</span>
              </span>
            </Link>
            <Link
              href={newHref(t)}
              aria-label={`Create a ${TEMPLATES[t].label}`}
              title={`New ${TEMPLATES[t].label}`}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-key-pink text-white shadow shadow-pink-200"
            >
              <Plus className="h-4 w-4" />
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      {open && <div className="fixed inset-0 z-[35] hidden md:block" onClick={() => setOpen(false)} aria-hidden="true" />}
      <header className="sticky top-0 z-40 border-b border-white/70 bg-white/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl shadow-[0_8px_30px_rgba(244,114,182,0.12)]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-3 sm:px-4">
          <Link href="/" className="flex min-w-0 shrink items-center gap-2 font-handwriting text-xl font-bold text-pink-700 sm:text-2xl">
            <span aria-hidden="true">💌</span>
            <span className="truncate">{SITE.name}</span>
          </Link>

          {/* desktop pills */}
          <nav aria-label="Dashboard" className="relative hidden items-center gap-1 rounded-full border border-pink-100 bg-white/80 p-1 md:flex">
            {ENTRIES.map((e) => {
              const active = isActive(e);
              const cls = `relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${active ? "text-white" : "text-pink-700 hover:bg-pink-50"}`;
              const inner = (
                <>
                  {active && (
                    <motion.span
                      layoutId="dash-nav-pill"
                      className="absolute inset-0 rounded-full bg-key-pink shadow-md shadow-pink-200"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <e.Icon className="relative z-10 h-4 w-4" />
                  <span className="relative z-10 whitespace-nowrap">
                    {e.key === "templates" && currentTemplate ? `${TEMPLATES[currentTemplate].emoji} ${TEMPLATES[currentTemplate].label}` : e.label}
                  </span>
                  {e.key === "templates" && <ChevronDown className={`relative z-10 h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />}
                </>
              );
              return e.href ? (
                <Link key={e.key} href={e.href} aria-current={active ? "page" : undefined} className={cls}>
                  {inner}
                </Link>
              ) : (
                <button key={e.key} type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={`${cls} cursor-pointer`}>
                  {inner}
                </button>
              );
            })}

            {/* desktop dropdown: scrolls when there are many templates */}
            <AnimatePresence>
              {open && (
                <>
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.15 }}
                    className="absolute left-1/2 top-[calc(100%+0.6rem)] z-50 hidden max-h-[70vh] w-[22rem] -translate-x-1/2 overflow-y-auto rounded-3xl border-2 border-white/90 bg-white p-2 shadow-[0_20px_50px_rgba(244,114,182,0.25)] md:block"
                  >
                    {templateRows}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </nav>

          {/* account */}
          <div className="flex shrink-0 items-center gap-2">
            <span className="flex items-center gap-2 rounded-full border border-pink-100 bg-white/80 p-1 text-sm font-semibold text-pink-800 sm:pr-3" title={`@${username}`}>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-key-pink text-xs font-bold uppercase text-white">{username.slice(0, 1)}</span>
              <span className="hidden max-w-[7rem] truncate sm:inline">@{username}</span>
            </span>
            <AsyncButton
              aria-label="Sign out"
              title="Sign out"
              minMs={800}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-pink-200 bg-white/90 text-pink-700 hover:bg-white cursor-pointer"
              onClick={async () => {
                await createClient().auth.signOut();
                router.push("/");
                router.refresh();
              }}
            >
              <LogOut className="h-4 w-4" />
            </AsyncButton>
          </div>
        </div>
      </header>

      {/* phone: bottom sheet with every template */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[45] bg-pink-950/30 md:hidden"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              role="menu"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 36 }}
              className="fixed inset-x-2 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[55] max-h-[65vh] overflow-y-auto rounded-3xl border-2 border-white/90 bg-white p-2 shadow-[0_-10px_40px_rgba(244,114,182,0.3)] md:hidden"
            >
              <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-pink-400">Templates</p>
              {templateRows}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* phone tab bar: always 3 tabs */}
      <nav
        aria-label="Dashboard"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-white/70 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl shadow-[0_-8px_30px_rgba(244,114,182,0.15)] md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-3 gap-1 px-2 py-1.5">
          {ENTRIES.map((e) => {
            const active = isActive(e) || (e.key === "templates" && open);
            const cls = `relative flex min-h-[3.25rem] w-full flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold transition-colors ${active ? "text-white" : "text-pink-600 active:bg-pink-50"}`;
            const inner = (
              <>
                {active && (
                  <motion.span
                    layoutId="dash-tab-pill"
                    className="absolute inset-0 rounded-2xl bg-key-pink shadow-md shadow-pink-200"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <e.Icon className="relative z-10 h-5 w-5" />
                <span className="relative z-10 max-w-full truncate px-0.5">
                  {e.key === "templates" && currentTemplate ? TEMPLATES[currentTemplate].label : e.short}
                </span>
              </>
            );
            return (
              <li key={e.key}>
                {e.href ? (
                  <Link href={e.href} aria-current={active ? "page" : undefined} className={cls}>
                    {inner}
                  </Link>
                ) : (
                  <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={`${cls} cursor-pointer`}>
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
