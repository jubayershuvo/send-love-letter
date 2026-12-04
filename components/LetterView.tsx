"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Heart, Mail, MessageCircleHeart, RotateCcw, Sparkles } from "lucide-react";
import Spinner from "./platform/Spinner";
import { startReply } from "@/lib/reply";
import NavArrow from "./NavArrow";
import { config } from "@/data/config";
import { fireConfetti } from "@/lib/utils";
import { useSurprise } from "@/lib/surprise-context";

interface LetterViewProps {
  onBack: () => void;
  onRestart: () => void;
}

const PILL_MOBILE =
  "flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/95 hover:bg-white text-rose-950 text-xs font-semibold shadow-md border border-rose-200 transition-all cursor-pointer select-none";
const PILL_DESKTOP =
  "flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 hover:bg-white text-pink-600 text-sm font-semibold shadow-sm border border-pink-200 transition-all cursor-pointer";

export default function LetterView({ onBack, onRestart }: LetterViewProps) {
  const surprise = useSurprise();
  const letter = surprise
    ? {
        ...config.letter,
        recipient: `Dear ${surprise.recipientName},`,
        paragraphs: surprise.letterParagraphs ?? config.letter.paragraphs,
        senderName: surprise.senderName ? `${surprise.senderName} 💖` : config.letter.senderName,
      }
    : config.letter;

  const router = useRouter();
  const [replying, setReplying] = useState(false);
  // Receiver taps Reply -> sign in -> make a surprise for the sender -> share its link.
  const handleReply = () => {
    if (!surprise || replying) return;
    setReplying(true);
    startReply({
      name: surprise.senderName || surprise.username,
      gender: surprise.senderGender,
      from: surprise.recipientName,
    });
    router.push("/login");
  };

  const [isOpen, setIsOpen] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [sealToast, setSealToast] = useState(false);
  const [sealMessage, setSealMessage] = useState("I Love You Forever & Always! 💖");

  const handleWaxSeal = () => {
    setSealMessage("Sealed with Love Forever & Always! 💖");
    setSealToast(true);
    setTimeout(() => setSealToast(false), 2400);
    fireConfetti.waxSeal();
  };

  return (
    <div className="relative z-10 h-screen max-h-screen flex flex-col items-center justify-between p-2 sm:p-3 md:p-4 pb-14 sm:pb-16 overflow-hidden select-none">
      {/* Desktop background (gingham) */}
      <div
        className="fixed inset-0 pointer-events-none -z-10 bg-cover bg-center bg-no-repeat transition-all duration-700 hidden md:block"
        style={{ backgroundImage: "url('/assets/gingham-horizontal.png')", backgroundColor: "#fff9f9" }}
      />
      {/* Mobile background: gingham, or deep red while the letter is open */}
      <div
        className="fixed inset-0 pointer-events-none -z-10 bg-cover bg-center bg-no-repeat transition-all duration-700 block md:hidden"
        style={{
          backgroundImage: isOpen
            ? "radial-gradient(ellipse at center, #52050B 0%, #3D0103 60%, #260002 100%)"
            : "url('/assets/gingham-horizontal.png')",
          backgroundColor: isOpen ? "#3D0103" : "#FFF5F6",
        }}
      />

      {/* =============================== MOBILE =============================== */}
      <div className="flex lg:hidden flex-col items-center justify-between w-full h-full relative z-20">
        <div className="fixed top-3 left-3 right-3 z-50 flex items-center justify-between pointer-events-none">
          <motion.button
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.9 }}
            onClick={onBack}
            title="Previous page"
            className="p-1 cursor-pointer filter drop-shadow-md focus:outline-none select-none pointer-events-auto"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/nav-arrow-left.png"
              alt="Previous page"
              className="w-10 h-10 object-contain pointer-events-none"
            />
          </motion.button>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            {isOpen && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => { setIsOpen(false); setHasScrolled(false); }}
                title="Close letter into envelope"
                className={PILL_MOBILE}
              >
                <Mail className="w-3.5 h-3.5 text-rose-800" />
                <span>Envelope</span>
              </motion.button>
            )}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onRestart}
              title="Restart Journey"
              className={PILL_MOBILE}
            >
              <RotateCcw className="w-3.5 h-3.5 text-rose-800" />
              <span>Replay</span>
            </motion.button>
            {surprise && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleReply}
                disabled={replying}
                title="Reply with your own surprise"
                className={`${PILL_MOBILE} !bg-pink-500 !text-white !border-pink-500`}
              >
                {replying ? <Spinner className="w-3.5 h-3.5" /> : <MessageCircleHeart className="w-3.5 h-3.5" />}
                <span>Reply</span>
              </motion.button>
            )}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="mobile-letter-stage"
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16, transition: { duration: 0.25, repeat: 0 } }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="relative my-auto w-[92%] sm:w-[88%] max-w-[360px] sm:max-w-[390px] aspect-[497/677] max-h-[72vh] sm:max-h-[75vh] select-none flex items-center justify-center filter drop-shadow-[0_20px_45px_rgba(0,0,0,0.65)] -translate-y-8 sm:-translate-y-10 mb-16 sm:mb-20"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/wax-seal-card-cutout.png"
                alt="Handmade Love Letter Card with Heart Wax Seal"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
              />

              <motion.button
                whileHover={{ scale: 1.15, rotate: 2 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleWaxSeal}
                title="Tap the heart wax seal! 💌"
                className="absolute top-[0%] left-1/2 -translate-x-1/2 w-16 h-16 sm:w-20 sm:h-20 rounded-full cursor-pointer z-20 focus:outline-none flex items-center justify-center group"
              >
                <span className="w-10 h-10 rounded-full border border-amber-300/40 group-hover:border-amber-400 animate-ping opacity-40 pointer-events-none" />
              </motion.button>

              <div
                onScroll={() => setHasScrolled(true)}
                className="absolute top-[16%] bottom-[8%] left-[10%] right-[10%] z-10 flex flex-col justify-start overflow-y-auto overflow-x-hidden scrollbar-none no-scrollbar select-text pb-4"
                style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
              >
                <div className="flex items-baseline justify-between mb-2 pb-1 border-b border-[#5A0D14]/20">
                  <span className="font-patrick font-bold text-[#5A0D14] text-sm sm:text-base tracking-wide">
                    {letter.recipient}
                  </span>
                  {letter.date && (
                    <span className="font-patrick text-[10px] sm:text-[11px] text-[#7A1F26] italic">
                      {letter.date}
                    </span>
                  )}
                </div>

                {letter.paragraphs.map((paragraph, i) => (
                  <motion.p
                    key={i}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + i * 0.1 }}
                    className="font-patrick font-medium text-[#2A1418] text-[13px] sm:text-[14px] leading-relaxed tracking-wide mb-2.5"
                  >
                    {paragraph}
                  </motion.p>
                ))}

                <div className="text-right mt-2 pr-1 pb-4">
                  <p className="font-patrick text-[#7A1F26] text-xs italic">{letter.closing}</p>
                  <p className="font-patrick font-bold text-[#5A0D14] text-xs sm:text-sm tracking-wide mt-0.5">
                    {letter.senderName}
                  </p>
                </div>
              </div>

              {!hasScrolled && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0.45, 0.9, 0.45] }}
                  exit={{ opacity: 0, transition: { duration: 0.2, repeat: 0 } }}
                  transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
                  className="absolute bottom-[8.5%] left-1/2 -translate-x-1/2 z-20 pointer-events-none select-none text-center"
                >
                  <p className="font-patrick text-xs text-[#7A1F26]/85 italic tracking-wider whitespace-nowrap">
                    scroll to read ↓
                  </p>
                </motion.div>
              )}

              <AnimatePresence>
                {sealToast && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.8 }}
                    transition={{ duration: 0.3 }}
                    className="absolute bottom-[6%] left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-full bg-[#600E14] text-white font-patrick font-bold text-xs shadow-xl flex items-center gap-1.5 pointer-events-none whitespace-nowrap border border-pink-300/40"
                  >
                    <Heart className="w-3.5 h-3.5 fill-pink-400 text-pink-400 animate-pulse" />
                    <span>{sealMessage}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div
              key="mobile-envelope-stage"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05, y: -12, transition: { duration: 0.25, repeat: 0 } }}
              transition={{ duration: 0.4 }}
              className="my-auto flex flex-col items-center justify-center z-20 select-none px-4 w-full -translate-y-6 sm:-translate-y-8"
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 2.8, ease: "easeInOut" }}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  fireConfetti.envelopeOpened();
                  setIsOpen(true);
                }}
                className="relative group cursor-pointer flex flex-col items-center justify-center max-w-[310px] sm:max-w-[340px] w-full"
              >
                <div className="relative flex items-center justify-center w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/assets/envelope-bear.png"
                    alt="Cute Love Envelope"
                    className="w-full h-auto object-contain filter drop-shadow-2xl transition-transform"
                  />
                  <div className="absolute top-[62%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[54%] pointer-events-none select-none">
                    <motion.img
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.4, delay: 0.15 }}
                      src={letter.headerImage}
                      alt={letter.title}
                      className="w-full h-auto object-contain filter drop-shadow-md select-none -rotate-1"
                    />
                  </div>
                </div>

                <motion.div
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.94 }}
                  className="mt-6 px-5 py-2.5 rounded-full bg-white/95 hover:bg-white backdrop-blur-md border border-pink-200/90 shadow-xl text-pink-700 font-sans font-bold text-xs sm:text-sm flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-pink-500 animate-spin" style={{ animationDuration: "4s" }} />
                  <span>{letter.openButtonLabel}</span>
                </motion.div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* =============================== DESKTOP =============================== */}
      <div className="hidden lg:flex flex-col items-center justify-between w-full h-full relative z-20">
        <AnimatePresence>
          {isOpen && (
            <>
              <motion.div
                key="bottom-shy-cat"
                initial={{ opacity: 0, y: 50, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 50, scale: 0.9 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                whileHover={{ scale: 1.08, y: -4 }}
                whileTap={{ scale: 0.96 }}
                className="fixed bottom-0 lg:left-[calc(50%-430px)] z-20 pointer-events-auto cursor-pointer select-none"
                title="Shy Kitten 👉👈"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/shy-cat-fingers.png"
                  alt="Shy Cat Sticker"
                  className="lg:w-40 h-auto object-contain object-bottom filter drop-shadow-2xl pointer-events-none"
                />
              </motion.div>
              <motion.div
                key="bottom-cat-heart"
                initial={{ opacity: 0, y: 50, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 50, scale: 0.9 }}
                transition={{ duration: 0.5, delay: 0.25 }}
                whileHover={{ scale: 1.08, y: -4 }}
                whileTap={{ scale: 0.96 }}
                className="fixed bottom-0 lg:right-[calc(50%-430px)] z-20 pointer-events-auto cursor-pointer select-none"
                title="Sweet Cat Holding Heart"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/cat-holding-pink-heart.png"
                  alt="Cat holding pink heart"
                  className="lg:w-40 h-auto object-contain object-bottom filter drop-shadow-2xl pointer-events-none"
                />
              </motion.div>
            </>
          )}
        </AnimatePresence>

        <NavArrow
          direction="left"
          onClick={onBack}
          title="Previous / Back to Surprises"
          className="fixed lg:top-1/2 lg:-translate-y-1/2 lg:left-8 z-50 p-1 cursor-pointer filter lg:drop-shadow-md transition-transform focus:outline-none select-none"
          imageClassName="w-12 h-12 lg:w-14 lg:h-14 object-contain pointer-events-none"
        />

        <div className="w-full max-w-[620px] flex items-center justify-end gap-2 mb-2 shrink-0 z-20">
          {isOpen && (
            <motion.button
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => { setIsOpen(false); setHasScrolled(false); }}
              title="Close letter into envelope"
              className={PILL_DESKTOP}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Envelope</span>
            </motion.button>
          )}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onRestart}
            className={PILL_DESKTOP}
          >
            <RotateCcw className="w-4 h-4" />
            <span>Replay</span>
          </motion.button>
          {surprise && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleReply}
              disabled={replying}
              title="Reply with your own surprise"
              className={`${PILL_DESKTOP} !bg-pink-500 !text-white !border-pink-500`}
            >
              {replying ? <Spinner className="w-4 h-4" /> : <MessageCircleHeart className="w-4 h-4" />}
              <span>Reply</span>
            </motion.button>
          )}
        </div>

        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="letter-paper-view"
              initial={{ opacity: 0, scale: 0.88, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20, transition: { duration: 0.25, repeat: 0 } }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="relative my-auto w-full max-w-[650px] h-[calc(100vh-100px)] max-h-[780px] lg:max-h-[820px] filter drop-shadow-2xl select-none -translate-y-8 lg:-translate-y-10"
            >
              {/* Stickers around the paper */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8, rotate: -14 }}
                animate={{ opacity: 1, scale: 1, rotate: -10 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                exit={{ opacity: 0, transition: { duration: 0.2, repeat: 0 } }}
                whileHover={{ scale: 1.1, rotate: -4 }}
                className="absolute -top-12 -left-14 z-30 pointer-events-auto cursor-pointer select-none"
                title="Botanical Note"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/vintage-scrapbook-flower.png"
                  alt="Vintage Scrapbook Flower"
                  className="w-32 h-auto object-contain filter drop-shadow-xl pointer-events-none"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.8, rotate: 10 }}
                animate={{ opacity: 1, scale: 1, rotate: [8, 14, 8], y: [0, -4, 0] }}
                transition={{
                  opacity: { duration: 0.4, delay: 0.15 },
                  scale: { duration: 0.4, delay: 0.15 },
                  rotate: { repeat: Infinity, duration: 4, ease: "easeInOut" },
                  y: { repeat: Infinity, duration: 3.2, ease: "easeInOut" },
                }}
                exit={{ opacity: 0, transition: { duration: 0.2, repeat: 0 } }}
                whileHover={{ scale: 1.15, rotate: 18 }}
                className="absolute -top-12 -right-14 z-30 pointer-events-auto cursor-pointer select-none"
                title="Glitter Stars"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/glitter-stars-patch.png"
                  alt="Glitter Stars"
                  className="w-28 h-auto object-contain filter drop-shadow-xl pointer-events-none"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.8, rotate: -6 }}
                animate={{ opacity: 1, scale: 1, y: [0, -5, 0], rotate: [-6, -2, -6] }}
                transition={{
                  opacity: { duration: 0.4, delay: 0.18 },
                  scale: { duration: 0.4, delay: 0.18 },
                  y: { repeat: Infinity, duration: 3.2, ease: "easeInOut" },
                  rotate: { repeat: Infinity, duration: 4, ease: "easeInOut" },
                }}
                exit={{ opacity: 0, transition: { duration: 0.2, repeat: 0 } }}
                whileHover={{ scale: 1.15, rotate: 2 }}
                whileTap={{ scale: 0.95 }}
                className="absolute top-[30%] -left-28 z-30 pointer-events-auto cursor-pointer select-none"
                title="Chibi Hugging Heart"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/chibi-hugging-heart.png"
                  alt="Chibi hugging pink heart"
                  className="w-32 h-auto object-contain filter drop-shadow-xl pointer-events-none"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.8, rotate: 6 }}
                animate={{ opacity: 1, scale: [1, 1.04, 1], y: [0, -5, 0], rotate: [4, 8, 4] }}
                transition={{
                  opacity: { duration: 0.4, delay: 0.2 },
                  scale: { repeat: Infinity, duration: 3.8, ease: "easeInOut" },
                  y: { repeat: Infinity, duration: 3, ease: "easeInOut" },
                  rotate: { repeat: Infinity, duration: 4, ease: "easeInOut" },
                }}
                exit={{ opacity: 0, transition: { duration: 0.2, repeat: 0 } }}
                whileHover={{ scale: 1.15, rotate: 0 }}
                whileTap={{ scale: 0.95 }}
                className="absolute top-[30%] -right-28 z-30 pointer-events-auto cursor-pointer select-none"
                title="Heart Eyes Hug"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/cute-heart-eyes-doodle.png"
                  alt="Cute creature with heart eyes"
                  className="w-32 h-auto object-contain filter drop-shadow-2xl pointer-events-none"
                />
              </motion.div>

              {/* Paper */}
              <div className="relative w-full h-full bg-[#FAF6EE] rounded-[1.25rem] shadow-2xl overflow-hidden flex flex-col justify-between border border-[#221e1f]/10">
                {/* Hand-drawn dashed border */}
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none select-none z-20"
                  preserveAspectRatio="none"
                >
                  <rect
                    x="3"
                    y="3"
                    width="calc(100% - 6px)"
                    height="calc(100% - 6px)"
                    rx="14"
                    ry="14"
                    fill="none"
                    stroke="#221e1f"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="450 3 200 2 120 2"
                  />
                  <rect
                    x="4.5"
                    y="4.5"
                    width="calc(100% - 9px)"
                    height="calc(100% - 9px)"
                    rx="13"
                    ry="13"
                    fill="none"
                    stroke="#2c2728"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeDasharray="300 5 150 3"
                    opacity="0.5"
                  />
                </svg>

                <div className="relative z-10 w-full h-full pt-2 pb-3 px-10 flex flex-col justify-start overflow-hidden">
                  <div className="flex items-center justify-center shrink-0 mb-1.5">
                    <motion.img
                      initial={{ scale: 0.92, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.4 }}
                      src={letter.headerImage}
                      alt={letter.title}
                      className="w-[400px] h-[130px] object-contain filter drop-shadow-md select-none pointer-events-none"
                    />
                  </div>

                  <div className="w-full flex-1 lined-paper-ruled flex flex-col justify-start overflow-y-auto overflow-x-hidden scrollbar-none pb-2">
                    <div className="flex items-baseline justify-between w-full">
                      <p className="text-xl font-patrick patrick-hand-regular text-pink-700 font-semibold tracking-wide">
                        {letter.recipient}
                      </p>
                      {letter.date && (
                        <span className="text-sm font-patrick patrick-hand-regular text-pink-500/80 italic">
                          {letter.date}
                        </span>
                      )}
                    </div>

                    {letter.paragraphs.map((paragraph, i) => (
                      <motion.p
                        key={i}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 + i * 0.1 }}
                        className="text-gray-950 font-patrick patrick-hand-regular text-[17px] tracking-[0.015em]"
                        style={{ marginTop: "var(--lh)" }}
                      >
                        {paragraph}
                      </motion.p>
                    ))}

                    <div className="text-right pr-6 pb-2" style={{ marginTop: "var(--lh)" }}>
                      <p className="text-base font-patrick patrick-hand-regular text-pink-600">{letter.closing}</p>
                      <div className="flex items-center justify-end">
                        <p className="text-2xl font-patrick patrick-hand-regular font-bold text-pink-800 tracking-wide">
                          {letter.senderName}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="envelope-view"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.08, y: -16, transition: { duration: 0.25, repeat: 0 } }}
              transition={{ duration: 0.4 }}
              className="my-auto flex flex-col items-center justify-center z-20 select-none px-4 -translate-y-6 lg:-translate-y-8"
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 2.8, ease: "easeInOut" }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setIsOpen(true)}
                className="relative group cursor-pointer flex flex-col items-center justify-center"
              >
                <div className="relative flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/assets/envelope-bear.png"
                    alt="Cute Love Envelope"
                    className="w-[480px] lg:w-[510px] h-auto object-contain filter drop-shadow-2xl transition-transform"
                  />
                  <div className="absolute top-[62%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[54%] pointer-events-none select-none">
                    <motion.img
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.4, delay: 0.15 }}
                      src={letter.headerImage}
                      alt={letter.title}
                      className="w-full h-auto object-contain filter drop-shadow-md select-none -rotate-1 group-hover:rotate-0 group-hover:scale-105 transition-all duration-300"
                    />
                  </div>
                </div>

                <motion.div
                  whileHover={{ scale: 1.06 }}
                  className="mt-5 px-5 py-2 rounded-full bg-white/90 hover:bg-white backdrop-blur-md border border-pink-200/90 shadow-xl text-pink-700 font-sans font-bold text-sm flex items-center gap-2 group-hover:text-rose-600 transition-all"
                >
                  <Sparkles className="w-4 h-4 text-pink-500 animate-spin" style={{ animationDuration: "4s" }} />
                  <span>{letter.openButtonLabel}</span>
                </motion.div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
