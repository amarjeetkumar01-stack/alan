/**
 * LiquidGlass: Apple style liquid glass with real refraction.
 *
 * How it works
 *  1. A displacement map is generated for the element's exact size: a rounded rect with a convex "squircle" bezel.
 *     Inside the bezel, pixels are pushed toward the centre (strongest at the rim), like light bending through
 *     thick curved glass. The flat middle is untouched, so text behind stays readable.
 *  2. An inline SVG filter applies it to the backdrop with feDisplacementMap, three times with slightly different
 *     scales for R, G and B (chromatic aberration), then a small blur and a saturation lift.
 *  3. A specular layer on top: a rim light (1px gradient border), an inner top highlight, and a soft glint whose
 *     angle follows the cursor anywhere on the page, so every glass element catches the same light.
 *
 * Support: SVG filters inside backdrop-filter work in Chromium (Chrome, Edge, Arc, Brave, Opera).
 * Safari and Firefox get the fallback: backdrop-filter blur + saturate + the same specular layer. Same shape, no bend.
 * Reduced motion: no glint movement, no hover scale.
 */
import { Fragment, useEffect, useId, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";

/** Base rule so the component is positioned without overriding your className (also add it to globals.css). */
function ensureBaseStyle() {
  if (typeof document === "undefined" || document.getElementById("alan-ui-base")) return;
  const s = document.createElement("style"); s.id = "alan-ui-base";
  s.textContent = ":where([data-ascii-mode],[data-liquid-glass]){position:relative}:where([data-liquid-glass]){isolation:isolate}";
  document.head.appendChild(s);
}

export type LiquidGlassProps = {
  as?: ElementType;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Corner radius in px. Use a big number (e.g. 999) for pills. */
  radius?: number;
  /** Bezel width in px: how far in from the edge the glass curves. */
  bezel?: number;
  /** Refraction strength in px (feDisplacementMap scale). 30 to 70 looks right. */
  refraction?: number;
  /** 0..1 colour split at the rim. */
  chroma?: number;
  /** Blur in px applied after refraction (keep low, 0 to 4, the bend does the work). */
  blur?: number;
  /** Fill tint over the glass. */
  tint?: string;
  /** Hover lift and press squish. */
  interactive?: boolean;
  [key: string]: unknown;
};

function supportsSvgBackdrop() {
  if (typeof navigator === "undefined" || typeof CSS === "undefined") return false;
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands;
  const chromium = !!brands?.some((b) => /Chromium|Google Chrome|Microsoft Edge/.test(b.brand));
  return chromium && CSS.supports("backdrop-filter", "url(#a)");
}

/** Maps depend only on size and shape, so elements of the same size (marquee copies, chips) share one. */
const mapCache = new Map<string, string>();
const idle = (cb: () => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
  if (w.requestIdleCallback) { const id = w.requestIdleCallback(cb, { timeout: 600 }); return () => w.cancelIdleCallback?.(id); }
  const id = window.setTimeout(cb, 16); return () => window.clearTimeout(id);
};

/** Builds the displacement map. R = x offset, G = y offset, 128 = no offset. */
function displacementMap(w: number, h: number, radius: number, bezel: number) {
  const key = `${w}x${h}:${radius}:${bezel}`;
  const hit = mapCache.get(key); if (hit) return hit;
  const url = buildMap(w, h, radius, bezel); mapCache.set(key, url); return url;
}

function buildMap(w: number, h: number, radius: number, bezel: number) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d")!; const img = x.createImageData(w, h); const d = img.data;
  const r = Math.min(radius, w / 2, h / 2), b = Math.max(1, Math.min(bezel, r || bezel, w / 2, h / 2));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    // signed distance to the rounded rect (negative inside) and its gradient
    const px = i + 0.5 - w / 2, py = j + 0.5 - h / 2;
    const qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), ol = Math.hypot(ox, oy);
    const sd = ol + Math.min(Math.max(qx, qy), 0) - r;
    let nx = 0, ny = 0;
    if (ol > 0) { nx = (ox / ol) * Math.sign(px); ny = (oy / ol) * Math.sign(py); }
    else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
    const inset = -sd; // distance from the edge, inward
    let mag = 0;
    if (inset >= 0 && inset < b) {
      const t = inset / b; // 0 at rim, 1 where the flat face starts
      // slope of a convex squircle profile (1 - (1 - t)^4)^(1/4), normalised, clamped at the rim
      const s = Math.pow(1 - t, 3) / Math.pow(Math.max(1e-3, 1 - Math.pow(1 - t, 4)), 0.75);
      mag = Math.min(1, s * 0.35);
    }
    const k = (j * w + i) * 4;
    d[k] = 128 - nx * mag * 127; d[k + 1] = 128 - ny * mag * 127; d[k + 2] = 128; d[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return c.toDataURL();
}

export default function LiquidGlass({
  as: Tag = "div", children, className, style,
  radius = 28, bezel = 22, refraction = 48, chroma = 0.2, blur = 1.5,
  tint = "var(--glass-tint, rgb(255 255 255 / .18))", interactive = true, ...rest
}: LiquidGlassProps) {
  const raw = useId(); const id = "lg" + raw.replace(/[^a-zA-Z0-9]/g, "");
  const ref = useRef<HTMLElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [map, setMap] = useState<string>("");
  const [svgOk, setSvgOk] = useState(false);
  const scaleRef = useRef<SVGFEDisplacementMapElement[]>([]);

  useEffect(() => { ensureBaseStyle(); setSvgOk(supportsSvgBackdrop()); }, []);

  useEffect(() => {
    const el = ref.current; if (!el) return;
    let t = 0;
    const ro = new ResizeObserver(([e]) => {
      clearTimeout(t);
      t = window.setTimeout(() => { const w = Math.round(e.contentRect.width + 0), h = Math.round(e.contentRect.height + 0);
        const cs = getComputedStyle(el); const W = w + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), H = h + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
        setSize({ w: Math.round(W), h: Math.round(H) }); }, 60);
    });
    ro.observe(el); return () => { ro.disconnect(); clearTimeout(t); };
  }, []);

  useEffect(() => {
    if (!svgOk || !size || size.w <= 0 || size.h <= 0) return;
    return idle(() => setMap(displacementMap(size.w, size.h, radius, bezel)));
  }, [svgOk, size?.w, size?.h, radius, bezel]);

  // global light: the glint angle follows the cursor anywhere on the page
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, mx = 0, my = 0;
    const on = (e: PointerEvent) => { mx = e.clientX; my = e.clientY; if (!raf) raf = requestAnimationFrame(apply); };
    const apply = () => { raf = 0; const r = el.getBoundingClientRect();
      const lx = ((mx - r.left) / r.width) * 100, ly = ((my - r.top) / r.height) * 100;
      const ang = Math.atan2(my - (r.top + r.height / 2), mx - (r.left + r.width / 2)) * 57.2958 + 90;
      el.style.setProperty("--lx", `${Math.max(-20, Math.min(120, lx))}%`); el.style.setProperty("--ly", `${Math.max(-20, Math.min(120, ly))}%`);
      el.style.setProperty("--la", `${ang}deg`); };
    window.addEventListener("pointermove", on, { passive: true });
    return () => { window.removeEventListener("pointermove", on); cancelAnimationFrame(raf); };
  }, []);

  // hover: refraction +25 % (eased), press handled in CSS
  useEffect(() => {
    const el = ref.current; if (!el || !interactive || !svgOk) return;
    let target = refraction, cur = refraction, raf = 0;
    const tick = () => { cur += (target - cur) * 0.15; scaleRef.current.forEach((n, i) => n?.setAttribute("scale", String(cur * (1 + i * 0.04 * chroma * 2))));
      if (Math.abs(target - cur) > 0.2) raf = requestAnimationFrame(tick); else raf = 0; };
    const enter = () => { target = refraction * 1.25; if (!raf) raf = requestAnimationFrame(tick); };
    const leave = () => { target = refraction; if (!raf) raf = requestAnimationFrame(tick); };
    el.addEventListener("pointerenter", enter); el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointerenter", enter); el.removeEventListener("pointerleave", leave); cancelAnimationFrame(raf); };
  }, [interactive, svgOk, refraction, chroma]);

  const useSvg = svgOk && !!map && !!size;
  const backdrop = useSvg ? `url(#${id}) saturate(var(--glass-saturate, 165%))` : `blur(var(--glass-blur, 14px)) saturate(var(--glass-saturate, 165%))`;
  const ch = [1, 1 + 0.08 * chroma, 1 + 0.16 * chroma];

  return (
    <Tag ref={ref} data-liquid-glass={useSvg ? "refract" : "fallback"} className={className}
      style={{
        borderRadius: radius, background: tint,
        backdropFilter: backdrop, WebkitBackdropFilter: backdrop,
        boxShadow: "var(--glass-shadow)",
        transition: "transform var(--dur-2, 320ms) var(--ease-spring, cubic-bezier(.34,1.56,.64,1))",
        ...style,
      }}
      {...(interactive ? { "data-glass-interactive": "" } : {})}
      {...rest}>
      {useSvg && (
        <svg aria-hidden width="0" height="0" style={{ position: "absolute", width: 0, height: 0 }} colorInterpolationFilters="sRGB">
          <filter id={id} x="0" y="0" width={size!.w} height={size!.h} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse">
            <feImage href={map} x="0" y="0" width={size!.w} height={size!.h} result="map" preserveAspectRatio="none" />
            {/* primitives must be direct children of <filter>: a <g> wrapper would hide them and the filter would only show the map */}
            {(["R", "G", "B"] as const).map((c, i) => (
              <Fragment key={c}>
                <feDisplacementMap ref={(n) => { if (n) scaleRef.current[i] = n; }} in="SourceGraphic" in2="map" scale={refraction * ch[i]} xChannelSelector="R" yChannelSelector="G" result={`d${c}`} />
                <feColorMatrix in={`d${c}`} type="matrix" result={`c${c}`}
                  values={c === "R" ? "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" : c === "G" ? "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" : "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"} />
              </Fragment>
            ))}
            <feBlend in="cR" in2="cG" mode="screen" result="rg" />
            <feBlend in="rg" in2="cB" mode="screen" result="rgb" />
            <feGaussianBlur in="rgb" stdDeviation={blur} />
          </filter>
        </svg>
      )}
      {/* specular: rim light + top highlight + cursor glint */}
      <span aria-hidden style={{
        position: "absolute", inset: 0, borderRadius: "inherit", pointerEvents: "none", zIndex: -1,
        padding: 1, background: "conic-gradient(from var(--la, 0deg), rgb(255 255 255 / .9), rgb(255 255 255 / .15) 25%, rgb(255 255 255 / .05) 50%, rgb(255 255 255 / .35) 75%, rgb(255 255 255 / .9))",
        WebkitMask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
        mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
      }} />
      <span aria-hidden style={{
        position: "absolute", inset: 0, borderRadius: "inherit", pointerEvents: "none", zIndex: -1, mixBlendMode: "soft-light",
        background: "radial-gradient(120% 80% at var(--lx, 30%) var(--ly, 0%), rgb(255 255 255 / .55), transparent 55%), linear-gradient(180deg, rgb(255 255 255 / .28), transparent 42%)",
      }} />
      {children}
    </Tag>
  );
}

/** Add once in global CSS for the press / hover feel:
 * [data-glass-interactive]:hover { transform: translateY(-1px) scale(1.02); }
 * [data-glass-interactive]:active { transform: scale(.97); transition-duration: 120ms; }
 * @media (prefers-reduced-motion: reduce) { [data-glass-interactive] { transform: none !important; } }
 */
