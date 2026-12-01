/**
 * WorksCarousel: the works section. A 1:1 port of the conveyor in Alan's reference video
 * (previews/reference-works-video.mp4, a Dropship SaaS hero): measured frame by frame with OpenCV, numbers below are converted from the 720 px video
 * (page area about 650 px wide) to a 1440 px viewport (x2.215) and then expressed relative to the stage width.
 *
 * LAYOUT
 *  - Full-bleed stage under the section title. A vertical pillar sits at the centre: a thin signal line fading in
 *    from the top, a 76 px rounded tile on it, and a flared "trumpet" base down to the bottom edge.
 *  - The tile is Alan's real pfp, untinted black and white, cropped to the face and filling the tile edge to edge
 *    (assets/pfp/pfp-tile-256.webp and -512.webp). Neutral shadow and a faint bone halo on hover, no blue ring.
 *  - Three rows of cards run through the pillar. The middle row is flat, the top and bottom rows open outwards
 *    from the logo like a bow tie (y grows with |x| by 0.11, cards tilt +-7 deg following the row) and cards get up
 *    to 8% bigger towards the edges. Both ends fade out (mask 0 to 16% and 84 to 100%).
 *  - Cards move LEFT TO RIGHT. Left of the pillar every card is a muted skeleton (bars only). As a card crosses the
 *    pillar it is "scanned": the real card is revealed exactly at the pillar line (clip-path follows the line), so a
 *    card can be half skeleton, half real for a moment.
 *  - Real card (256 x 58 at 1440): logo tile 38 px, name, "category · date" in mono, the real X views in signal
 *    blue with a "views" label. Clicking a card opens Alan's launch post.
 *
 * MOTION (measured)
 *  - Idle drift: 74 px/s at 1440 (5.14% of stage width per second), constant, never stops.
 *  - Tile hover: brightness 1.06 and a faint bone halo grows over 0.35 s (in the video the logo lightens ~0.4 s before
 *    the click as the cursor rests on it).
 *  - Tile click: press scale 0.94 + darken for 0.1 s, release 0.35 s power3.out. At the same moment the conveyor
 *    surges: ramp 0.15 s (ease out) to 20.2x the idle speed (1,495 px/s at 1440), hold 0.77 s, then exponential
 *    decay (tau 0.22 s) back to idle. Click to back-at-idle about 1.45 s; about 1,500 px (5 cards) fly past.
 *    Clicking again during a surge restarts it from the current speed. Four clicks in the video, all identical.
 *  - No drag, no wheel, no snapping, no arrows, no counter: the tile is the only control (as in the reference).
 *  - Offscreen: paused (IntersectionObserver). Reduced motion: no drift, a tile click steps one card instantly.
 */
import { useEffect, useRef } from "react";
import { works, worksCopy, profile } from "../content";
import { lineReveal, reduced, powerOn } from "../motion";
import HalftonePortrait, { type Place } from "./HalftonePortrait";

// the tile shows the same dot portrait as the hero, framed head and shoulders, on its own small dot grid
const tilePlace: Place = (w, h) => { const size = w * 1.12; return { x: (w - size) / 2, y: h - size * 0.97, size }; };
const tileCell = (w: number) => (w < 100 ? 2.5 : 3);
const tileFade: [number, number] = [0, 0.16];

export const CONVEYOR = {
  idlePerW: 74 / 1440,      // px/s per px of stage width
  surgeRatio: 1495 / 74,   // peak / idle
  ramp: 0.15, hold: 0.77, tau: 0.22,
  card: { w: 256, h: 58, gap: 34 },  // at 1440
  rowStagger: [0.35, 0, -0.3], // x offset of top / middle / bottom row, in card pitches
  rowGap: 86, slope: 0.11, tiltDeg: 7, edgeScale: 0.08,
};

const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const fmt = (n: number) => n.toLocaleString("en-US");
const dateOf = (iso: string) => { const d = new Date(iso + "T00:00:00"); return `${MON[d.getMonth()]} ${d.getDate()}`; };

function cardHTML(i: number) {
  const w = works[i];
  const m = w.metrics;
  return `<div class="wc-real"><span class="wc-logo"><img src="${w.logo}" alt="" loading="lazy" /></span>
    <span class="wc-meta"><b>${w.name}</b><i>${w.category.toLowerCase()} · ${dateOf(w.date)}</i></span>
    <span class="wc-num"><b>${m ? fmt(m.views) : ""}</b><i>views</i></span></div>
    <div class="wc-skel" aria-hidden="true"><span class="sk-logo"></span><span class="sk-a"></span><span class="sk-b"></span><span class="sk-c"></span><span class="sk-d"></span></div>`;
}

export default function WorksCarousel() {
  const stage = useRef<HTMLDivElement>(null), logo = useRef<HTMLButtonElement>(null), h2 = useRef<HTMLHeadingElement>(null);

  useEffect(() => lineReveal(h2.current!), []);
  useEffect(() => powerOn(stage.current!), []);

  useEffect(() => {
    const st = stage.current!, btn = logo.current!, rm = reduced();
    const C = CONVEYOR;
    let W = 0, s = 1, pitch = 0, N = 0, raf = 0, last = performance.now(), offset = 0, visible = true;
    let surgeT = -1, surgeFrom = 0; // seconds since surge start, envelope value at (re)start
    type Slot = { el: HTMLAnchorElement; real: HTMLElement; skel: HTMLElement; idx: number; row: number; i: number; shift: number; pos: number };
    let slots: Slot[] = [];

    const build = () => {
      st.querySelectorAll(".wc-card").forEach((n) => n.remove()); slots = [];
      // cards are 12 % larger than the reference so the wider stage reads at a glance
      W = st.clientWidth; s = 1.12 * Math.max(0.72, Math.min(1.25, W / 1440)); if (W < 768) s = 0.8;
      pitch = (C.card.w + C.card.gap) * s; N = Math.ceil(W / pitch) + 3;
      [-1, 0, 1].forEach((row, r) => {
        for (let i = 0; i < N; i++) {
          const a = document.createElement("a"); a.className = "wc-card"; a.target = "_blank"; a.rel = "noopener noreferrer";
          a.tabIndex = -1; a.setAttribute("aria-hidden", "true");
          a.style.width = `${C.card.w * s}px`; a.style.height = `${C.card.h * s}px`; a.style.setProperty("--s", String(s));
          st.appendChild(a);
          slots.push({ el: a, real: a, skel: a, idx: -1, row, i, shift: r * 4, pos: [0.35, 0, -0.3][r] });
        }
      });
      place(0);
    };

    const env = (t: number) => t < 0 ? 0 : t < C.ramp ? surgeFrom + (1 - surgeFrom) * (1 - Math.pow(1 - t / C.ramp, 2))
      : t < C.ramp + C.hold ? 1 : Math.exp(-(t - C.ramp - C.hold) / C.tau);

    const place = (dt: number) => {
      if (!rm) {
        let e = 0; if (surgeT >= 0) { surgeT += dt; e = env(surgeT); if (surgeT > C.ramp + C.hold + 8 * C.tau) surgeT = -1; }
        const idle = C.idlePerW * W; offset += idle * (1 + (C.surgeRatio - 1) * e) * dt;
      }
      const span = N * pitch, cx = W / 2, cy = st.clientHeight / 2;
      for (const sl of slots) {
        const raw = offset + (sl.i + sl.pos) * pitch, k = Math.floor(raw / span);
        const x = raw - k * span - (span - W) / 2 - pitch / 2;           // card centre in stage px
        const idx = (((sl.i + sl.shift - k * N) % works.length) + works.length * 1000) % works.length;
        if (idx !== sl.idx) { sl.idx = idx; sl.el.innerHTML = cardHTML(idx); sl.el.href = works[idx].post;
          sl.real = sl.el.querySelector(".wc-real")!; sl.skel = sl.el.querySelector(".wc-skel")!; }
        const dx = x - cx, ax = Math.abs(dx), half = W / 2;
        const sm = Math.min(1, ax / (80 * s)); const smooth = sm * sm * (3 - 2 * sm);
        const y = cy + sl.row * C.rowGap * s + sl.row * C.slope * ax;
        const rot = sl.row * Math.sign(dx) * C.tiltDeg * smooth;
        const sc = 1 + C.edgeScale * Math.min(1, ax / half);
        const w = C.card.w * s;
        sl.el.style.transform = `translate3d(${x - w / 2}px, ${y - (C.card.h * s) / 2}px, 0) rotate(${rot}deg) scale(${sc})`;
        // scan line: how much of the card (in its own px) lies left of the pillar
        const L = Math.max(0, Math.min(w, (cx - (x - (w * sc) / 2)) / sc));
        sl.real.style.clipPath = `inset(0 0 0 ${L}px)`; sl.skel.style.clipPath = `inset(0 ${w - L}px 0 0)`;
        sl.el.style.pointerEvents = L >= w ? "none" : "auto";
      }
    };

    const loop = () => { const t = performance.now(); const dt = Math.min(0.05, (t - last) / 1000); last = t; if (visible) place(dt); raf = requestAnimationFrame(loop); };

    const surge = () => {
      if (rm) { offset += pitch; place(0); return; }
      surgeFrom = surgeT >= 0 ? env(surgeT) : 0; surgeT = 0;
    };
    const down = () => btn.classList.add("is-pressed");
    const up = () => btn.classList.remove("is-pressed");
    btn.addEventListener("click", surge); btn.addEventListener("pointerdown", down);
    ["pointerup", "pointerleave", "blur"].forEach((e) => btn.addEventListener(e, up));
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; last = performance.now(); }, { rootMargin: "200px 0px" });
    io.observe(st);
    const ro = new ResizeObserver(() => { if (Math.abs(st.clientWidth - W) > 2) build(); });
    ro.observe(st);
    build(); raf = requestAnimationFrame(loop);
    (st as any).__surge = surge; // used by the preview capture to click at exact times
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); btn.removeEventListener("click", surge); };
  }, []);

  return (
    <section className="works" id="work">
      <div className="shead grid"><span className="meta">{worksCopy.label}</span><h2 ref={h2}>{worksCopy.title}</h2><p>{worksCopy.sub}</p></div>
      <div ref={stage} className="wc-stage">
        <div className="wc-glow" aria-hidden="true" />
        {/* pillar and tile share one centred column (grid centring, no translate), so they always sit on the scan line */}
        <div className="wc-center">
          <div className="wc-pillar" aria-hidden="true">
            <span className="wc-line" />
            <svg className="wc-base" viewBox="0 0 100 200" preserveAspectRatio="none"><path d="M48.5 0 C48.5 120 46 150 0 200 L100 200 C54 150 51.5 120 51.5 0 Z" /></svg>
          </div>
          <button ref={logo} className="wc-logobtn" type="button" aria-label={worksCopy.surgeLabel}>
            <HalftonePortrait className="wc-ht" place={tilePlace} cell={tileCell} fade={tileFade} eyeBar={profile.pfp.eyeBar} decorative />
          </button>
        </div>
      </div>
      <p className="wc-hint meta">{worksCopy.hint}</p>
      <ul className="sr-only">{works.map((w) => <li key={w.slug}><a href={w.post}>{w.name}: {w.line}</a></li>)}</ul>
    </section>
  );
}
