import Link from "@/components/platform/LoadingLink";
import { SITE } from "@/data/site";
import { BTN } from "@/components/platform/ui";

export default function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/60 bg-white/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-handwriting text-2xl font-bold text-pink-700">
          <span aria-hidden="true">💌</span> {SITE.name}
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-semibold text-pink-700 md:flex">
          <Link href="/#how" className="hover:text-pink-500">How it works</Link>
          <Link href="/#features" className="hover:text-pink-500">Features</Link>
          <Link href="/#faq" className="hover:text-pink-500">FAQ</Link>
          <Link href="/developer" className="hover:text-pink-500">Developer</Link>
        </nav>
        <Link href={signedIn ? "/dashboard" : "/login"} className={`${BTN} !py-2 !px-5 text-sm`}>
          {signedIn ? "Dashboard" : "Get started"}
        </Link>
      </div>
    </header>
  );
}
