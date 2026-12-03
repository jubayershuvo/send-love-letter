/**
 * ====================================================================
 * 💖 LOVE WEBSITE CONFIGURATION 💖
 * ====================================================================
 * Everything you can customise lives in this one file: the secret
 * passcode, names/texts, photos, songs and the letter.
 *
 * - Images and audio live in  /public/assets/  and are referenced as
 *   "/assets/<file>".
 * - Save the file and the dev server reloads automatically.
 * ====================================================================
 */

export interface LyricLine {
  /** Second at which this line becomes active. */
  time: number;
  text: string;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  audioUrl: string;
  albumCover: string;
  /**
   * Optional time-synced lyrics shown above the player.
   * Leave empty to show "Singing along..." instead.
   * Add only lyrics you have the rights to use, e.g.
   * [{ time: 4, text: "First line" }, { time: 9, text: "Second line" }]
   */
  lyrics?: LyricLine[];
}

export interface Gift {
  id: "bouquet" | "music" | "letter";
  number: string;
  title: string;
  description: string;
  tag: string;
  color: string;
}

export interface BouquetNote {
  id: number;
  text: string;
  /** Optional heading shown in the popup (hidden when it starts with "note"). */
  title?: string;
  /** Sticker displayed at the top of the popup. */
  sticker?: string;
}

export interface LoveConfig {
  passcode: {
    code: string;
    title: string;
    subtitle: string;
    hint: string;
    errorMessage: string;
    badge: string;
    leftPhoto: string;
    rightPhoto: string;
    leftPhotoPosition: string;
    rightPhotoPosition: string;
    frameColor: string;
    borderColor: string;
  };
  surprisesHub: {
    bannerImage: string;
    title: string;
    subtitle: string;
    giftImage: string;
    lockButtonLabel: string;
    gifts: Gift[];
  };
  bouquet: {
    badge: string;
    title: string;
    subtitle: string;
    bouquetImage: string;
    flowerImage: string;
    completedMessage: string;
    notes: BouquetNote[];
  };
  playlist: {
    badge: string;
    title: string;
    headerImage: string;
    subtitle: string;
    defaultTrackIndex: number;
    cards: string[];
    backgroundSong: string;
    tracks: Track[];
  };
  letter: {
    badge: string;
    title: string;
    headerImage: string;
    date: string;
    recipient: string;
    paragraphs: string[];
    closing: string;
    senderName: string;
    openButtonLabel: string;
  };
  settings: {
    /** Which surprises are available, in order. Remove ids to hide them. */
    enabledSurprises: Gift["id"][];
    floatingHeartsCount: number;
    enableBackgroundParticles: boolean;
  };
}

export const config: LoveConfig = {
  // 🔐 1. LOCK SCREEN & PASSCODE
  passcode: {
    // Digits only. The keypad automatically adapts to the length of the code.
    code: "1024",
    title: "Enter our secret code",
    subtitle: "A little world created just for us",
    hint: "Hint: The special day we became 'Us' (MMDD)",
    errorMessage: "Wrong code, my love! Try again",
    badge: "Us Forever",
    // Any regular photo works — the pink scalloped star frame is applied automatically.
    leftPhoto: "/assets/girl.jpg",
    rightPhoto: "/assets/boy.jpg",
    // CSS object-position values to adjust the crop ("center top", "50% 30%", …)
    leftPhotoPosition: "center center",
    rightPhotoPosition: "center center",
    frameColor: "#ffe2ef",
    borderColor: "#f472b6",
  },

  // 🎁 2. SURPRISES HUB (UNLOCKED DASHBOARD)
  surprisesHub: {
    bannerImage: "/assets/unlocked-banner.png",
    title: "You Unlocked Surprises",
    subtitle: "Tap the gift to begin",
    giftImage: "/assets/gift-box-clean.png",
    lockButtonLabel: "Lock screen",
    gifts: [
      {
        id: "bouquet",
        number: "01",
        title: "Your Favorite Tulips",
        description: "A bouquet that will never fade 🌷",
        tag: "Surprise 1",
        color: "from-pink-100 to-rose-200",
      },
      {
        id: "music",
        number: "02",
        title: "Songs That Remind Me of You",
        description: "Songs that remind me of us 🎶",
        tag: "Surprise 2",
        color: "from-rose-100 to-pink-200",
      },
      {
        id: "letter",
        number: "03",
        title: "Letter to You",
        description: "Everything I want you to know 💌",
        tag: "Surprise 3",
        color: "from-pink-50 to-rose-100",
      },
    ],
  },

  // 🌷 3. SURPRISE 1: FLOWER BOUQUET
  bouquet: {
    badge: "Forever In Bloom",
    title: "Your Favorite Tulips",
    subtitle: "Click each flower to reveal the secret note",
    bouquetImage: "/assets/kitten-tulips.png",
    flowerImage: "/assets/flower-only.png",
    completedMessage: "All 6 secret notes discovered! 💖",
    // Six notes, placed around the bouquet (3 on the left, 3 on the right).
    notes: [
      {
        id: 1,
        text: "You make my heart bloom",
        sticker: "/assets/note-sticker-1.png",
      },
      {
        id: 2,
        text: "Life feels sweeter with you",
        sticker: "/assets/note-sticker-2.png",
      },
      {
        id: 3,
        text: "You make every moment worth it",
        sticker: "/assets/note-sticker-3.png",
      },
      {
        id: 4,
        text: "I choose you every day",
        sticker: "/assets/note-sticker-4.png",
      },
      {
        id: 5,
        text: "My love for you keeps growing",
        sticker: "/assets/note-sticker-5.png",
      },
      {
        id: 6,
        text: "My heart will always choose you",
        sticker: "/assets/note-sticker-6.png",
      },
    ],
  },

  // 🎶 4. SURPRISE 2: SPINNING VINYL & MUSIC PLAYER
  playlist: {
    badge: "Now Playing",
    title: "Songs That Remind Me of You",
    headerImage: "/assets/songs-that-remind-me-of-you.png",
    subtitle: "Songs that remind me of us",
    defaultTrackIndex: 0,
    // Song that plays in the background before a track is chosen.
    backgroundSong: "/assets/bg-song.mp3",
    // Fallback album covers (used when a track has no albumCover).
    cards: [
      "/assets/music-card-1.jpg",
      "/assets/music-card-2.png",
      "/assets/music-card-5.png",
      "/assets/music-card-4.jpg",
    ],
    tracks: [
      {
        id: "anyone",
        title: "Anyone",
        artist: "Justin Bieber",
        audioUrl: "/assets/anyone-justin-bieber.mp3",
        albumCover: "/assets/music-card-1.jpg",
        lyrics: [],
      },
      {
        id: "give-me-your-forever",
        title: "Give Me Your Forever",
        artist: "Zack Tabudlo",
        audioUrl: "/assets/give-me-your-forever.mp3",
        albumCover: "/assets/music-card-2.png",
        lyrics: [],
      },
      {
        id: "intentions",
        title: "Intentions",
        artist: "Justin Bieber ft. Quavo",
        audioUrl: "/assets/intentions-justin-bieber.mp3",
        albumCover: "/assets/music-card-5.png",
        lyrics: [],
      },
      {
        id: "adore-you",
        title: "Adore You",
        artist: "Harry Styles",
        audioUrl: "/assets/adore-you-harry-styles.mp3",
        albumCover: "/assets/music-card-4.jpg",
        lyrics: [],
      },
    ],
  },

  // 💌 5. SURPRISE 3: HEARTFELT LOVE LETTER
  letter: {
    badge: "Written With Love 🖋️",
    title: "Letter to You",
    headerImage: "/assets/letter-to-you-header.png",
    date: "Forever & Always",
    recipient: "My Dearest Love,",
    // Add as many paragraphs as you like.
    paragraphs: [
      "You make my life feel more beautiful and meaningful, and I feel so lucky to have you. I love you wholeheartedly, and I can't wait to continue loving you for the rest of my life.",
      "You make me smile, you make me feel safe, and you bring so much happiness into my world. I know I tell you this every day, but you truly are the most beautiful person in my eyes.",
      "Thank you for being you and for filling my heart with so much love. No matter what happens, I will always choose you, cherish you, and stand by your side.",
    ],
    closing: "Always & forever,",
    senderName: "Yours Truly 💖",
    openButtonLabel: "Click to open letter 💌",
  },

  // ⚙️ 6. GENERAL SETTINGS
  settings: {
    // The steps, in order. The hub shows ONE gift box that starts step 1,
    // then the arrows lead through the steps one by one.
    enabledSurprises: ["bouquet", "music", "letter"],
    floatingHeartsCount: 18,
    enableBackgroundParticles: true,
  },
};
