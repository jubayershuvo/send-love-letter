/**
 * ====================================================================
 * 💖 LOVE WEBSITE CONFIGURATION FILE 💖
 * ====================================================================
 * You can customize EVERYTHING on this website by simply editing this file!
 * Change the secret passcode, your names, photos, songs, and love messages.
 * Save this file and refresh your browser to see your changes instantly.
 * ====================================================================
 */

window.LOVE_CONFIG = {
  // 🔐 1. LOCK SCREEN & PASSCODE
  passcode: {
    // The secret code to unlock the website (numbers only, e.g., anniversary "1024", birthday "0512", or year "2024")
    code: "1024",
    title: "Enter our secret code",
    subtitle: "A little world created just for us",
    hint: "Hint: The special day we became 'Us' (MMDD)",
    errorMessage: "Wrong code, my love! Try again",
    
    // Couple photos displayed inside the reusable StarFrame component on the lock screen.
    // You can use ANY regular photo here — the pink scalloped star frame is applied automatically!
    leftPhoto: "./assets/girl.jpg",
    rightPhoto: "./assets/boy.jpg",
    // Optional: adjust crop alignment ("center center", "center top", "50% 30%", etc.) & frame colors
    leftPhotoPosition: "center center",
    rightPhotoPosition: "center center",
    frameColor: "#ffe2ef",
    borderColor: "#f472b6",
    duetPhoto: "./assets/couple-full.png",
  },

  // 🎁 2. SURPRISES HUB (UNLOCKED DASHBOARD)
  surprisesHub: {
    badge: "Special Delivery 💌",
    title: "You unlocked it! 🎉",
    subtitle: "Your special surprises are waiting for you, tap each one to reveal:",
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
    // Center bouquet graphic (kitten holding pink tulips)
    bouquetImage: "./assets/kitten-tulips.png",
    
    // 6 romantic love notes surrounding the flower bouquet
    notes: [
      {
        id: 1,
        text: "You make my heart bloom",
        position: "top-left",
        sticker: "./assets/note-sticker-1.png",
      },
      {
        id: 2,
        text: "Life feels sweeter with you",
        position: "mid-left",
        sticker: "./assets/note-sticker-2.png",
      },
      {
        id: 3,
        text: "You make every moment worth it",
        position: "bottom-left",
        sticker: "./assets/note-sticker-3.png",
      },
      {
        id: 4,
        text: "I choose you every day",
        position: "top-right",
        sticker: "./assets/note-sticker-4.png",
      },
      {
        id: 5,
        text: "My love for you keeps growing",
        position: "mid-right",
        sticker: "./assets/note-sticker-5.png",
      },
      {
        id: 6,
        text: "My heart will always choose you",
        position: "bottom-right",
        sticker: "./assets/note-sticker-6.png",
      },
    ],
  },

  // 🎶 4. SURPRISE 2: SPINNING VINYL & MUSIC PLAYER
  playlist: {
    badge: "Now Playing",
    title: "Songs That Remind Me of You",
    headerImage: "./assets/songs-that-remind-me-of-you.png",
    subtitle: "Songs that remind me of us",
    defaultTrackIndex: 0,
    
    // Customizable musical cards (photo gallery / album covers for each song)
    cards: [
      "./assets/music-card-1.jpg",
      "./assets/music-card-2.png",
      "./assets/music-card-5.png",
      "./assets/music-card-4.jpg",
    ],
    
    tracks: [
      {
        title: "Anyone",
        artist: "Justin Bieber",
        audioUrl: "./assets/anyone-justin-bieber.mp3",
        albumCover: "./assets/music-card-1.jpg",
      },
      {
        title: "Give Me Your Forever",
        artist: "Zack Tabudlo",
        audioUrl: "./assets/give-me-your-forever.mp3",
        albumCover: "./assets/music-card-2.png",
      },
      {
        title: "Intentions",
        artist: "Justin Bieber ft. Quavo",
        audioUrl: "./assets/intentions-justin-bieber.mp3",
        albumCover: "./assets/music-card-5.png",
      },
      {
        title: "Adore You",
        artist: "Harry Styles",
        audioUrl: "./assets/adore-you-harry-styles.mp3",
        albumCover: "./assets/music-card-4.jpg",
      },
    ],
  },

  // 💌 5. SURPRISE 3: HEARTFELT LOVE LETTER
  letter: {
    badge: "Written With Love 🖋️",
    title: "Letter to You",
    headerImage: "./assets/letter-to-you-header.png",
    bgImage: "./assets/letter-bg.png",
    date: "Forever & Always",
    recipient: "My Dearest Love,",
    
    // Cute mascot sticker on the corner of the letter
    mascotImage: "./assets/bubu-hug-BKj848Az.gif",
    
    // Paragraphs of your letter (add as many as you like!)
    paragraphs: [
      "You make my life feel more beautiful and meaningful, and I feel so lucky to have you. I love you wholeheartedly, and I can't wait to continue loving you for the rest of my life.",
      "You make me smile, you make me feel safe, and you bring so much happiness into my world. I know I tell you this every day, but you truly are the most beautiful person in my eyes.",
      "Thank you for being you and for filling my heart with so much love. No matter what happens, I will always choose you, cherish you, and stand by your side."
    ],
    
    closing: "Always & forever,",
    senderName: "Yours Truly 💖",
    
    // Postscript note
    ps: "P.S. Tap the button below anytime you need a reminder of how much I love you! ✨",
  },

  // ⚙️ 6. EXTRA GENERAL SETTINGS
  settings: {
    confettiParticles: 80,
    floatingHeartsCount: 18,
    enableBackgroundParticles: true,
  }
};
