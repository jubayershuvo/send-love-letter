"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import BouquetView from "./BouquetView";
import FloatingHearts from "./FloatingHearts";
import HubView from "./HubView";
import KeypadLock from "./KeypadLock";
import LetterView from "./LetterView";
import MusicPlayer from "./MusicPlayer";
import MusicToggle from "./MusicToggle";
import { config, LyricLine, Track } from "@/data/config";
import { SCREENS, STORAGE_KEY, Screen, scrollToTop } from "@/lib/utils";
import { useSurprise } from "@/lib/surprise-context";

type Phase = "initial" | "playlist";

/** Resolve the first screen from the URL hash or the last visited screen. */
const enabled = config.settings.enabledSurprises;
const prevStep = (current: Screen): Screen => {
  const i = enabled.indexOf(current as (typeof enabled)[number]);
  return i > 0 ? enabled[i - 1] : "hub";
};

/** A screen can be shown if it is the hub/lock or an enabled surprise. */
function isAllowed(screen: string): screen is Screen {
  if (screen === "lock" || screen === "hub") return true;
  return (enabled as string[]).includes(screen);
}

function readInitialScreen(storageKey: string, allowHash: boolean): Screen {
  const hash = window.location.hash.replace("#", "");
  // Shared surprises ignore #hub etc., so the lock screen can't be skipped via the URL.
  if (allowHash && ["hub", "bouquet", "music", "letter"].includes(hash) && isAllowed(hash)) return hash as Screen;
  const saved = sessionStorage.getItem(storageKey);
  if (saved && SCREENS.includes(saved as Screen) && isAllowed(saved)) return saved as Screen;
  return "lock";
}

export default function LoveApp({ anyCode = false }: { anyCode?: boolean } = {}) {
  const surprise = useSurprise();
  // Each shared surprise keeps its own "unlocked" state.
  const storageKey = surprise ? `${STORAGE_KEY}:${surprise.username}/${surprise.slug}` : STORAGE_KEY;
  const [mounted, setMounted] = useState(false);
  const [screen, setScreen] = useState<Screen>("lock");
  const [phase, setPhase] = useState<Phase>("initial");
  const [trackIndex, setTrackIndex] = useState(config.playlist.defaultTrackIndex || 0);

  // Custom songs of this surprise, or the default playlist.
  const baseTracks: Track[] = useMemo(
    () =>
      surprise?.tracks?.length
        ? surprise.tracks.map((t) => ({
            id: t.id,
            title: t.title,
            artist: t.artist,
            audioUrl: t.audioUrl,
            albumCover: t.cover ?? "",
            lyrics: t.lyrics,
          }))
        : config.playlist.tracks,
    [surprise],
  );
  const bgSongUrl = surprise?.bgSongUrl || config.playlist.backgroundSong;
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const bgAudioRef = useRef<HTMLAudioElement>(null);
  const trackAudioRef = useRef<HTMLAudioElement>(null);
  const firstRender = useRef(true);

  // Lyrics are loaded from /public/lyrics/<track-id>.json (see scripts/extract-lyrics.mjs)
  const [lyricsById, setLyricsById] = useState<Record<string, LyricLine[]>>({});

  useEffect(() => {
    let cancelled = false;
    baseTracks.forEach(async (t) => {
      if (t.lyrics && t.lyrics.length) return;
      // Only the bundled default songs have a lyrics file in /public/lyrics
      if (!config.playlist.tracks.some((d) => d.id === t.id)) return;
      try {
        const res = await fetch(`/lyrics/${t.id}.json`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data)) {
          setLyricsById((prev) => ({ ...prev, [t.id]: data }));
        }
      } catch {
        /* no lyrics file for this song, fall back to "Singing along..." */
      }
    });
    return () => {
      cancelled = true;
    };
  }, [baseTracks]);

  const tracks: Track[] = useMemo(
    () =>
      baseTracks.map((t) => ({
        ...t,
        lyrics: t.lyrics && t.lyrics.length ? t.lyrics : lyricsById[t.id] ?? [],
      })),
    [baseTracks, lyricsById]
  );

  const currentTrack = tracks[trackIndex] ?? tracks[0];

  /* ---------- initial screen (client only, avoids hydration mismatch) ---------- */
  useEffect(() => {
    setScreen(readInitialScreen(storageKey, !surprise));
    setMounted(true);
  }, []);

  useEffect(() => {
    scrollToTop();
  }, [screen]);

  /* ---------- auto-play when the selected track changes ---------- */
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const audio = trackAudioRef.current;
    if (phase === "playlist" && audio) {
      audio.currentTime = 0;
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => console.warn("Autoplay track change error:", err));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackIndex]);

  /* ---------- navigation ---------- */
  const goTo = useCallback((requested: Screen) => {
    const next: Screen = isAllowed(requested) ? requested : "hub";
    setScreen(next);
    sessionStorage.setItem(storageKey, next);
    window.location.hash = next;
    scrollToTop();
  }, [storageKey]);

  const playAudio = (audio: HTMLAudioElement | null) => {
    if (!audio) return;
    audio
      .play()
      .then(() => setIsPlaying(true))
      .catch((err) => console.warn("Audio play blocked:", err));
  };

  const handleUnlock = () => {
    scrollToTop();
    goTo("hub");
    if (phase === "initial") {
      const bg = bgAudioRef.current;
      if (bg) {
        bg.currentTime = 0;
        playAudio(bg);
      }
    } else {
      playAudio(trackAudioRef.current);
    }
  };

  const handleLock = () => {
    bgAudioRef.current?.pause();
    trackAudioRef.current?.pause();
    setIsPlaying(false);
    setScreen("lock");
    sessionStorage.removeItem(storageKey);
    window.location.hash = "";
    scrollToTop();
  };

  /* ---------- global music toggle (bottom pill) ---------- */
  const toggleGlobalMusic = () => {
    const audio = phase === "initial" ? bgAudioRef.current : trackAudioRef.current;
    if (!audio) return;
    if (audio.paused) playAudio(audio);
    else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  /* ---------- playlist controls ---------- */
  const selectTrack = (index: number) => {
    bgAudioRef.current?.pause();
    setPhase("playlist");
    setCurrentTime(0);
    if (index === trackIndex) {
      const audio = trackAudioRef.current;
      if (audio) {
        audio.currentTime = 0;
        playAudio(audio);
      }
    } else {
      setTrackIndex(index);
    }
  };

  const nextTrack = () => selectTrack((trackIndex + 1) % tracks.length);
  const prevTrack = () => selectTrack((trackIndex - 1 + tracks.length) % tracks.length);

  const togglePlaylistPlay = () => {
    const audio = trackAudioRef.current;
    if (phase === "initial") {
      bgAudioRef.current?.pause();
      setPhase("playlist");
      playAudio(audio);
      return;
    }
    if (!audio) return;
    if (audio.paused) playAudio(audio);
    else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const seek = (seconds: number) => {
    const audio = trackAudioRef.current;
    if (audio) {
      audio.currentTime = seconds;
      setCurrentTime(seconds);
    }
  };

  const changeVolume = (volume: number, muted: boolean) => {
    if (trackAudioRef.current) trackAudioRef.current.volume = muted ? 0 : volume;
  };

  if (!mounted) return <main className="min-h-screen w-full" />;

  return (
    <main className="relative min-h-screen w-full flex flex-col justify-start items-center overflow-x-hidden">
      {/* Background song (before a track is chosen) */}
      <audio
        ref={bgAudioRef}
        src={bgSongUrl}
        loop
        preload="auto"
        onPlay={() => phase === "initial" && setIsPlaying(true)}
        onPause={() => phase === "initial" && setIsPlaying(false)}
      />

      {/* Playlist audio */}
      <audio
        ref={trackAudioRef}
        src={currentTrack?.audioUrl || undefined}
        preload="auto"
        onTimeUpdate={() => trackAudioRef.current && setCurrentTime(trackAudioRef.current.currentTime)}
        onLoadedMetadata={() => trackAudioRef.current && setDuration(trackAudioRef.current.duration || 0)}
        onEnded={nextTrack}
        onPlay={() => phase === "playlist" && setIsPlaying(true)}
        onPause={() => phase === "playlist" && setIsPlaying(false)}
      />

      {screen !== "lock" && (
        <MusicToggle
          isPlaying={isPlaying}
          onToggle={toggleGlobalMusic}
          showCoupleSticker={screen === "letter"}
        />
      )}

      <FloatingHearts />

      <AnimatePresence mode="wait">
        {screen === "lock" && (
          <motion.div
            key="lock"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <KeypadLock onUnlock={handleUnlock} anyCode={anyCode} />
          </motion.div>
        )}

        {screen === "hub" && (
          <motion.div
            key="hub"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <HubView onSelectSurprise={(id) => goTo(id as Screen)} onLock={handleLock} />
          </motion.div>
        )}

        {screen === "bouquet" && (
          <motion.div
            key="bouquet"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <BouquetView
              onBack={() => goTo("hub")}
              onNext={enabled.includes("music") ? () => goTo("music") : undefined}
            />
          </motion.div>
        )}

        {screen === "music" && (
          <motion.div
            key="music"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <MusicPlayer
              tracks={tracks}
              currentTrackIndex={trackIndex}
              isPlaying={isPlaying && phase === "playlist"}
              currentTime={currentTime}
              duration={duration}
              onBack={() => goTo(prevStep("music"))}
              onNext={enabled.includes("letter") ? () => goTo("letter") : undefined}
              onTogglePlay={togglePlaylistPlay}
              onSeek={seek}
              onNextTrack={nextTrack}
              onPrevTrack={prevTrack}
              onVolumeChange={changeVolume}
            />
          </motion.div>
        )}

        {screen === "letter" && (
          <motion.div
            key="letter"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <LetterView onBack={() => goTo(prevStep("letter"))} onRestart={() => goTo("hub")} />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
