"use client";

import { ChangeEvent, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Pause, Play, Repeat, Shuffle, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import NavArrow from "./NavArrow";
import Spinner from "./platform/Spinner";
import { config, Track } from "@/data/config";
import { formatTime } from "@/lib/utils";

interface MusicPlayerProps {
  tracks: Track[];
  currentTrackIndex: number;
  isPlaying: boolean;
  isLoading?: boolean;
  currentTime: number;
  duration: number;
  onBack: () => void;
  onNext?: () => void;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
  onVolumeChange: (volume: number, muted: boolean) => void;
}

const ARROW_LEFT =
  "fixed bottom-[74px] left-3 sm:left-4 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 lg:left-8 z-40 p-1 cursor-pointer filter drop-shadow-md lg:drop-shadow-lg transition-transform focus:outline-none select-none";
const ARROW_RIGHT =
  "fixed bottom-[74px] right-3 sm:right-4 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 lg:right-8 z-40 p-1 cursor-pointer filter drop-shadow-md lg:drop-shadow-lg transition-transform focus:outline-none select-none";

export default function MusicPlayer({
  tracks,
  currentTrackIndex,
  isPlaying,
  isLoading = false,
  currentTime,
  duration,
  onBack,
  onNext,
  onTogglePlay,
  onSeek,
  onNextTrack,
  onPrevTrack,
  onVolumeChange,
}: MusicPlayerProps) {
  const playlist = config.playlist;

  const [liked, setLiked] = useState(true);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);

  const track: Partial<Track> = tracks[currentTrackIndex] ?? tracks[0] ?? {};
  const lyrics = track.lyrics ?? [];
  const cover =
    track.albumCover ||
    playlist.cards[currentTrackIndex % (playlist.cards.length || 1)] ||
    "/assets/music-card-1.jpg";

  // Index of the lyric line that is currently active (-1 = none yet).
  const lyricIndex = lyrics.reduce((acc, line, i) => (currentTime >= line.time ? i : acc), -1);
  const activeLine = lyricIndex !== -1 ? lyrics[lyricIndex] : null;

  const progress = duration ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  const handleSeek = (e: ChangeEvent<HTMLInputElement>) => onSeek(parseFloat(e.target.value));

  return (
    <div className="relative z-10 h-screen max-h-screen flex flex-col items-center justify-center p-2 sm:p-4 pb-14 sm:pb-16 overflow-hidden select-none">
      <NavArrow direction="left" onClick={onBack} title="Previous / Back to Surprises" className={ARROW_LEFT} />
      {onNext && <NavArrow direction="right" onClick={onNext} title="Next Surprise" className={ARROW_RIGHT} />}

      {/* ====================== DESKTOP ====================== */}
      <div className="hidden lg:flex relative w-full max-w-5xl flex-1 flex-col justify-between bg-white/70 backdrop-blur-xl rounded-[2.5rem] border-2 border-pink-200/90 shadow-2xl p-6 my-auto overflow-hidden">
        {/* Top row: staff cats + lyric bubble */}
        <div className="w-full flex items-center justify-between gap-6 md:gap-[2cm] px-2 mb-3 shrink-0 z-20">
          <div className="flex-1 flex items-center justify-start select-none pointer-events-none pr-1">
            <motion.img
              initial={{ opacity: 0, x: -15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              src="/assets/music-staff-cats.png"
              alt="Musical Staff with Walking Cats"
              className="w-full max-w-[760px] h-auto max-h-36 object-contain object-left filter drop-shadow-sm select-none"
            />
          </div>

          <div className="w-full max-w-[420px] shrink-0 flex flex-col items-center justify-center text-center p-4 bg-lyric backdrop-blur-md rounded-3xl border-2 border-pink-300/40 shadow-lg shadow-rose-950/20 h-[160px] overflow-hidden transition-colors">
            <AnimatePresence mode="wait">
              {activeLine ? (
                <motion.div
                  key={lyricIndex}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="w-full flex flex-col items-center justify-center"
                >
                  {lyrics[lyricIndex - 1] && (
                    <p className="text-[13px] text-pink-200/75 font-sans truncate max-w-[360px] mb-1 leading-tight">
                      {lyrics[lyricIndex - 1].text}
                    </p>
                  )}
                  <p className="font-handwriting font-bold text-white text-[28px] tracking-wide leading-snug px-2 max-w-[380px] filter drop-shadow line-clamp-2">
                    “{activeLine.text}”
                  </p>
                  {lyrics[lyricIndex + 1] && (
                    <p className="text-[13px] text-pink-200/75 font-sans truncate max-w-[360px] mt-1 leading-tight">
                      {lyrics[lyricIndex + 1].text}
                    </p>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center px-3 py-1.5"
                >
                  <p className="text-sm text-pink-100/90 font-sans italic font-medium">
                    {isPlaying ? "Singing along..." : "Press play to start lyrics"}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Main row: player card, header + cat, vinyl */}
        <div className="w-full h-full flex-1 flex flex-row items-center justify-center gap-7 my-auto px-2">
          {/* Dark player card */}
          <div className="shrink-0 flex flex-col items-center justify-center self-center z-20">
            <div className="w-[270px] bg-neutral-900 text-white rounded-3xl p-4 shadow-2xl shadow-rose-950/20 border border-neutral-800">
              <div
                onClick={onNextTrack}
                title="Click to view next musical card"
                className="relative aspect-square w-full rounded-2xl overflow-hidden mb-2.5 bg-neutral-800 group shadow-inner cursor-pointer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cover}
                  alt={track.title}
                  className={`w-full h-full object-cover transition-transform duration-700 ${
                    isPlaying ? "scale-105" : "scale-100"
                  }`}
                />
                <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm text-[10px] text-white/90 font-mono opacity-0 group-hover:opacity-100 transition-opacity">
                  {currentTrackIndex + 1}/{tracks.length}
                </div>
                {isPlaying && (
                  <div className="absolute top-2 right-2 bg-pink-500/90 backdrop-blur-sm text-white px-2 py-0.5 rounded-full text-[10px] font-medium flex items-center gap-1 shadow-lg pointer-events-none">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                    <span>Live</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between mb-2">
                <div className="overflow-hidden pr-2">
                  <h3 className="text-base font-bold text-white truncate tracking-wide">{track.title}</h3>
                  <p className="text-xs text-neutral-400 truncate">{track.artist}</p>
                </div>
                <button
                  onClick={() => setLiked((v) => !v)}
                  className="p-1 text-pink-400 hover:text-pink-300 transition-colors shrink-0"
                >
                  <Heart className={`w-5 h-5 ${liked ? "fill-pink-500 text-pink-500" : "text-neutral-400"}`} />
                </button>
              </div>

              <div className="mb-2">
                <input
                  type="range"
                  min="0"
                  max={duration || 100}
                  step="0.1"
                  value={currentTime}
                  onChange={handleSeek}
                  className="w-full h-1 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
                />
                <div className="flex justify-between text-[10px] text-neutral-400 mt-0.5">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      const next = !muted;
                      setMuted(next);
                      onVolumeChange(volume, next);
                    }}
                    className="text-neutral-400 hover:text-white transition-colors"
                  >
                    {muted || volume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setVolume(v);
                      setMuted(v === 0);
                      onVolumeChange(v, v === 0);
                    }}
                    className="w-12 h-1 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-pink-400"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={onPrevTrack}
                    title="Previous Song"
                    className="p-1 text-neutral-400 hover:text-white transition-colors"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onTogglePlay}
                    className="w-10 h-10 rounded-full bg-play text-white flex items-center justify-center shadow-md cursor-pointer"
                  >
                    {isLoading ? (
                      <Spinner className="w-5 h-5" />
                    ) : isPlaying ? (
                      <Pause className="w-5 h-5 fill-white" />
                    ) : (
                      <Play className="w-5 h-5 fill-white translate-x-0.5" />
                    )}
                  </motion.button>
                  <button
                    onClick={onNextTrack}
                    title="Next Song"
                    className="p-1 text-neutral-400 hover:text-white transition-colors"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                </div>

                <div className="w-6" />
              </div>
            </div>
          </div>

          {/* Header image + singing cat */}
          <div className="shrink-0 max-w-[240px] flex flex-col items-center justify-center gap-3.5 py-1 z-20 select-none self-center">
            <div className="flex items-center justify-center">
              <motion.img
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.4 }}
                src={playlist.headerImage}
                alt={playlist.title}
                className="w-full max-w-[175px] h-auto object-contain filter drop-shadow-md select-none pointer-events-none hover:scale-105 transition-transform"
              />
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: isPlaying ? [0, -5, 0] : 0,
                rotate: isPlaying ? [-2, 2, -2] : 0,
              }}
              transition={{
                opacity: { duration: 0.5 },
                scale: { duration: 0.5 },
                y: { repeat: Infinity, duration: 1.6, ease: "easeInOut" },
                rotate: { repeat: Infinity, duration: 2.2, ease: "easeInOut" },
              }}
              className="shrink-0 flex flex-col items-center justify-center z-20 relative select-none group mt-[48px]"
            >
              {isPlaying && (
                <>
                  <motion.span
                    initial={{ opacity: 0, y: 0, x: -5 }}
                    animate={{ opacity: [0, 0.9, 0], y: -30, x: -14 }}
                    transition={{ repeat: Infinity, duration: 1.8, ease: "easeOut" }}
                    className="absolute -top-3 left-4 text-pink-500 font-bold text-sm pointer-events-none"
                  >
                    ♪
                  </motion.span>
                  <motion.span
                    initial={{ opacity: 0, y: 0, x: 5 }}
                    animate={{ opacity: [0, 0.9, 0], y: -36, x: 16 }}
                    transition={{ repeat: Infinity, duration: 2.1, delay: 0.5, ease: "easeOut" }}
                    className="absolute -top-4 right-3 text-rose-400 font-bold text-sm pointer-events-none"
                  >
                    ♫
                  </motion.span>
                </>
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/singing-cat.png"
                alt="Singing Cat Sticker"
                className="w-40 lg:w-44 h-auto object-contain filter drop-shadow-xl pointer-events-none transition-transform duration-300 group-hover:scale-105"
              />
            </motion.div>
          </div>

          {/* Vinyl */}
          <div className="shrink-0 flex flex-col items-center justify-center self-center z-20 relative max-w-[420px] lg:max-w-[450px] w-full">
            <div className="shrink-0 flex flex-col items-center justify-center relative mt-2">
              <div
                className={`absolute rounded-full filter blur-2xl transition-opacity duration-1000 ${
                  isPlaying ? "bg-pink-300/40 opacity-100" : "bg-transparent opacity-0"
                }`}
                style={{ width: "clamp(280px, 32vw, 440px)", height: "clamp(280px, 32vw, 440px)" }}
              />
              <div
                className="relative flex items-center justify-center"
                style={{ width: "clamp(260px, 30vw, 400px)", height: "clamp(260px, 30vw, 400px)" }}
              >
                <div
                  className="vinyl-spin w-full h-full rounded-full relative flex items-center justify-center select-none"
                  style={{ animationPlayState: isPlaying ? "running" : "paused" }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/assets/vinyl-stars-clean.png"
                    alt="Rotating Vinyl Record"
                    className="w-full h-full object-contain filter drop-shadow-2xl pointer-events-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ====================== MOBILE / TABLET ====================== */}
      <div className="flex lg:hidden flex-col w-full max-w-[400px] mx-auto h-[92vh] max-h-[760px] justify-between items-center px-3 pt-12 pb-14 relative z-20">
        {/* Lyric bubble */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full relative bg-lyric-m text-white rounded-3xl p-3 sm:p-4 shadow-xl border-2 border-pink-300/40 h-[112px] sm:h-[120px] overflow-hidden flex items-center justify-center shrink-0"
        >
          <div className="absolute -bottom-2.5 left-12 sm:left-14 w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[10px] border-t-[#86354D] filter drop-shadow-sm" />
          <div className="w-full text-center px-2 py-0.5">
            <AnimatePresence mode="wait">
              {activeLine ? (
                <motion.div
                  key={lyricIndex}
                  initial={{ opacity: 0, y: 4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-col items-center"
                >
                  {lyrics[lyricIndex - 1] && (
                    <p className="text-[11px] text-pink-200/70 font-sans truncate max-w-full mb-0.5 leading-tight">
                      {lyrics[lyricIndex - 1].text}
                    </p>
                  )}
                  <p className="font-handwriting font-bold text-white text-base sm:text-lg leading-snug tracking-wide filter drop-shadow line-clamp-2">
                    “{activeLine.text}”
                  </p>
                  {lyrics[lyricIndex + 1] && (
                    <p className="text-[11px] text-pink-200/70 font-sans truncate max-w-full mt-0.5 leading-tight">
                      {lyrics[lyricIndex + 1].text}
                    </p>
                  )}
                </motion.div>
              ) : (
                <motion.p
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="font-handwriting font-bold text-pink-100/90 text-sm sm:text-base italic leading-snug"
                >
                  {isPlaying ? "🎶 Singing for you, my love..." : "▶ Tap play to sing along!"}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Cat + sticker */}
        <div className="w-full flex items-center justify-between px-2 my-1 shrink-0 z-30 relative pointer-events-none">
          <motion.div
            animate={{ y: isPlaying ? [0, -6, 0] : 0, rotate: isPlaying ? [-2, 2, -2] : 0 }}
            transition={{
              y: { repeat: Infinity, duration: 1.4, ease: "easeInOut" },
              rotate: { repeat: Infinity, duration: 1.8, ease: "easeInOut" },
            }}
            className="relative flex flex-col items-center ml-2 pointer-events-none"
          >
            {isPlaying && (
              <>
                <motion.span
                  initial={{ opacity: 0, y: 0, x: -4 }}
                  animate={{ opacity: [0, 1, 0], y: -24, x: -10 }}
                  transition={{ repeat: Infinity, duration: 1.5, ease: "easeOut" }}
                  className="absolute -top-3 left-2 text-rose-400 font-bold text-sm pointer-events-none select-none"
                >
                  ♪
                </motion.span>
                <motion.span
                  initial={{ opacity: 0, y: 0, x: 4 }}
                  animate={{ opacity: [0, 1, 0], y: -28, x: 12 }}
                  transition={{ repeat: Infinity, duration: 1.8, delay: 0.35, ease: "easeOut" }}
                  className="absolute -top-4 right-2 text-pink-400 font-bold text-sm pointer-events-none select-none"
                >
                  ♫
                </motion.span>
              </>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/singing-cat.png"
              alt="Singing Cat"
              className="w-20 sm:w-24 h-auto object-contain filter drop-shadow-md select-none pointer-events-none"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9, rotate: 2 }}
            animate={{ opacity: 1, scale: 1, rotate: isPlaying ? [2, -1, 2] : 2 }}
            transition={{ rotate: { repeat: Infinity, duration: 3.5, ease: "easeInOut" } }}
            whileHover={{ scale: 1.08, rotate: 0 }}
            whileTap={{ scale: 0.96 }}
            className="relative z-30 flex items-center justify-center w-36 sm:w-44 -mb-5 sm:-mb-7 mr-0 sm:mr-1 cursor-pointer select-none pointer-events-auto"
            title={playlist.title}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/songs-remind-me-sticker-diecut.png"
              alt={playlist.title}
              className="w-full h-auto object-contain filter drop-shadow-[0_10px_24px_rgba(90,13,20,0.28)] pointer-events-none"
            />
          </motion.div>
        </div>

        {/* Card + vinyl */}
        <div className="w-full relative flex items-center justify-start my-auto min-h-[310px] sm:min-h-[330px] z-10">
          <div className="absolute -right-4 sm:-right-6 top-1/2 -translate-y-1/2 z-10 pointer-events-auto">
            <div
              className="vinyl-spin w-52 h-52 sm:w-60 sm:h-60 rounded-full relative flex items-center justify-center select-none"
              style={{ animationPlayState: isPlaying ? "running" : "paused" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/vinyl-stars-clean.png"
                alt="Rotating Vinyl Record"
                className="w-full h-full object-contain filter drop-shadow-[0_12px_24px_rgba(0,0,0,0.45)] pointer-events-none"
              />
            </div>
          </div>

          <div className="w-[78%] sm:w-[76%] max-w-[320px] z-20 relative">
            <div className="w-full bg-card-soft rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 shadow-2xl shadow-rose-950/20 border-2 border-pink-200/90 ring-1 ring-white/70">
              <div
                onClick={onNextTrack}
                title="Tap to view next musical card"
                className="relative aspect-square w-full rounded-xl sm:rounded-2xl overflow-hidden shadow-md mb-2 sm:mb-2.5 bg-black/5 cursor-pointer group"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cover} alt={track.title} className="w-full h-full object-cover" />
                <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-black/50 backdrop-blur-sm text-[10px] text-white/95 font-sans font-semibold">
                  {currentTrackIndex + 1}/{tracks.length}
                </div>
              </div>

              <div className="text-center my-1 sm:my-1.5 px-1">
                <h3 className="text-sm sm:text-base font-bold text-[#5A0D14] truncate leading-tight tracking-wide font-serif">
                  {track.title}
                </h3>
                <p className="text-[11px] sm:text-xs text-[#8B1E2B] truncate leading-tight mt-0.5 font-sans font-semibold">
                  {track.artist}
                </p>
              </div>

              <div className="mb-0.5">
                <div className="relative w-full h-1.5 bg-white/95 rounded-full my-1.5 cursor-pointer shadow-inner border border-pink-200/60">
                  <div
                    className="h-full bg-progress rounded-full"
                    style={{ width: `${progress}%` }}
                  />
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-[#943F5B] ring-2 ring-white rounded-full shadow-md pointer-events-none"
                    style={{ left: `${progress}%` }}
                  />
                  <input
                    type="range"
                    min="0"
                    max={duration || 100}
                    step="0.1"
                    value={currentTime}
                    onChange={handleSeek}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
                <div className="flex justify-between text-[10px] sm:text-[11px] text-[#5A0D14] font-serif font-semibold tracking-tight px-0.5 select-none">
                  <span>{formatTime(currentTime)}</span>
                  <span>{duration > currentTime ? `-${formatTime(duration - currentTime)}` : formatTime(duration)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between px-1 sm:px-2 pt-2 text-[#5A0D14]">
                <button
                  type="button"
                  onClick={() => setShuffle((v) => !v)}
                  title="Shuffle"
                  className={`p-1 cursor-pointer transition-all ${
                    shuffle ? "opacity-100 scale-110 text-[#E84393]" : "opacity-70 hover:opacity-100"
                  }`}
                >
                  <Shuffle className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.4]" />
                </button>

                <button
                  type="button"
                  onClick={onPrevTrack}
                  title="Previous Song"
                  className="p-1 cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                >
                  <svg className="w-5 h-5 sm:w-6 sm:h-6 fill-[#5A0D14]" viewBox="0 0 24 24">
                    <path d="M11 5L1 12l10 7V5zm10 0L11 12l10 7V5z" />
                  </svg>
                </button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.12 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={onTogglePlay}
                  title={isPlaying ? "Pause" : "Play"}
                  className="p-1 cursor-pointer flex items-center justify-center focus:outline-none"
                >
                  {isLoading ? (
                    <Spinner className="w-7 h-7 sm:w-8 sm:h-8 text-[#5A0D14]" />
                  ) : isPlaying ? (
                    <svg className="w-7 h-7 sm:w-8 sm:h-8 fill-[#5A0D14]" viewBox="0 0 24 24">
                      <rect x="5" y="3" width="4.5" height="18" rx="1.5" />
                      <rect x="14.5" y="3" width="4.5" height="18" rx="1.5" />
                    </svg>
                  ) : (
                    <svg className="w-7 h-7 sm:w-8 sm:h-8 fill-[#5A0D14]" viewBox="0 0 24 24">
                      <polygon points="5 3 21 12 5 21 5 3" />
                    </svg>
                  )}
                </motion.button>

                <button
                  type="button"
                  onClick={onNextTrack}
                  title="Next Song"
                  className="p-1 cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                >
                  <svg className="w-5 h-5 sm:w-6 sm:h-6 fill-[#5A0D14]" viewBox="0 0 24 24">
                    <path d="M13 5l10 7-10 7V5zM3 5l10 7-10 7V5z" />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={() => setRepeat((v) => !v)}
                  title="Repeat"
                  className={`p-1 cursor-pointer transition-all ${
                    repeat ? "opacity-100 scale-110 text-[#E84393]" : "opacity-70 hover:opacity-100"
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.4]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
