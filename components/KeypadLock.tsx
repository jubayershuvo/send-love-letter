"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Delete, CircleHelp, Heart } from "lucide-react";
import StarFrame from "./StarFrame";
import { config } from "@/data/config";
import { fireConfetti } from "@/lib/utils";
import { useSurprise } from "@/lib/surprise-context";
import { createClient } from "@/lib/supabase/client";

interface KeypadLockProps {
  onUnlock: () => void;
  /** Demo mode: any code unlocks. */
  anyCode?: boolean;
}

const KEY_BASE =
  "h-14 rounded-2xl bg-white/75 hover:bg-white/95 border border-pink-100/80 text-pink-900 text-2xl font-hangyaboly shadow-sm hover:shadow-md transition-all flex items-center justify-center pt-1";

export default function KeypadLock({ onUnlock, anyCode = false }: KeypadLockProps) {
  const { passcode } = config;
  const surprise = useSurprise();
  const code = passcode.code || "1024";
  // Shared surprises: the real code never reaches the browser, it is checked on the server.
  const length = surprise ? surprise.codeLength : code.length;
  const leftPhoto = surprise?.leftPhoto ?? passcode.leftPhoto;
  const rightPhoto = surprise?.rightPhoto ?? passcode.rightPhoto;
  const hintText = surprise ? surprise.hint : passcode.hint;
  const badge = surprise ? `For ${surprise.recipientName} 💖` : passcode.badge;

  const [input, setInput] = useState("");
  const [error, setError] = useState(false);
  const [showHint, setShowHint] = useState(false);

  // Latest input, readable from the keyboard listener without re-subscribing.
  const inputRef = useRef(input);
  inputRef.current = input;

  const verify = useCallback(
    async (value: string) => {
      let ok = false;
      if (surprise) {
        const { data } = await createClient().rpc("verify_surprise", {
          p_username: surprise.username,
          p_slug: surprise.slug,
          p_code: value,
          p_template: "love",
        });
        ok = data === true;
      } else {
        ok = anyCode || value === code;
      }
      if (ok) {
        fireConfetti.unlock();
        setTimeout(onUnlock, 700);
      } else {
        setError(true);
        setTimeout(() => setInput(""), 900);
      }
    },
    [anyCode, code, onUnlock, surprise],
  );

  const press = useCallback(
    (digit: string) => {
      const current = inputRef.current;
      if (current.length >= length) return;
      const next = current + digit;
      setInput(next);
      setError(false);
      if (next.length === length) verify(next);
    },
    [length, verify],
  );

  const backspace = useCallback(() => {
    setInput((prev) => prev.slice(0, -1));
    setError(false);
  }, []);

  const clear = useCallback(() => {
    setInput("");
    setError(false);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") backspace();
      else if (e.key === "Enter" && inputRef.current.length > 0) verify(inputRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press, backspace, verify]);

  return (
    <div className="relative z-10 min-h-screen flex items-center justify-center p-4 md:p-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-4xl bg-white/65 md:bg-white/75 backdrop-blur-xl rounded-[2.5rem] border-2 border-white/90 shadow-[0_20px_50px_rgba(244,114,182,0.2)] p-6 md:p-12"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* ---------- Photos ---------- */}
          <div className="md:col-span-6 flex flex-col items-center justify-center space-y-4">
            <div className="relative w-full max-w-[370px] sm:max-w-[420px] md:max-w-[500px] lg:max-w-[540px] h-[370px] sm:h-[400px] md:h-[460px] lg:h-[490px] flex items-center justify-center py-2 overflow-visible">
              <motion.div
                initial={{ opacity: 0, x: -15, rotate: 6 }}
                animate={{ opacity: 1, x: 0, rotate: 6 }}
                transition={{ duration: 0.6 }}
                whileHover={{ scale: 1.06, rotate: 2, zIndex: 30 }}
                className="absolute top-0 left-0 sm:left-2 md:-left-2 lg:-left-4 z-20 w-[240px] h-[240px] sm:w-[265px] sm:h-[265px] md:w-[310px] md:h-[310px] lg:w-[330px] lg:h-[330px] flex items-center justify-center select-none"
              >
                <StarFrame
                  src={rightPhoto}
                  alt="Her in Scalloped Star Frame"
                  frameColor={passcode.frameColor}
                  borderColor={passcode.borderColor}
                  objectPosition={passcode.rightPhotoPosition}
                  className="w-full h-full"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 15, rotate: 11 }}
                animate={{ opacity: 1, x: 0, rotate: 11 }}
                transition={{ duration: 0.6, delay: 0.15 }}
                whileHover={{ scale: 1.06, rotate: 15, zIndex: 30 }}
                className="absolute bottom-0 right-0 sm:right-2 md:-right-2 lg:-right-4 z-10 w-[230px] h-[230px] sm:w-[255px] sm:h-[255px] md:w-[300px] md:h-[300px] lg:w-[320px] lg:h-[320px] flex items-center justify-center select-none"
              >
                <StarFrame
                  src={leftPhoto}
                  alt="Him in Scalloped Star Frame"
                  frameColor={passcode.frameColor}
                  borderColor={passcode.borderColor}
                  objectPosition={passcode.leftPhotoPosition}
                  className="w-full h-full"
                />
              </motion.div>
            </div>

            <div className="text-center pt-2">
              <span
                style={{ fontFamily: "'Hangyaboly', cursive" }}
                className="inline-flex items-center px-4 py-1 rounded-full text-sm font-semibold bg-white/85 text-pink-700 shadow-sm border border-pink-100 mb-1 font-hangyaboly tracking-wide"
              >
                {badge}
              </span>
              <p
                style={{ fontFamily: "'Hangyaboly', cursive" }}
                className="text-center font-hangyaboly text-pink-700 text-xl md:text-2xl tracking-wide"
              >
                {passcode.subtitle}
              </p>
            </div>
          </div>

          {/* ---------- Keypad ---------- */}
          <div className="md:col-span-6 flex flex-col items-center justify-center">
            <div className="text-center mb-6">
              <h2
                style={{ fontFamily: "'Hangyaboly', cursive" }}
                className="text-3xl md:text-4xl font-hangyaboly text-pink-800 tracking-wide flex items-center justify-center gap-2"
              >
                <span>{passcode.title}</span>
              </h2>
            </div>

            <motion.div
              animate={error ? { x: [-10, 10, -8, 8, -4, 4, 0] } : {}}
              transition={{ duration: 0.5 }}
              className="flex items-center justify-center gap-3.5 mb-6 p-3 bg-white/60 backdrop-blur-md rounded-2xl border border-pink-100 shadow-inner"
            >
              {Array.from({ length }).map((_, i) => {
                const filled = i < input.length;
                return (
                  <motion.div
                    key={i}
                    animate={filled ? { scale: [1, 1.3, 1] } : { scale: 1 }}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 ${filled
                        ? "bg-key-pink text-white shadow-md shadow-pink-300"
                        : "bg-white/80 border-2 border-pink-200 text-pink-300"
                      }`}
                  >
                    <Heart className={`w-5 h-5 ${filled ? "fill-white text-white" : "text-pink-300"}`} />
                  </motion.div>
                );
              })}
            </motion.div>

            <div className="h-7 mb-2 text-center text-xs md:text-sm">
              <AnimatePresence>
                {error && (
                  <motion.p
                    key="error"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-rose-600 font-medium font-sans"
                  >
                    {passcode.errorMessage}
                  </motion.p>
                )}
                {showHint && !error && (
                  <motion.p
                    key="hint"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    style={{ fontFamily: "'Hangyaboly', cursive" }}
                    className="text-pink-600 font-hangyaboly text-base tracking-wide"
                  >
                    {hintText}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <div className="grid grid-cols-3 gap-3 w-full max-w-[280px]">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <motion.button
                  key={n}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => press(n.toString())}
                  style={{ fontFamily: "'Hangyaboly', cursive" }}
                  className={KEY_BASE}
                >
                  {n}
                </motion.button>
              ))}

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={clear}
                title="Clear"
                className="h-14 rounded-2xl bg-rose-50/70 hover:bg-rose-100/90 border border-pink-100 text-pink-500 font-medium text-xs flex flex-col items-center justify-center transition-all"
              >
                <Heart className="w-5 h-5 fill-pink-300 text-pink-400" />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => press("0")}
                style={{ fontFamily: "'Hangyaboly', cursive" }}
                className={KEY_BASE}
              >
                0
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={backspace}
                title="Backspace"
                className="h-14 rounded-2xl bg-key-pink text-white font-semibold shadow-md shadow-pink-200 flex items-center justify-center transition-all"
              >
                <Delete className="w-5 h-5" />
              </motion.button>
            </div>

            {hintText && (
              <button
                onClick={() => setShowHint((v) => !v)}
                className="mt-4 text-xs text-pink-500 hover:text-pink-700 flex items-center gap-1 transition-colors"
              >
                <CircleHelp className="w-3.5 h-3.5" />
                <span>{showHint ? "Hide hint" : "Need a hint?"}</span>
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
