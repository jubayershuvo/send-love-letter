# Cute Surprise (Next.js App Router + TypeScript + Tailwind)

```bash
npm install
npm run dev      # http://localhost:3000   (passcode: 1024)
npm run build && npm start
```

## Customise everything in one place
Edit `data/config.ts`: passcode, texts, photos, songs, bouquet notes and letter.
Put your own images / mp3 files in `public/assets/` and reference them as `/assets/<file>`.

## Lyrics
The karaoke-style lyric bubble reads `lyrics` from each track in `data/config.ts`
(`[{ time: 4, text: "..." }]`). They are intentionally empty here; add lyrics you have rights to use.
