import { useEffect, useMemo, useRef } from "react";
import LiquidGlass from "./LiquidGlass";
import { toolMeta, tools } from "../content";
import { gsap } from "../lib/motion";

const RAMP = ` .,:;_~^!"\\+*jJ}unIkwOZm%&BWM$@`;

/** Deterministic glyph noise so the glass chips have texture to bend (same ramp as the ASCII canvases). */
function noise(rows: number, cols: number, seed: number) {
  let s = seed;
  const rand = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const out: string[] = [];
  for (let r = 0; r < rows; r++) {
    let line = "";
    for (let c = 0; c < cols; c++) {
      const wave = 0.5 + 0.5 * Math.sin(c * 0.07 + r * 0.45) * Math.cos(c * 0.023 - r * 0.2);
      const v = Math.min(1, Math.max(0, wave * 0.75 + rand() * 0.35 - 0.1));
      line += RAMP[Math.floor(v * (RAMP.length - 1) * 0.6)];
    }
    out.push(line);
  }
  return out.join("\n");
}

/** One marquee row: linear loop, eases to a stop on hover, drag to scrub. */
function useMarquee(track: React.RefObject<HTMLDivElement>, duration: number, reverse: boolean) {
  useEffect(() => {
    const el = track.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.fromTo(el, { xPercent: reverse ? -50 : 0 }, { xPercent: reverse ? 0 : -50, duration, ease: "none", repeat: -1 });
    const row = el.parentElement!;
    const slow = () => gsap.to(tween, { timeScale: 0, duration: 0.5, ease: "power2.out", overwrite: true });
    const go = () => gsap.to(tween, { timeScale: 1, duration: 0.6, ease: "power2.in", overwrite: true });
    let down = false, dragged = false, startX = 0, startP = 0;
    const onDown = (e: PointerEvent) => { down = true; dragged = false; startX = e.clientX; startP = tween.progress(); };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!dragged && Math.abs(dx) > 6) { dragged = true; el.setPointerCapture(e.pointerId); el.classList.add("is-dragging"); }
      if (!dragged) return;
      const span = el.scrollWidth / 2;
      const p = startP + (reverse ? dx : -dx) / span;
      tween.progress(((p % 1) + 1) % 1);
    };
    const onUp = () => { down = false; el.classList.remove("is-dragging"); };
    const onClick = (e: MouseEvent) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } };
    row.addEventListener("pointerenter", slow); row.addEventListener("pointerleave", go);
    el.addEventListener("pointerdown", onDown); el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp); el.addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClick, true);
    return () => {
      tween.kill();
      row.removeEventListener("pointerenter", slow); row.removeEventListener("pointerleave", go);
      el.removeEventListener("pointerdown", onDown); el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp); el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("click", onClick, true);
    };
  }, [track, duration, reverse]);
}

/** The glyph strip behind the chips, drawn on a canvas (decoration, not text) and redrawn on resize or theme change. */
function StackNoise({ text }: { text: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const lines = text.split("\n");
    const draw = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr));
      const x = c.getContext("2d");
      if (!x) return;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, r.width, r.height);
      x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--ascii-mute").trim() || "#B4B0A7";
      x.font = '600 12px "Geist Mono", ui-monospace, monospace';
      x.textBaseline = "top";
      const lh = 15.6, rows = Math.ceil(r.height / lh);
      for (let i = 0; i < rows; i++) x.fillText(lines[i % lines.length], 0, i * lh);
    };
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    fonts?.ready.then(draw);
    draw();
    const ro = new ResizeObserver(draw); ro.observe(c);
    const mo = new MutationObserver(draw); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => { ro.disconnect(); mo.disconnect(); };
  }, [text]);
  return <canvas ref={ref} className="stack-noise" aria-hidden="true" />;
}

function Row({ items, duration, reverse }: { items: string[]; duration: number; reverse: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  useMarquee(track, duration, reverse);
  return (
    <div className="stack-row">
      <div ref={track} className="stack-track">
        {[0, 1].map((k) => (
          <div key={k} className="stack-set" aria-hidden={k === 1 || undefined}>
            {items.map((name) => (
              <LiquidGlass key={name} as="a" href={toolMeta[name]?.url} target="_blank" rel="noopener noreferrer" className="tool-chip"
                radius={999} bezel={12} refraction={28} tabIndex={k === 1 ? -1 : undefined} draggable={false}>
                {toolMeta[name] && <img src={toolMeta[name].logo} alt="" width={20} height={20} loading="lazy" draggable={false} />}
                <span>{name}</span>
              </LiquidGlass>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DailyStack() {
  const half = Math.ceil(tools.length / 2);
  const strip = useMemo(() => noise(18, 320, 7), []);
  return (
    <section id="tools" className="section stack" aria-labelledby="stack-title">
      <div className="container">
        <p className="label" data-reveal="fade" data-thread-anchor>Daily stack</p>
        <h2 id="stack-title" className="section-title" data-reveal="heading">What I <span className="hl">use</span></h2>
        <p className="section-intro" data-reveal="fade">The models and tools I reach for every day to research, write and build.</p>
      </div>
      <div className="stack-band">
        <StackNoise text={strip} />
        <Row items={tools.slice(0, half)} duration={50} reverse={false} />
        <Row items={tools.slice(half)} duration={60} reverse />
      </div>
    </section>
  );
}
