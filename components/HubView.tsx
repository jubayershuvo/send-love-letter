"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { Lock } from "lucide-react";
import { config } from "@/data/config";
import { scrollToTop } from "@/lib/utils";
import { useSurprise } from "@/lib/surprise-context";

interface HubViewProps {
  onSelectSurprise: (id: string) => void;
  onLock: () => void;
}

export default function HubView({ onSelectSurprise, onLock }: HubViewProps) {
  const surprise = useSurprise();
  const hub = config.surprisesHub;
  const subtitle = surprise ? `${surprise.recipientName}, ${hub.subtitle.charAt(0).toLowerCase()}${hub.subtitle.slice(1)}` : hub.subtitle;
  // One gift box only: it starts step 1, the arrows then lead through the rest.
  const gifts = hub.gifts.slice(0, 1);

  useEffect(() => {
    scrollToTop();
  }, []);

  return (
    <div className="relative z-10 min-h-[100dvh] flex flex-col items-center justify-start md:justify-center p-4 md:p-8 pb-24 sm:pb-28">
      {/* Gingham backgrounds (the mobile-specific image was not part of the export, so the wide one is reused) */}
      <div
        className="fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat transition-all duration-700 pointer-events-none"
        style={{
          backgroundImage: "url('/assets/gingham-horizontal.png')",
          backgroundColor: "#fff9f9",
        }}
      />

      {/* Banner */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center max-w-2xl mb-5 md:mb-12 flex flex-col items-center"
      >
        <div className="relative w-[310px] sm:w-[410px] md:w-[490px] aspect-[523/174] flex items-center justify-center select-none filter drop-shadow-md hover:scale-105 transition-transform duration-300">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={hub.bannerImage}
            alt={hub.title}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          />
          <div className="absolute top-[28%] bottom-[19%] left-[10%] right-[13%] z-10 flex flex-col items-center justify-center text-center pointer-events-none">
            <h1
              style={{ fontFamily: "'Cinzel', serif" }}
              className="text-xs sm:text-base md:text-xl lg:text-2xl font-cinzel font-bold text-pink-900 uppercase tracking-wider sm:tracking-widest leading-none"
            >
              {hub.title}
            </h1>
            <p
              style={{ fontFamily: "'Nunito Sans', sans-serif" }}
              className="text-pink-800/85 text-[10px] sm:text-xs md:text-sm font-nunito font-semibold tracking-normal mt-1 sm:mt-1.5 leading-none"
            >
              {subtitle}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Gift boxes */}
      <div className="flex-1 md:flex-none flex flex-col md:flex-row items-center justify-center gap-10 md:gap-14 w-full max-w-5xl px-4 my-6">
        {gifts.map((gift, index) => (
          <motion.div
            key={gift.id}
            initial={{ opacity: 0, scale: 0, y: 70 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.15 + index * 0.16 }}
            whileHover={{ scale: 1.08, y: -10, transition: { duration: 0.2, ease: "easeOut" } }}
            whileTap={{ scale: 0.95, transition: { duration: 0.1 } }}
            onClick={() => onSelectSurprise(gift.id)}
            title={`${gift.tag}: ${gift.title}`}
            className="cursor-pointer relative flex flex-col items-center justify-center select-none"
          >
            <motion.img
              src={hub.giftImage}
              alt={`${gift.tag} gift box`}
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 2.2 + index * 0.3, repeat: Infinity, ease: "easeInOut" }}
              className="h-48 md:h-60 w-auto object-contain filter drop-shadow-xl hover:drop-shadow-2xl transition-all pointer-events-none"
            />
          </motion.div>
        ))}
      </div>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onLock}
        className="mt-auto md:mt-8 mb-4 text-xs font-nunito font-semibold text-pink-700 bg-white/70 backdrop-blur-md px-4 py-2 rounded-full border border-pink-200/90 hover:bg-white/90 flex items-center gap-1.5 transition-all shadow-sm z-30"
      >
        <Lock className="w-3.5 h-3.5" />
        <span>{hub.lockButtonLabel}</span>
      </motion.button>
    </div>
  );
}
