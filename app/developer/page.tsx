import type { Metadata } from "next";
import Link from "@/components/platform/LoadingLink";
import {
  Facebook,
  Gamepad2,
  Github,
  Globe,
  Heart,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Twitter,
  Youtube,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { developer as dev } from "@/data/developer";
import { SITE } from "@/data/site";
import { BTN, BTN_LIGHT } from "@/components/platform/ui";
import FloatingHearts from "@/components/FloatingHearts";
import Reveal from "@/components/landing/Reveal";
import SiteHeader from "@/components/landing/SiteHeader";
import SiteFooter from "@/components/landing/SiteFooter";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Developer · ${SITE.name}`,
  description: `Meet ${dev.name}, the developer behind ${SITE.name}.`,
};

export default async function DeveloperPage() {
  let signedIn = false;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    signedIn = !!data.user;
  } catch {
    /* Supabase not configured yet */
  }

  const L = dev.links;
  const clean = (u: string) => u.replace(/^https?:\/\//, "");
  const contacts = [
    { label: "Email", value: L.email, href: L.email ? `mailto:${L.email}` : "", icon: Mail },
    { label: "Phone", value: L.phone, href: L.phone ? `tel:${L.phone.replace(/\s/g, "")}` : "", icon: Phone },
    { label: "WhatsApp", value: L.whatsapp ? `+${L.whatsapp.replace(/\D/g, "")}` : "", href: L.whatsapp ? `https://wa.me/${L.whatsapp.replace(/\D/g, "")}` : "", icon: MessageCircle },
    { label: "Telegram", value: L.telegram ? `@${L.telegram.replace(/^@/, "")}` : "", href: L.telegram ? `https://t.me/${L.telegram.replace(/^@/, "")}` : "", icon: Send },
    { label: "Discord", value: L.discord, href: "", icon: Gamepad2 },
    { label: "GitHub", value: clean(L.github), href: L.github, icon: Github },
    { label: "LinkedIn", value: clean(L.linkedin), href: L.linkedin, icon: Linkedin },
    { label: "Facebook", value: clean(L.facebook), href: L.facebook, icon: Facebook },
    { label: "Instagram", value: clean(L.instagram), href: L.instagram, icon: Instagram },
    { label: "X / Twitter", value: clean(L.twitter), href: L.twitter, icon: Twitter },
    { label: "YouTube", value: clean(L.youtube), href: L.youtube, icon: Youtube },
    { label: "Portfolio", value: clean(L.portfolio), href: L.portfolio, icon: Globe },
  ].filter((c) => c.value);

  return (
    <div className="relative">
      <FloatingHearts />
      <div className="relative z-10">
        <SiteHeader signedIn={signedIn} />

        <main className="mx-auto max-w-4xl px-4 py-12">
          {/* Profile card */}
          <Reveal>
            <section className="rounded-[2rem] border-2 border-white/90 bg-white/80 p-8 text-center shadow-[0_20px_50px_rgba(244,114,182,0.2)] backdrop-blur-xl sm:p-12">
              {dev.avatar ? (
                <img src={dev.avatar} alt={dev.name} className="mx-auto h-32 w-32 rounded-full border-4 border-white object-cover shadow-lg" />
              ) : (
                <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full border-4 border-white bg-pink-100 text-5xl shadow-lg">
                  💖
                </div>
              )}
              <p className="mt-5 font-handwriting text-2xl text-pink-500">Hello, I&apos;m</p>
              <h1 className="font-handwriting text-5xl font-bold text-pink-800 sm:text-6xl">{dev.name}</h1>
              <p className="mt-2 text-lg font-semibold text-pink-700">{dev.role}</p>
              <p className="mx-auto mt-2 max-w-md text-pink-700/90">{dev.tagline}</p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm text-pink-600">
                {dev.location && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-3 py-1">
                    <MapPin size={14} /> {dev.location}
                  </span>
                )}
                {dev.availability && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-3 py-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" /> {dev.availability}
                  </span>
                )}
              </div>

              {contacts.length > 0 && (
                <div className="mt-6">
                  <a href="#contact" className={BTN}>
                    <Mail size={16} /> Contact me
                  </a>
                </div>
              )}
            </section>
          </Reveal>

          {/* About */}
          <Reveal className="mt-8">
            <section className="rounded-3xl border-2 border-white/90 bg-white/80 p-8 shadow-[0_20px_50px_rgba(244,114,182,0.15)] backdrop-blur-xl">
              <h2 className="text-2xl font-bold text-pink-800">About me</h2>
              <div className="mt-3 space-y-3 text-pink-700/90">
                {dev.bio.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </section>
          </Reveal>

          {/* Skills */}
          <Reveal className="mt-8">
            <section className="rounded-3xl border-2 border-white/90 bg-white/80 p-8 shadow-[0_20px_50px_rgba(244,114,182,0.15)] backdrop-blur-xl">
              <h2 className="text-2xl font-bold text-pink-800">Tech &amp; skills</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {dev.skills.map((s) => (
                  <span key={s} className="rounded-full border border-pink-200 bg-pink-50 px-4 py-1.5 text-sm font-semibold text-pink-700">
                    {s}
                  </span>
                ))}
              </div>
            </section>
          </Reveal>

          {/* Contact */}
          {contacts.length > 0 && (
            <Reveal className="mt-8">
              <section id="contact" className="scroll-mt-24 rounded-3xl border-2 border-white/90 bg-white/80 p-8 shadow-[0_20px_50px_rgba(244,114,182,0.15)] backdrop-blur-xl">
                <h2 className="text-2xl font-bold text-pink-800">Get in touch</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {contacts.map((c) => {
                    const inner = (
                      <>
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pink-100 text-pink-500">
                          <c.icon size={20} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-bold uppercase tracking-wider text-pink-500">{c.label}</span>
                          <span className="block truncate font-semibold text-pink-800">{c.value}</span>
                        </span>
                      </>
                    );
                    const cls =
                      "flex items-center gap-3 rounded-2xl border border-pink-100 bg-white/90 p-3 transition hover:-translate-y-0.5 hover:shadow-md";
                    return c.href ? (
                      <a
                        key={c.label}
                        href={c.href}
                        target={c.href.startsWith("http") ? "_blank" : undefined}
                        rel="noopener noreferrer"
                        className={cls}
                      >
                        {inner}
                      </a>
                    ) : (
                      <div key={c.label} className={cls}>
                        {inner}
                      </div>
                    );
                  })}
                </div>
              </section>
            </Reveal>
          )}

          {/* About this project */}
          <Reveal className="mt-8">
            <section className="rounded-3xl border-2 border-white/90 bg-white/80 p-8 shadow-[0_20px_50px_rgba(244,114,182,0.15)] backdrop-blur-xl">
              <h2 className="flex items-center gap-2 text-2xl font-bold text-pink-800">
                <Heart size={22} className="fill-pink-400 text-pink-400" /> About {SITE.name}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {dev.stats.map((s) => (
                  <div key={s.label} className="rounded-2xl bg-pink-50 p-4 text-center">
                    <p className="text-xs font-bold uppercase tracking-wider text-pink-500">{s.label}</p>
                    <p className="mt-1 text-lg font-bold text-pink-800">{s.value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={signedIn ? "/dashboard" : "/login"} className={BTN}>
                  {signedIn ? "Go to my dashboard" : "Create a surprise"}
                </Link>
                <Link href="/demo" className={BTN_LIGHT}>See the demo</Link>
              </div>
            </section>
          </Reveal>
        </main>

        <SiteFooter />
      </div>
    </div>
  );
}
