"use client";

import { motion } from "framer-motion";
import Spinner from "./platform/Spinner";

interface MusicToggleProps {
  isPlaying: boolean;
  /** the song is still loading / buffering */
  isLoading?: boolean;
  onToggle: () => void;
  /** Show the couple sticker above the toggle (letter screen, mobile only). */
  showCoupleSticker?: boolean;
}

/** Soundwave pill pinned to the bottom of the screen: plays / pauses whatever music is active. */
export default function MusicToggle({ isPlaying, isLoading = false, onToggle, showCoupleSticker = false }: MusicToggleProps) {
  return (
    <div className="fixed bottom-2.5 sm:bottom-4 inset-x-0 flex flex-col justify-center items-center z-50 pointer-events-none select-none">
      {showCoupleSticker && (
        <motion.div
          initial={{ opacity: 0, y: 15, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          whileHover={{ scale: 1.08, y: -2 }}
          whileTap={{ scale: 0.96 }}
          className="lg:hidden pointer-events-auto cursor-pointer select-none mb-1.5 sm:mb-2"
          title="Cute Couple Sticker 💖"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/letter-couple-sticker.png"
            alt="Couple Sticker"
            className="w-24 sm:w-28 md:w-32 h-auto object-contain filter drop-shadow-lg"
          />
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        whileHover={{ scale: 1.08, y: -2 }}
        whileTap={{ scale: 0.94 }}
        onClick={onToggle}
        title={isPlaying ? "Pause Music" : "Play Music"}
        className="pointer-events-auto cursor-pointer relative flex items-center justify-center filter drop-shadow-md hover:drop-shadow-xl transition-all"
      >
        <div
          className={`relative overflow-hidden rounded-full border-2 transition-all duration-300 ${
            isPlaying
              ? "border-pink-300/80 shadow-lg shadow-pink-500/25 ring-2 ring-pink-400/40"
              : "border-pink-200/50 shadow-md opacity-80"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/spotify-soundwave-banner.png"
            alt={isPlaying ? "Pause music" : "Play music"}
            className={`w-36 sm:w-44 md:w-52 h-auto object-contain transition-all duration-300 ${
              isPlaying ? "brightness-100" : "brightness-90"
            }`}
          />
        </div>

        {isLoading && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/35 text-white">
            <Spinner className="h-5 w-5" />
          </span>
        )}

        {isPlaying && !isLoading && (
          <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
          </span>
        )}
      </motion.div>
    </div>
  );
}
