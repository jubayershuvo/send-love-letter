import type { Metadata } from "next";
import Link from "@/components/platform/LoadingLink";
import FloatingHearts from "@/components/FloatingHearts";
import { BTN, BTN_LIGHT, CARD } from "@/components/platform/ui";

export const metadata: Metadata = {
  title: "Page not found 💔",
};

/** Global 404 page. Also shown when a shared surprise link does not exist. */
export default function NotFound() {
  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden p-4">
      {/* Same gingham background as the surprises hub */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/assets/gingham-horizontal.png')", backgroundColor: "#fff9f9" }}
      />
      <FloatingHearts />

      <div className={`${CARD} relative z-10 max-w-md text-center`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/shy-cat-fingers.png"
          alt="Shy cat"
          className="mx-auto h-36 w-auto select-none object-contain drop-shadow-xl sm:h-44"
        />

        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-pink-200 bg-pink-100 px-3 py-0.5 text-xs font-semibold text-pink-700">
          Error 404
        </span>

        <h1
          style={{ fontFamily: "'Hangyaboly', cursive" }}
          className="mt-2 text-6xl leading-none tracking-wide text-pink-800 sm:text-7xl"
        >
          404
        </h1>
        <h2 className="mt-3 text-xl font-bold text-pink-800">Oops, this page is lost 💔</h2>
        <p className="mt-2 text-sm font-medium leading-relaxed text-pink-600">
          We couldn&apos;t find what you were looking for. The link may be wrong, or the surprise was removed by its
          creator.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className={BTN}>
            Go home 🏠
          </Link>
          <Link href="/dashboard" className={BTN_LIGHT}>
            My surprises
          </Link>
        </div>
      </div>
    </main>
  );
}
