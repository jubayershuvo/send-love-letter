import * as QR from "qrcode";

/** Colours: dark rose for the dots (high contrast on white) and a brighter rose heart. */
export const QR_DARK = "#9f1239";
export const QR_HEART = "#f43f5e";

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

/**
 * Draws a "love" QR code: round pink dots, soft corner squares and a heart in the middle.
 * Round dots + a heart were checked to still scan; heavily rounded corner squares do not, so they stay nearly square.
 */
export function drawLoveQr(ctx: Ctx, text: string, x: number, y: number, size: number, bg = "#ffffff") {
  const { size: n, data } = getMatrix(text);
  const m = size / n;
  const on = (r: number, c: number) => data[r * n + c] === 1 || (data[r * n + c] as unknown) === true;
  const inEye = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

  // Clear zone in the middle for the heart (about 20% of the width).
  const cs = n * 0.2;
  const lo = (n - cs) / 2;
  const hi = lo + cs;

  ctx.fillStyle = QR_DARK;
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
    ctx.fillStyle = QR_DARK;
    roundRect(ctx, ex, ey, 7 * m, 7 * m, m * 0.8);
    ctx.fill();
    ctx.fillStyle = bg;
    roundRect(ctx, ex + m, ey + m, 5 * m, 5 * m, m * 0.48);
    ctx.fill();
    ctx.fillStyle = QR_DARK;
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
  ctx.fillStyle = QR_HEART;
  heartPath(ctx, cx, cy, s * 0.62);
  ctx.fill();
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
}

/** Draws the full shareable "love card" (title + QR + sweet text) onto the canvas. */
export async function renderLoveCard(canvas: HTMLCanvasElement, { url, recipient, siteName }: LoveCardOptions) {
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
  bg.addColorStop(0, "#fff1f2");
  bg.addColorStop(1, "#fecdd3");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Soft hearts in the background
  const hearts: [number, number, number, number][] = [
    [110, 150, 60, 0.35], [960, 120, 48, 0.3], [70, 520, 42, 0.25], [1010, 560, 64, 0.3],
    [90, 880, 56, 0.3], [990, 900, 44, 0.25], [150, 1260, 70, 0.3], [930, 1290, 52, 0.3],
    [540, 70, 36, 0.25], [520, 1400, 40, 0.25],
  ];
  hearts.forEach(([hx, hy, hs, a]) => {
    ctx.globalAlpha = a;
    ctx.fillStyle = "#fb7185";
    heartPath(ctx, hx, hy, hs);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  // White inner card
  ctx.save();
  ctx.shadowColor = "rgba(244,114,182,0.35)";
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
  ctx.fillStyle = "#fb7185";
  ctx.font = `700 58px ${script}`;
  ctx.fillText("A surprise for", CARD_W / 2, 175);
  const name = recipient.trim() || "You";
  const px = fitFont(ctx, name, 840, 128, "700", script);
  ctx.fillStyle = "#9f1239";
  ctx.font = `700 ${px}px ${script}`;
  ctx.fillText(name, CARD_W / 2, 175 + px * 0.95);

  // Heart divider
  [-70, 0, 70].forEach((dx, i) => {
    ctx.fillStyle = i === 1 ? "#f43f5e" : "#fda4af";
    heartPath(ctx, CARD_W / 2 + dx, 318, i === 1 ? 34 : 24);
    ctx.fill();
  });

  // QR panel
  const panel = 700;
  const px0 = (CARD_W - panel) / 2;
  const py0 = 380;
  ctx.save();
  ctx.shadowColor = "rgba(244,63,94,0.30)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, px0, py0, panel, panel, 56);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#fecdd3";
  ctx.lineWidth = 8;
  roundRect(ctx, px0, py0, panel, panel, 56);
  ctx.stroke();
  const qrSize = 560;
  drawLoveQr(ctx, url, px0 + (panel - qrSize) / 2, py0 + (panel - qrSize) / 2, qrSize, "#ffffff");

  // Stickers from the app's own assets (skipped if they fail to load)
  const [bear, cat] = await Promise.all([loadImg("/assets/envelope-bear.png"), loadImg("/assets/cat-holding-pink-heart.png")]);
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

  // Captions
  ctx.fillStyle = "#be123c";
  ctx.font = `700 40px ${sans}`;
  ctx.fillText("Scan to open your surprise", CARD_W / 2, 1180);
  ctx.fillStyle = "#e11d48";
  ctx.font = `600 32px ${sans}`;
  ctx.fillText("then enter the secret code 🔒", CARD_W / 2, 1236);

  // Footer
  ctx.fillStyle = "#9f1239";
  ctx.font = `700 56px ${script}`;
  ctx.fillText(`💌 ${siteName}`, CARD_W / 2, 1335);
}