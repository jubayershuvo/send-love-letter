import Link from "@/components/platform/LoadingLink";
import {
  ArrowRight,
  ChevronDown,
  Flower2,
  Gift,
  Heart,
  Image as ImageIcon,
  Link2,
  Lock,
  Mail,
  Music,
  PenLine,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { BTN, BTN_LIGHT } from "@/components/platform/ui";
import { SITE } from "@/data/site";
import FloatingHearts from "@/components/FloatingHearts";
import Reveal from "@/components/landing/Reveal";
import SiteHeader from "@/components/landing/SiteHeader";
import SiteFooter from "@/components/landing/SiteFooter";

export const dynamic = "force-dynamic";

const STEPS = [
  { icon: Sparkles, title: "Sign in with Google", text: "One tap. No passwords to remember, nothing to install." },
  { icon: PenLine, title: "Make it yours", text: "Pick your username, their name, your photos and write your own love letter." },
  { icon: Lock, title: "Set a secret code", text: "Choose a 4-digit code and a cute hint that only they will understand." },
  { icon: Link2, title: "Share the link", text: "Send it anywhere. They enter the code, and the surprise unlocks." },
];

const FEATURES = [
  { icon: Lock, title: "Lock-screen keypad", text: "A phone-style keypad guards your surprise. Only the person with the code gets in." },
  { icon: Gift, title: "A gift to unwrap", text: "A little gift box opens a step-by-step journey, one sweet moment at a time." },
  { icon: Flower2, title: "Bouquet of notes", text: "A bouquet where every flower hides a small message just for them." },
  { icon: Music, title: "Songs with lyrics", text: "A cozy music player with a karaoke-style lyric bubble, so the song says what you can't." },
  { icon: ImageIcon, title: "Your photos, your names", text: "Add both of your photos and personalise every greeting with their name." },
  { icon: Mail, title: "A real love letter", text: "Your words on ruled paper in a handwriting font, signed with your name." },
];

const JOURNEY = [
  { img: "/assets/shy-cat-fingers.png", title: "1 · The lock", text: "They open your link and meet the keypad. Your hint helps if they get stuck." },
  { img: "/assets/gift-box-clean.png", title: "2 · The gift", text: "Confetti, a gift box and a welcome that already knows their name." },
  { img: "/assets/kitten-tulips.png", title: "3 · The bouquet", text: "Flowers open one by one, each with a message from your heart." },
  { img: "/assets/singing-cat.png", title: "4 · The songs", text: "Music plays with lyrics floating by, a perfect soundtrack for the moment." },
  { img: "/assets/envelope-bear.png", title: "5 · The letter", text: "The grand finale: your love letter, written just for them." },
];

const FAQ = [
  { q: "Is it free?", a: "Yes. Sign in with Google, create your surprise and share the link." },
  { q: "Can anyone open my surprise?", a: "Only people who have both your link and your secret code. The code is checked on the server, so it is never exposed in the page." },
  { q: "What do I need to get started?", a: "Just a Google account. Everything runs in the browser, on phone or computer." },
  { q: "Can I edit my surprise later?", a: "Anytime. Change the letter, photos, code or hint from your dashboard, and the same link keeps working." },
  { q: "Can I make more than one?", a: "Yes. Create a different surprise for every person you love, each with its own link and code." },
];

function PhoneMock() {
  return (
    <div className="relative mx-auto w-64 sm:w-72 rotate-3 animate-float">
      <div className="rounded-[2.6rem] border-[10px] border-white bg-white/70 p-4 shadow-[0_30px_60px_rgba(244,114,182,0.35)] backdrop-blur-xl">
        <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-pink-200" />
        <p className="text-center font-handwriting text-2xl font-bold text-pink-700">For Someone Special 💖</p>
        <div className="mt-3 flex justify-center gap-2">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-3 w-3 rounded-full border border-pink-300 ${i < 2 ? "bg-pink-400" : "bg-white"}`} />
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k, i) =>
            k ? (
              <div key={i} className="flex h-10 items-center justify-center rounded-xl border border-pink-100 bg-white/90 text-lg text-pink-900 shadow-sm">
                {k}
              </div>
            ) : (
              <div key={i} />
            ),
          )}
        </div>
        <p className="mt-3 text-center text-xs text-pink-500">Need a hint? 💭</p>
      </div>
    </div>
  );
}

export default async function Home() {
  let signedIn = false;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    signedIn = !!data.user;
  } catch {
    /* Supabase not configured yet */
  }
  const ctaHref = signedIn ? "/dashboard" : "/login";
  const ctaText = signedIn ? "Go to my dashboard" : "Create my surprise";

  return (
    <div className="relative">
      <FloatingHearts />
      <div className="relative z-10">
        <SiteHeader signedIn={signedIn} />

        {/* HERO */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 md:grid-cols-2 md:pt-20">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-pink-200 bg-white/80 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-pink-600">
              <Heart size={14} className="fill-pink-400 text-pink-400" /> Made for the ones you love
            </span>
            <h1 className="mt-5 font-handwriting text-5xl font-bold leading-tight text-pink-800 sm:text-6xl lg:text-7xl">
              {SITE.name}
            </h1>
            <p className="mt-4 text-xl font-semibold text-pink-700 sm:text-2xl">{SITE.tagline}</p>
            <p className="mt-4 max-w-lg text-pink-700/90">
              Build a locked, animated love surprise with a bouquet, songs, photos and a handwritten-style letter. Give it
              a secret code, share one link, and watch their face light up.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href={ctaHref} className={`${BTN} !px-8 !py-3 text-lg`}>
                {ctaText} <ArrowRight size={18} />
              </Link>
              <Link href="/demo" className={`${BTN_LIGHT} !px-6 !py-3 text-base`}>
                See a live demo
              </Link>
            </div>
            <p className="mt-4 text-sm text-pink-500">
              Demo: enter any code to unlock
            </p>
          </Reveal>

          <Reveal delay={0.15} className="relative">
            <PhoneMock />
            <img src="/assets/cat-holding-pink-heart.png" alt="" className="absolute -left-2 bottom-0 w-28 animate-float sm:w-36" />
            <img src="/assets/note-sticker-2.png" alt="" className="absolute -right-2 top-2 w-20 -rotate-12 animate-float sm:w-24" />
          </Reveal>
        </section>

        {/* TRUST STRIP */}
        <section className="mx-auto max-w-6xl px-4">
          <Reveal>
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 rounded-3xl border-2 border-white/90 bg-white/70 px-6 py-5 text-sm font-semibold text-pink-700 shadow-[0_20px_50px_rgba(244,114,182,0.15)] backdrop-blur-xl">
              <span>🔒 Code-protected</span>
              <span>📱 Works on any phone</span>
              <span>💌 Written by you</span>
              <span>🎶 Songs &amp; lyrics</span>
              <span>🔗 One shareable link</span>
            </div>
          </Reveal>
        </section>

        {/* HOW IT WORKS */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20">
          <Reveal className="text-center">
            <p className="font-handwriting text-2xl text-pink-500">Simple as sending a text</p>
            <h2 className="mt-1 text-3xl font-bold text-pink-800 sm:text-4xl">How it works</h2>
          </Reveal>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.08}>
                <div className="relative h-full rounded-3xl border-2 border-white/90 bg-white/80 p-6 shadow-[0_20px_50px_rgba(244,114,182,0.15)] backdrop-blur-xl">
                  <span className="absolute -top-4 left-6 flex h-8 w-8 items-center justify-center rounded-full bg-key-pink text-sm font-bold text-white shadow-md">
                    {i + 1}
                  </span>
                  <s.icon className="mt-2 text-pink-500" size={30} />
                  <h3 className="mt-3 text-lg font-bold text-pink-800">{s.title}</h3>
                  <p className="mt-1 text-sm text-pink-700/90">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* FEATURES */}
        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10">
          <Reveal className="text-center">
            <p className="font-handwriting text-2xl text-pink-500">Everything in one surprise</p>
            <h2 className="mt-1 text-3xl font-bold text-pink-800 sm:text-4xl">Little details that feel like magic</h2>
          </Reveal>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={(i % 3) * 0.08}>
                <div className="group h-full rounded-3xl border-2 border-white/90 bg-white/80 p-6 shadow-[0_20px_50px_rgba(244,114,182,0.15)] backdrop-blur-xl transition hover:-translate-y-1 hover:shadow-[0_25px_60px_rgba(244,114,182,0.3)]">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-100 text-pink-500 transition group-hover:bg-key-pink group-hover:text-white">
                    <f.icon size={24} />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-pink-800">{f.title}</h3>
                  <p className="mt-1 text-sm text-pink-700/90">{f.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* JOURNEY */}
        <section className="mx-auto max-w-6xl px-4 py-20">
          <Reveal className="text-center">
            <p className="font-handwriting text-2xl text-pink-500">What they will see</p>
            <h2 className="mt-1 text-3xl font-bold text-pink-800 sm:text-4xl">A journey from lock to letter</h2>
          </Reveal>
          <div className="mt-14 space-y-8">
            {JOURNEY.map((j, i) => (
              <Reveal key={j.title}>
                <div
                  className={`flex flex-col items-center gap-6 rounded-3xl border-2 border-white/90 bg-white/75 p-6 shadow-[0_20px_50px_rgba(244,114,182,0.15)] backdrop-blur-xl sm:gap-10 sm:p-8 ${
                    i % 2 ? "sm:flex-row-reverse" : "sm:flex-row"
                  }`}
                >
                  <img src={j.img} alt="" className="h-36 w-36 shrink-0 animate-float object-contain sm:h-44 sm:w-44" />
                  <div className="text-center sm:text-left">
                    <h3 className="font-handwriting text-3xl font-bold text-pink-700">{j.title}</h3>
                    <p className="mt-2 text-pink-700/90">{j.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* LETTER QUOTE */}
        <section className="mx-auto max-w-3xl px-4 py-10">
          <Reveal>
            <div className="lined-paper-ruled rounded-3xl border-2 border-white bg-card-soft p-8 text-center shadow-[0_20px_50px_rgba(244,114,182,0.2)] sm:p-10">
              <p className="font-patrick text-2xl text-pink-800 sm:text-3xl">
                Some feelings are too big for a text message. Put them in a letter, wrap them in a surprise, and let them
                find it themselves.
              </p>
              <p className="mt-4 font-handwriting text-2xl text-pink-500">— with love 💖</p>
            </div>
          </Reveal>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-20">
          <Reveal className="text-center">
            <p className="font-handwriting text-2xl text-pink-500">Good to know</p>
            <h2 className="mt-1 text-3xl font-bold text-pink-800 sm:text-4xl">Questions &amp; answers</h2>
          </Reveal>
          <div className="mt-10 space-y-3">
            {FAQ.map((f) => (
              <Reveal key={f.q}>
                <details className="group rounded-2xl border-2 border-white/90 bg-white/80 p-5 shadow-sm backdrop-blur-xl">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold text-pink-800">
                    {f.q}
                    <ChevronDown size={18} className="shrink-0 text-pink-400 transition group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm text-pink-700/90">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="mx-auto max-w-4xl px-4 pb-10">
          <Reveal>
            <div className="rounded-[2rem] border-2 border-white/90 bg-white/80 p-8 text-center shadow-[0_20px_50px_rgba(244,114,182,0.25)] backdrop-blur-xl sm:p-12">
              <img src="/assets/chibi-hugging-heart.png" alt="" className="mx-auto h-28 animate-float" />
              <h2 className="mt-4 font-handwriting text-4xl font-bold text-pink-800 sm:text-5xl">Ready to make their day?</h2>
              <p className="mx-auto mt-3 max-w-md text-pink-700">It takes a few minutes to write something they will remember for years.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link href={ctaHref} className={`${BTN} !px-8 !py-3 text-lg`}>
                  {ctaText} <ArrowRight size={18} />
                </Link>
                <Link href="/demo" className={`${BTN_LIGHT} !px-6 !py-3 text-base`}>
                  Try the demo
                </Link>
              </div>
            </div>
          </Reveal>
        </section>

        <SiteFooter />
      </div>
    </div>
  );
}
