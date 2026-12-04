import Link from "@/components/platform/LoadingLink";
import { SITE } from "@/data/site";

export default function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-white/60 bg-white/60 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-pink-700 sm:flex-row">
        <p className="font-handwriting text-2xl font-bold">💌 {SITE.name}</p>
        <nav className="flex flex-wrap items-center justify-center gap-5 font-semibold">
          <Link href="/demo" className="hover:text-pink-500">Demo</Link>
          <Link href="/login" className="hover:text-pink-500">Sign in</Link>
          <Link href="/developer" className="hover:text-pink-500">Developer</Link>
        </nav>
        <p className="text-pink-500">© {new Date().getFullYear()} · Made with 💖</p>
      </div>
    </footer>
  );
}
