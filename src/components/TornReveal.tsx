import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../lib/motion";

/**
 * TornReveal: the cursor tears the page like paper and shows a hidden layer underneath (from the Halden reference).
 *
 * The trail is a chain of blobs with ragged, seeded edges, so each tear keeps its shape while it grows or heals.
 * A slightly larger blob in the rim colour sits under each one, which reads as the torn white edge of the paper.
 * Holding the cursor still makes the newest tear grow; older tears heal (shrink away) after about 0.6 s.
 *
 * `draw` paints the hidden layer once per resize (an image, a night sky). Fine pointers only: touch keeps the
 * page as it is. Off with reduced motion. Paints nothing while off screen or when there is no trail.
 */

type Pt = { x: number; y: number; r: number; target: number; born: number; seed: number };

export type TornLayerPainter = (ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number) => void | Promise<void>;

const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

function tornBlob(ctx: CanvasRenderingContext2D, p: Pt, r: number, seed: number, dpr: number) {
  if (r < 0.5) return;
  const n = 34;
  for (let i = 0; i <= n; i++) {
    const a = (i % n) / n * Math.PI * 2;
    const k = 1 + 0.11 * Math.sin(a * 5 + seed * 12.9) + 0.06 * Math.sin(a * 11 + seed * 7.1) + 0.045 * Math.sin(a * 23 + seed * 3.3)
      + (hash(seed * 91 + (i % n)) - 0.5) * 0.09;
    const x = (p.x + Math.cos(a) * r * k) * dpr, y = (p.y + Math.sin(a) * r * k) * dpr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export default function TornReveal({ className, draw, rimVar = "--tear-rim", deps = [] }: {
  className?: string; draw: TornLayerPainter; rimVar?: string; deps?: unknown[];
}) {
  const cvs = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const c = cvs.current;
    if (!c || prefersReducedMotion() || matchMedia("(pointer: coarse)").matches) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const layer = document.createElement("canvas"), lctx = layer.getContext("2d")!;
    const mask = document.createElement("canvas"), mctx = mask.getContext("2d")!;
    const pts: Pt[] = [];
    let W = 0, H = 0, dpr = 1, raf = 0, visible = false, inside = false, dirty = false, ready = false;
    let last = { x: -1e4, y: -1e4, t: 0 };
    let rim = "#FBFAF6";

    const resize = async () => {
      const r = c.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      for (const cv of [c, layer, mask]) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      rim = getComputedStyle(document.documentElement).getPropertyValue(rimVar).trim() || rim;
      ready = false;
      lctx.clearRect(0, 0, layer.width, layer.height);
      await drawRef.current(lctx, W, H, dpr);
      ready = true; dirty = true;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = c.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
      if (!inside) return;
      const now = performance.now();
      if (Math.hypot(x - last.x, y - last.y) > 16) {
        pts.push({ x, y, r: 0, target: 30 + Math.random() * 22, born: now, seed: Math.random() * 100 });
        if (pts.length > 56) pts.shift();
      } else if (pts.length) {
        pts[pts.length - 1].born = now;
      }
      last = { x, y, t: now };
      dirty = true;
    };
    const onLeave = () => { inside = false; };

    // a GPU reset wipes canvases: wait it out, then paint the hidden layer again
    type Lossy = CanvasRenderingContext2D & { isContextLost?: () => boolean };
    let lost = false;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const isLost = !!((ctx as Lossy).isContextLost?.() || (lctx as Lossy).isContextLost?.() || (mctx as Lossy).isContextLost?.());
      if (isLost) { lost = true; return; }
      if (lost) { lost = false; resize(); return; }
      if (!visible || !ready || (!dirty && !pts.length)) return;
      dirty = false;
      const head = pts[pts.length - 1];
      // holding still grows the newest tear
      if (head && inside && now - last.t > 90) head.target = Math.min(150, head.target + 1.4);
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        const age = now - p.born;
        const heal = p === head && inside ? 0 : Math.max(0, (age - 600) / 1300);
        p.r += (p.target * Math.max(0, 1 - heal) - p.r) * 0.16;
        if (heal >= 1 && p.r < 0.6) pts.splice(i, 1);
      }
      ctx.clearRect(0, 0, c.width, c.height);
      if (!pts.length) return;
      // torn paper rim with a soft lift shadow
      ctx.save();
      ctx.fillStyle = rim;
      ctx.shadowColor = "rgba(13, 13, 15, 0.22)"; ctx.shadowBlur = 12 * dpr; ctx.shadowOffsetY = 3 * dpr;
      ctx.beginPath();
      for (const p of pts) tornBlob(ctx, p, p.r + 4 + p.r * 0.05, p.seed + 0.37, dpr);
      ctx.fill();
      ctx.restore();
      // the hidden layer, cut to the tear
      mctx.globalCompositeOperation = "source-over";
      mctx.clearRect(0, 0, mask.width, mask.height);
      mctx.fillStyle = "#000";
      mctx.beginPath();
      for (const p of pts) tornBlob(mctx, p, p.r, p.seed, dpr);
      mctx.fill();
      mctx.globalCompositeOperation = "source-in";
      mctx.drawImage(layer, 0, 0);
      ctx.drawImage(mask, 0, 0);
      dirty = true;
    };

    resize();
    raf = requestAnimationFrame(frame);
    const onRestored = () => { lost = false; resize(); };
    for (const cv of [c, layer, mask]) cv.addEventListener("contextrestored", onRestored);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    let rt = 0;
    const ro = new ResizeObserver(() => { clearTimeout(rt); rt = window.setTimeout(resize, 150); });
    ro.observe(c);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting && e.intersectionRatio > 0; }, { threshold: [0, 0.01] });
    io.observe(c);
    const mo = new MutationObserver(() => resize());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      cancelAnimationFrame(raf); clearTimeout(rt); ro.disconnect(); io.disconnect(); mo.disconnect();
      for (const cv of [c, layer, mask]) cv.removeEventListener("contextrestored", onRestored);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rimVar, ...deps]);

  return <canvas ref={cvs} className={className} aria-hidden="true" />;
}

/** Loads an image once and caches the promise. */
const imgCache = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(src: string) {
  let p = imgCache.get(src);
  if (!p) {
    p = new Promise((res, rej) => { const i = new Image(); i.decoding = "async"; i.onload = () => res(i); i.onerror = rej; i.src = src; });
    imgCache.set(src, p);
  }
  return p;
}
