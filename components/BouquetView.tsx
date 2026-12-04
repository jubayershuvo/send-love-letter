"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Sparkles, X } from "lucide-react";
import NavArrow from "./NavArrow";
import { config, BouquetNote } from "@/data/config";
import { fireConfetti } from "@/lib/utils";
import { useSurprise } from "@/lib/surprise-context";

interface BouquetViewProps {
  onBack: () => void;
  onNext?: () => void;
}

/** Positions of the six tulips around the bouquet (3 left, 3 right). */
const FLOWER_POSITIONS = [
  { left: "18%", top: "22%" },
  { left: "14%", top: "50%" },
  { left: "18%", top: "78%" },
  { left: "82%", top: "22%" },
  { left: "86%", top: "50%" },
  { left: "82%", top: "78%" },
];

const ARROW_LEFT =
  "fixed bottom-[74px] left-3 sm:left-4 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 lg:left-8 z-40 p-1 cursor-pointer filter drop-shadow-md lg:drop-shadow-lg transition-transform focus:outline-none select-none";
const ARROW_RIGHT =
  "fixed bottom-[74px] right-3 sm:right-4 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 lg:right-8 z-40 p-1 cursor-pointer filter drop-shadow-md lg:drop-shadow-lg transition-transform focus:outline-none select-none";

export default function BouquetView({ onBack, onNext }: BouquetViewProps) {
  const surprise = useSurprise();
  const bouquet = config.bouquet;
  // Custom flowers (line + photo each) fall back to the default note when a field is empty.
  const notes: (BouquetNote & { photo?: string | null })[] = surprise?.flowers
    ? bouquet.notes.map((def, i) => ({
        ...def,
        text: surprise.flowers?.[i]?.text?.trim() || def.text,
        photo: surprise.flowers?.[i]?.photo ?? null,
      }))
    : bouquet.notes;

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [opened, setOpened] = useState<number[]>([]);

  const openNote = (index: number) => {
    setActiveIndex(index);
    if (!opened.includes(index)) {
      const next = [...opened, index];
      setOpened(next);
      if (next.length === notes.length) fireConfetti.allNotesOpened();
      else fireConfetti.noteOpened();
    }
  };

  const closeNote = () => setActiveIndex(null);

  const allOpened = notes.length > 0 && opened.length === notes.length;
  const activeNote = activeIndex !== null ? notes[activeIndex] : null;
  const sticker = activeNote?.sticker ?? null;
  const photo = (activeNote as { photo?: string | null } | null)?.photo ?? null;

  return (
    <div className="relative z-10 h-screen max-h-screen flex flex-col items-center justify-between p-2 sm:p-4 pb-14 sm:pb-16 overflow-hidden">
      <NavArrow direction="left" onClick={onBack} title="Previous / Back to Surprises" className={ARROW_LEFT} />
      {onNext && <NavArrow direction="right" onClick={onNext} title="Next Surprise" className={ARROW_RIGHT} />}

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-5xl flex-1 flex flex-col items-center justify-between bg-white/65 md:bg-white/75 backdrop-blur-xl rounded-[2rem] md:rounded-[2.5rem] border-2 border-white/90 shadow-[0_20px_50px_rgba(244,114,182,0.2)] p-3 md:p-6 my-auto overflow-hidden relative"
      >
        {/* Header */}
        <div className="text-center mb-1 md:mb-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-semibold bg-pink-100 text-pink-700 border border-pink-200 mb-1">
            <Sparkles className="w-3.5 h-3.5 text-pink-500" />
            {bouquet.badge}
          </span>
          <h2
            style={{ fontFamily: "'Hangyaboly', cursive" }}
            className="text-2xl sm:text-3xl md:text-4xl text-pink-800 tracking-wide leading-tight"
          >
            {bouquet.title}
          </h2>
          <p className="text-pink-600 text-xs md:text-sm font-sans font-medium mt-0.5">{bouquet.subtitle}</p>
        </div>

        {/* Bouquet + flowers */}
        <div className="relative w-full max-w-4xl flex-1 min-h-[380px] flex items-center justify-center">
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none flex flex-col items-center select-none">
            <div className="relative">
              <div className="absolute inset-0 bg-pink-300/30 rounded-full filter blur-2xl" />
              <motion.img
                animate={{ y: [0, -6, 0], rotate: [-1, 1, -1] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
                src={bouquet.bouquetImage}
                alt="Kitten with Tulips"
                className="h-56 sm:h-64 md:h-80 w-auto object-contain filter drop-shadow-2xl select-none"
              />
            </div>

            {allOpened && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="mt-2 px-3.5 py-1 bg-white/90 backdrop-blur-md rounded-full border border-pink-200 shadow-md flex items-center gap-1.5"
              >
                <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                <span className="text-xs font-bold text-pink-700 font-sans">{bouquet.completedMessage}</span>
              </motion.div>
            )}
          </div>

          {notes.slice(0, FLOWER_POSITIONS.length).map((note, index) => {
            const pos = FLOWER_POSITIONS[index];
            const isOpened = opened.includes(index);
            return (
              <div
                key={note.id ?? index}
                className="absolute z-20 flex items-center justify-center"
                style={{ left: pos.left, top: pos.top, transform: "translate(-50%, -50%)" }}
              >
                <motion.button
                  whileHover={{ scale: 1.18, rotate: index % 2 === 0 ? 6 : -6 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => openNote(index)}
                  className="relative flex flex-col items-center group cursor-pointer focus:outline-none select-none"
                >
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 2.6 + index * 0.3, repeat: Infinity, ease: "easeInOut" }}
                    className="relative"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={bouquet.flowerImage}
                      alt={`Tulip ${index + 1}`}
                      className="h-16 sm:h-20 md:h-24 w-auto object-contain filter drop-shadow-md group-hover:drop-shadow-xl transition-all"
                    />
                    {!isOpened && (
                      <motion.span
                        animate={{ scale: [1, 1.25, 1], opacity: [0.85, 1, 0.85] }}
                        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute top-0 right-1 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-rose-500 ring-2 ring-white shadow-sm"
                        title="Unopened note"
                      />
                    )}
                  </motion.div>
                </motion.button>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Note popup */}
      <AnimatePresence>
        {activeNote && (
          <motion.div
            key="note-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={closeNote}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-pink-950/45 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 15 }}
              transition={{ type: "spring", damping: 28, stiffness: 340 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md bg-[#FFFDFB] rounded-3xl border border-pink-100 shadow-[0_20px_50px_rgba(244,114,182,0.22)] p-6 sm:p-7 overflow-hidden select-text"
            >
              <button
                onClick={closeNote}
                title="Close"
                className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full text-pink-400 hover:text-pink-700 hover:bg-pink-50 flex items-center justify-center transition-colors focus:outline-none cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {photo ? (
                <div className="flex justify-center items-center mb-3 pt-1">
                  <motion.div
                    initial={{ scale: 0.85, opacity: 0, rotate: -4 }}
                    animate={{ scale: 1, opacity: 1, rotate: -2 }}
                    transition={{ type: "spring", damping: 22, stiffness: 280 }}
                    className="bg-white p-1.5 pb-5 rounded-lg border border-pink-100 shadow-lg"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo}
                      alt="Memory"
                      className="h-40 sm:h-48 w-auto max-w-[75vw] rounded object-cover select-none pointer-events-none"
                    />
                  </motion.div>
                </div>
              ) : sticker ? (
                <div className="flex justify-center items-center mb-3 pt-1">
                  <motion.img
                    initial={{ scale: 0.82, opacity: 0, y: -8 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    transition={{ type: "spring", damping: 22, stiffness: 280 }}
                    src={sticker}
                    alt="Love Note Sticker"
                    className="h-28 sm:h-36 max-h-40 w-auto max-w-[85%] object-contain filter drop-shadow-md select-none pointer-events-none rounded-2xl mix-blend-multiply"
                  />
                </div>
              ) : (
                <div className="flex justify-center items-center mb-3 pt-2">
                  <motion.img
                    initial={{ scale: 0.82, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    src={bouquet.flowerImage}
                    alt="Tulip"
                    className="w-14 h-14 sm:w-16 sm:h-16 object-contain filter drop-shadow-sm select-none pointer-events-none"
                  />
                </div>
              )}

              {activeNote.title && !activeNote.title.toLowerCase().startsWith("note") && (
                <h3
                  style={{ fontFamily: "'Hangyaboly', cursive" }}
                  className="text-xl sm:text-2xl text-pink-900 leading-tight text-center mb-2"
                >
                  {activeNote.title}
                </h3>
              )}

              <div className="w-16 h-0.5 bg-pink-200/70 rounded-full mx-auto mb-3.5" />

              <div className="max-h-[50vh] overflow-y-auto px-2 text-[#422025] text-center text-sm sm:text-base leading-relaxed font-sans font-medium selection:bg-pink-200">
                {activeNote.text}
              </div>

              <div className="mt-5 pt-3 border-t border-pink-50 text-center">
                <button
                  onClick={closeNote}
                  className="inline-block text-[11px] sm:text-xs text-pink-400 hover:text-pink-600 transition-colors font-sans tracking-wide cursor-pointer focus:outline-none"
                >
                  tap to go back
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
