import { loadImage, type TornLayerPainter } from "../components/TornReveal";

/**
 * Hero: Alan's real photo, mapped exactly like AsciiPortrait maps its density image (crop + contain), so a tear
 * shows the face right where the ASCII face is.
 */
const CROP = [0.04, 0.07, 0.92, 0.93] as const;
export const photoLayer: TornLayerPainter = async (ctx, w, h, dpr) => {
  const img = await loadImage("/media/pfp/pfp-1600-reveal.jpg");
  const [cx, cy, cw, ch] = CROP;
  const box = w / h, cropA = cw / ch;
  let x0 = cx, y0 = cy, uw = cw, vh = ch;
  if (box > cropA) { uw = ch * box; x0 = cx + (cw - uw) / 2; } else { vh = cw / box; y0 = cy + (ch - vh) / 2; }
  ctx.fillStyle = "#F6F6F5";
  ctx.fillRect(0, 0, w * dpr, h * dpr);
  ctx.drawImage(img, (-x0 / uw) * w * dpr, (-y0 / vh) * h * dpr, (w / uw) * dpr, (h / vh) * dpr);
};

/** Footer: a night under the paper. Ink sky, paper stars, a few orange ones, a low warm glow. */
export const nightLayer: TornLayerPainter = (ctx, w, h, dpr) => {
  const cs = getComputedStyle(document.documentElement);
  const ink = cs.getPropertyValue("--ink").trim() || "#0D0D0F";
  const paper = cs.getPropertyValue("--paper").trim() || "#EFEDE8";
  const accent = cs.getPropertyValue("--accent").trim() || "#FF4F1A";
  const W = w * dpr, H = h * dpr;
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W * 0.5, H * 1.05, 0, W * 0.5, H * 1.05, W * 0.55);
  g.addColorStop(0, "rgba(255, 79, 26, 0.22)");
  g.addColorStop(1, "rgba(255, 79, 26, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  let s = 11;
  const rand = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const n = Math.round((w * h) / 1800);
  for (let i = 0; i < n; i++) {
    const x = rand() * W, y = rand() * H, r = (0.35 + Math.pow(rand(), 3) * 1.5) * dpr;
    ctx.globalAlpha = 0.25 + rand() * 0.7;
    ctx.fillStyle = rand() < 0.07 ? accent : paper;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
};
