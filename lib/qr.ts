import * as QR from "qrcode";

/** Colours: dark rose for the dots (high contrast on white) and a brighter rose heart. */
export const QR_DARK = "#9f1239";
export const QR_HEART = "#f43f5e";

/** "love" = hearts (Love Letter), "birthday" = cake (Birthday letter) */
export type QrTheme = "love" | "birthday" | "flower";
const BDAY_DARK = "#9a3412";
const FLOWER_DARK = "#7f1d3a";

type Ctx = CanvasRenderingContext2D;

interface QrMatrix {
  size: number;
  data: ArrayLike<number>;
}

function getMatrix(text: string): QrMatrix {
  const create = (QR as unknown as {
    create: (t: string, o: { errorCorrectionLevel: string }) => { modules: QrMatrix };
  }).create;
  // "H" = highest error correction, so the heart in the middle never breaks scanning.
  return create(text, { errorCorrectionLevel: "H" }).modules;
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function heartPath(ctx: Ctx, cx: number, cy: number, w: number) {
  const h = w * 0.92;
  const top = cy - h / 2;
  ctx.beginPath();
  ctx.moveTo(cx, top + h * 0.3);
  ctx.bezierCurveTo(cx, top, cx - w / 2, top, cx - w / 2, top + h * 0.3);
  ctx.bezierCurveTo(cx - w / 2, top + h * 0.6, cx - w * 0.1, top + h * 0.8, cx, top + h);
  ctx.bezierCurveTo(cx + w * 0.1, top + h * 0.8, cx + w / 2, top + h * 0.6, cx + w / 2, top + h * 0.3);
  ctx.bezierCurveTo(cx + w / 2, top, cx, top, cx, top + h * 0.3);
  ctx.closePath();
}

/** A small two-tier birthday cake with a candle. (cx, cy) = centre, w = width. */
export function drawCake(ctx: Ctx, cx: number, cy: number, w: number) {
  const h = w * 0.95;
  const top = cy - h / 2;
  ctx.save();
  // plate
  ctx.fillStyle = "#fcd34d";
  roundRect(ctx, cx - w * 0.5, top + h * 0.9, w, h * 0.1, h * 0.05);
  ctx.fill();
  // bottom tier
  ctx.fillStyle = "#fb7185";
  roundRect(ctx, cx - w * 0.42, top + h * 0.56, w * 0.84, h * 0.36, h * 0.06);
  ctx.fill();
  // top tier
  ctx.fillStyle = "#f9a8d4";
  roundRect(ctx, cx - w * 0.28, top + h * 0.34, w * 0.56, h * 0.24, h * 0.05);
  ctx.fill();
  // white frosting with drips (bottom tier, then top tier)
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, cx - w * 0.44, top + h * 0.52, w * 0.88, h * 0.08, h * 0.04);
  ctx.fill();
  roundRect(ctx, cx - w * 0.3, top + h * 0.3, w * 0.6, h * 0.07, h * 0.035);
  ctx.fill();
  [-0.3, -0.12, 0.08, 0.28].forEach((dx) => {
    ctx.beginPath();
    ctx.arc(cx + dx * w, top + h * 0.6, w * 0.035, 0, Math.PI * 2);
    ctx.fill();
  });
  [-0.16, 0.0, 0.16].forEach((dx) => {
    ctx.beginPath();
    ctx.arc(cx + dx * w, top + h * 0.37, w * 0.028, 0, Math.PI * 2);
    ctx.fill();
  });
  // sprinkles
  ["#fbbf24", "#38bdf8", "#a78bfa", "#34d399"].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(cx + (-0.27 + i * 0.18) * w, top + h * 0.78, w * 0.025, 0, Math.PI * 2);
    ctx.fill();
  });
  // candle + flame
  ctx.fillStyle = "#38bdf8";
  roundRect(ctx, cx - w * 0.03, top + h * 0.15, w * 0.06, h * 0.17, w * 0.02);
  ctx.fill();
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.ellipse(cx, top + h * 0.09, w * 0.045, h * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.ellipse(cx, top + h * 0.105, w * 0.022, h * 0.035, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A simple flower: petals around a centre. (cx, cy) = centre, r = overall radius. */
export function drawFlower(ctx: Ctx, cx: number, cy: number, r: number, petal = "#f9a8d4", centre = "#fbbf24") {
  ctx.save();
  ctx.fillStyle = petal;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = centre;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A balloon with a string, for the birthday card background. */
function drawBalloon(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.strokeStyle = "rgba(120,53,15,0.35)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 1.25);
  ctx.bezierCurveTo(x - r * 0.4, y + r * 1.9, x + r * 0.4, y + r * 2.3, x, y + r * 3);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.85, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.95);
  ctx.lineTo(x - r * 0.14, y + r * 1.3);
  ctx.lineTo(x + r * 0.14, y + r * 1.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.16, r * 0.28, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a "love" QR code: round pink dots, soft corner squares and a heart in the middle.
 * Round dots + a heart were checked to still scan; heavily rounded corner squares do not, so they stay nearly square.
 */
export function drawLoveQr(ctx: Ctx, text: string, x: number, y: number, size: number, bg = "#ffffff", theme: QrTheme = "love") {
  const dark = theme === "birthday" ? BDAY_DARK : theme === "flower" ? FLOWER_DARK : QR_DARK;
  const { size: n, data } = getMatrix(text);
  const m = size / n;
  const on = (r: number, c: number) => data[r * n + c] === 1 || (data[r * n + c] as unknown) === true;
  const inEye = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

  // Clear zone in the middle for the heart (about 20% of the width).
  const cs = n * 0.2;
  const lo = (n - cs) / 2;
  const hi = lo + cs;

  ctx.fillStyle = dark;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!on(r, c) || inEye(r, c)) continue;
      if (c >= lo - 0.5 && c < hi + 0.5 && r >= lo - 0.5 && r < hi + 0.5) continue;
      roundRect(ctx, x + c * m, y + r * m, m, m, m * 0.45);
      ctx.fill();
    }
  }

  // The three corner "eyes" (slightly rounded so they keep scanning reliably).
  for (const [er, ec] of [
    [0, 0],
    [0, n - 7],
    [n - 7, 0],
  ]) {
    const ex = x + ec * m;
    const ey = y + er * m;
    ctx.fillStyle = dark;
    roundRect(ctx, ex, ey, 7 * m, 7 * m, m * 0.8);
    ctx.fill();
    ctx.fillStyle = bg;
    roundRect(ctx, ex + m, ey + m, 5 * m, 5 * m, m * 0.48);
    ctx.fill();
    ctx.fillStyle = dark;
    roundRect(ctx, ex + 2 * m, ey + 2 * m, 3 * m, 3 * m, m * 0.44);
    ctx.fill();
  }

  // Heart badge in the centre.
  const s = cs * m;
  const cx = x + size / 2;
  const cy = y + size / 2;
  ctx.fillStyle = bg;
  roundRect(ctx, cx - s / 2, cy - s / 2, s, s, s * 0.25);
  ctx.fill();
  if (theme === "birthday") {
    drawCake(ctx, cx, cy, s * 0.82);
  } else if (theme === "flower") {
    drawFlower(ctx, cx, cy, s * 0.4);
  } else {
    ctx.fillStyle = QR_HEART;
    heartPath(ctx, cx, cy, s * 0.62);
    ctx.fill();
  }
}

const loadImg = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

function fitFont(ctx: Ctx, text: string, maxW: number, startPx: number, weight: string, family: string) {
  let px = startPx;
  while (px > 30) {
    ctx.font = `${weight} ${px}px ${family}`;
    if (ctx.measureText(text).width <= maxW) break;
    px -= 4;
  }
  return px;
}

export const CARD_W = 1080;
export const CARD_H = 1440;

export interface LoveCardOptions {
  url: string;
  recipient: string;
  siteName: string;
  /** card style: hearts (default) or birthday cake */
  theme?: QrTheme;
}

/** Draws the full shareable "love card" (title + QR + sweet text) onto the canvas. */
export async function renderLoveCard(canvas: HTMLCanvasElement, { url, recipient, siteName, theme = "love" }: LoveCardOptions) {
  const bday = theme === "birthday";
  const flower = theme === "flower";
  /** pick a value per theme: love, birthday, flower */
  const t3 = <T,>(love: T, birthday: T, flowerV: T): T => (bday ? birthday : flower ? flowerV : love);
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  try {
    await Promise.all([
      document.fonts.load('700 80px "Dancing Script"'),
      document.fonts.load('600 36px "Plus Jakarta Sans"'),
    ]);
  } catch {
    /* fonts fall back to cursive / sans-serif */
  }
  const script = '"Dancing Script", cursive';
  const sans = '"Plus Jakarta Sans", system-ui, sans-serif';

  // Background
  const bg = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  bg.addColorStop(0, t3("#fff1f2", "#fff7ed", "#fff7f9"));
  bg.addColorStop(1, t3("#fecdd3", "#fde68a", "#fbcfe8"));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Soft hearts in the background
  const hearts: [number, number, number, number][] = [
    [110, 150, 60, 0.35], [960, 120, 48, 0.3], [70, 520, 42, 0.25], [1010, 560, 64, 0.3],
    [90, 880, 56, 0.3], [990, 900, 44, 0.25], [150, 1260, 70, 0.3], [930, 1290, 52, 0.3],
    [540, 70, 36, 0.25], [520, 1400, 40, 0.25],
  ];
  if (flower) {
    // scattered flowers instead of hearts
    const petals = ["#f9a8d4", "#fda4af", "#fde68a", "#ffffff", "#c4b5fd"];
    for (let i = 0; i < 26; i++) {
      const px = (i * 211 + 97) % CARD_W;
      const py = (i * 349 + 59) % CARD_H;
      ctx.save();
      ctx.globalAlpha = 0.55;
      drawFlower(ctx, px, py, 26 + ((i * 7) % 30), petals[i % petals.length], i % 2 ? "#fbbf24" : "#fb7185");
      ctx.restore();
    }
  } else if (bday) {
    // balloons + confetti instead of hearts
    drawBalloon(ctx, 120, 150, 52, "#fb7185");
    drawBalloon(ctx, 960, 130, 46, "#38bdf8");
    drawBalloon(ctx, 85, 560, 40, "#fbbf24");
    drawBalloon(ctx, 1000, 590, 50, "#a78bfa");
    drawBalloon(ctx, 100, 930, 46, "#34d399");
    drawBalloon(ctx, 985, 940, 42, "#f97316");
    const confetti = ["#fb7185", "#38bdf8", "#fbbf24", "#a78bfa", "#34d399", "#f97316"];
    for (let i = 0; i < 46; i++) {
      // fixed pseudo-random spots so the card looks the same every time
      const px = (i * 197 + 83) % CARD_W;
      const py = (i * 313 + 41) % CARD_H;
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = confetti[i % confetti.length];
      ctx.translate(px, py);
      ctx.rotate(i * 0.7);
      if (i % 3 === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-5, -10, 10, 20);
      }
      ctx.restore();
    }
  } else {
    hearts.forEach(([hx, hy, hs, a]) => {
      ctx.globalAlpha = a;
      ctx.fillStyle = "#fb7185";
      heartPath(ctx, hx, hy, hs);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  // White inner card
  ctx.save();
  ctx.shadowColor = t3("rgba(244,114,182,0.35)", "rgba(251,146,60,0.35)", "rgba(190,24,93,0.30)");
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  roundRect(ctx, 50, 50, CARD_W - 100, CARD_H - 100, 70);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 6;
  roundRect(ctx, 50, 50, CARD_W - 100, CARD_H - 100, 70);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // Title
  ctx.fillStyle = t3("#fb7185", "#f97316", "#be185d");
  ctx.font = `700 58px ${script}`;
  ctx.fillText(t3("A surprise for", "Happy Birthday", "A gift of flowers for"), CARD_W / 2, 175);
  const name = recipient.trim() || "You";
  const px = fitFont(ctx, name, 840, 128, "700", script);
  ctx.fillStyle = t3("#9f1239", "#9a3412", "#7f1d3a");
  ctx.font = `700 ${px}px ${script}`;
  ctx.fillText(name, CARD_W / 2, 175 + px * 0.95);

  // Heart divider
  if (flower) {
    drawFlower(ctx, CARD_W / 2, 316, 36);
    [-1, 1].forEach((side) => {
      [0, 1, 2].forEach((i) => {
        drawFlower(ctx, CARD_W / 2 + side * (96 + i * 46), 318, 18 - i * 3, i === 1 ? "#fda4af" : "#f9a8d4", "#fbbf24");
      });
    });
  } else if (bday) {
    drawCake(ctx, CARD_W / 2, 312, 78);
    ["#fb7185", "#38bdf8", "#fbbf24"].forEach((c, i) => {
      [-1, 1].forEach((side) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(CARD_W / 2 + side * (86 + i * 34), 318, 10, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  } else {
    [-70, 0, 70].forEach((dx, i) => {
      ctx.fillStyle = i === 1 ? "#f43f5e" : "#fda4af";
      heartPath(ctx, CARD_W / 2 + dx, 318, i === 1 ? 34 : 24);
      ctx.fill();
    });
  }

  // QR panel
  const panel = 700;
  const px0 = (CARD_W - panel) / 2;
  const py0 = 380;
  ctx.save();
  ctx.shadowColor = t3("rgba(244,63,94,0.30)", "rgba(249,115,22,0.30)", "rgba(190,24,93,0.30)");
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, px0, py0, panel, panel, 56);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = t3("#fecdd3", "#fed7aa", "#fbcfe8");
  ctx.lineWidth = 8;
  roundRect(ctx, px0, py0, panel, panel, 56);
  ctx.stroke();
  const qrSize = 560;
  drawLoveQr(ctx, url, px0 + (panel - qrSize) / 2, py0 + (panel - qrSize) / 2, qrSize, "#ffffff", theme);

  // Stickers from the app's own assets (skipped if they fail to load)
  const [bear, cat] = bday || flower
    ? [null, null]
    : await Promise.all([loadImg("/assets/envelope-bear.png"), loadImg("/assets/cat-holding-pink-heart.png")]);
  const sticker = (img: HTMLImageElement | null, cx: number, cy: number, w: number, rot: number) => {
    if (!img) return;
    const h = (img.height / img.width) * w;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  };
  sticker(bear, 175, 1230, 200, -8);
  sticker(cat, 905, 1225, 210, 8);
  if (flower) {
    drawFlower(ctx, 140, 1290, 78, "#f9a8d4", "#fbbf24");
    drawFlower(ctx, 940, 1290, 78, "#fda4af", "#fbbf24");
    drawFlower(ctx, 215, 1340, 38, "#ffffff", "#fb7185");
    drawFlower(ctx, 865, 1340, 38, "#ffffff", "#fb7185");
  }
  if (bday) {
    ctx.save();
    ctx.translate(140, 1290);
    ctx.rotate((-8 * Math.PI) / 180);
    drawCake(ctx, 0, 0, 150);
    ctx.restore();
    ctx.save();
    ctx.translate(940, 1290);
    ctx.rotate((8 * Math.PI) / 180);
    drawCake(ctx, 0, 0, 150);
    ctx.restore();
  }

  // Captions
  ctx.fillStyle = t3("#be123c", "#c2410c", "#9d174d");
  ctx.font = `700 40px ${sans}`;
  ctx.fillText(
    t3("Scan to open your surprise", "Scan to open your birthday surprise", "Scan to open your gift"),
    CARD_W / 2,
    1180,
  );
  ctx.fillStyle = t3("#e11d48", "#ea580c", "#be185d");
  ctx.font = `600 32px ${sans}`;
  ctx.fillText("then enter the secret code 🔒", CARD_W / 2, 1236);

  // Footer
  ctx.fillStyle = t3("#9f1239", "#9a3412", "#7f1d3a");
  ctx.font = `700 56px ${script}`;
  ctx.fillText(`${t3("💌", "🎂", "🌸")} ${siteName}`, CARD_W / 2, 1335);
}