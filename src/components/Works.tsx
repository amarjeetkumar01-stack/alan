/**
 * Works: index list, then the work stream, then a detail card that expands out of whatever was clicked.
 *
 * Stream (from the "Dropship" reference): rough drafts flow in along three lanes on the left into a glass node
 * with Alan's portrait. The right side starts empty; clicking the node bursts all launches out of it along three
 * lanes (farthest first, expo.out), then they flow. Clicking the node again pulls them back in and replays it.
 * The lanes fan out from the node and tilt back in 3D. Scrolling speeds the flow up (Lenis velocity), hovering
 * or focusing a lane eases it to a stop, and clicking a launch opens it. Phones: the node sits on top and three
 * flat lanes run under it. Reduced motion: no lanes, a plain grid of the same cards.
 *
 * Detail: the panel grows from the clicked card's rectangle to full size (0.8 s expo.inOut, the FLIP
 * technique), its content rises in, Esc or Close shrinks it back. Arrow keys and the side buttons move
 * between launches. Page scroll is locked with lenis.stop() while it is open.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import LiquidGlass from "./LiquidGlass";
import { showMetrics, works, type Work } from "../content";
import { EASE, gsap, prefersReducedMotion } from "../lib/motion";
import { useMedia } from "../lib/useMedia";

const pad = (n: number) => String(n).padStart(2, "0");
const monthYear = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { month: "short", year: "numeric" });
const domain = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : String(n));

type Opener = (index: number, from: HTMLElement | null) => void;

/* ------------------------------------------------------------------ index */

function WorksIndex({ onOpen }: { onOpen: Opener }) {
  const preview = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  // thumbnail that trails the cursor (lerp 0.14)
  useEffect(() => {
    const el = preview.current;
    if (!el || matchMedia("(pointer: coarse)").matches) return;
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
    const move = (e: PointerEvent) => { tx = e.clientX; ty = e.clientY; };
    const tick = () => { x += (tx - x) * 0.14; y += (ty - y) * 0.14; el.style.transform = `translate3d(${x + 24}px, ${y - 120}px, 0)`; raf = requestAnimationFrame(tick); };
    window.addEventListener("pointermove", move, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div className="container works-index">
      <p className="label" data-thread-anchor>Work · {pad(works.length)} launches</p>
      <h2 id="work-title" className="section-title" data-reveal="heading">Selected <span className="hl">work</span></h2>
      <p className="section-intro" data-reveal="fade">Launches I wrote and posted for AI teams. Open any name, or catch one in the stream below.</p>
      <ol className="works-rows" onPointerLeave={() => setHover(null)}>
        {works.map((w, i) => (
          <li key={w.slug}>
            <button type="button" className={`works-row${hover !== null && hover !== i ? " is-dim" : ""}${hover === i ? " is-hover" : ""}`}
              onClick={(e) => onOpen(i, e.currentTarget)} onPointerEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}>
              <span className="label works-row-num">{pad(i + 1)}</span>
              <span className="works-row-name">{w.name}</span>
              <span className="label hide-sm">{w.category}</span>
              <span className="label">{monthYear(w.date)}</span>
            </button>
          </li>
        ))}
      </ol>
      <div ref={preview} className={`works-preview${hover === null ? "" : " is-on"}`} aria-hidden="true">
        {works.map((w, i) => <img key={w.slug} src={w.thumbSmall} alt="" width={320} height={200} loading="lazy" style={{ opacity: hover === i ? 1 : 0 }} />)}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ stream */

function LaunchCard({ w, index, hidden, onOpen }: { w: Work; index: number; hidden: boolean; onOpen: Opener }) {
  return (
    <button type="button" className="w-card" data-work={index} onClick={(e) => onOpen(index, e.currentTarget)}
      aria-hidden={hidden || undefined} tabIndex={hidden ? -1 : undefined}>
      <span className="w-card-logo"><img src={w.logo} alt="" width={30} height={30} loading="lazy" draggable={false} /></span>
      <span className="w-card-main">
        <strong>{w.name}</strong>
        <span className="label">{w.category}</span>
      </span>
      <span className="w-card-side">
        <span className="w-card-date">{monthYear(w.date)}</span>
        <span className="w-card-pill">Open <span aria-hidden="true">↗</span></span>
      </span>
    </button>
  );
}

function DraftCard() {
  return (
    <span className="w-skel" aria-hidden="true">
      <i className="sk-logo" />
      <span className="sk-lines"><i /><i /></span>
      <span className="sk-side"><i /><i /></span>
    </span>
  );
}

const OUT_SPEEDS = [52, 60, 56];
const IN_SPEEDS = [40, 46, 43];

function WorkStream({ onOpen, paused }: { onOpen: Opener; paused: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const node = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const releasedRef = useRef(false);
  const releaseFn = useRef<(() => void) | null>(null);
  const [released, setReleased] = useState(false);
  const mobile = useMedia("(max-width: 767px)");
  const coarse = useMedia("(pointer: coarse)");
  const [reduced] = useState(prefersReducedMotion);
  // 12 launches over three outgoing lanes, offset so neighbours differ
  const lanes = useMemo(() => [0, 1, 2].map((l) => works.map((w, i) => ({ w, i })).filter(({ i }) => i % 3 === l)), []);

  useEffect(() => {
    const root = stage.current;
    if (!root || reduced) return;
    type Lane = { tween: gsap.core.Tween; hold: boolean; scale: number; out: boolean };
    const list: Lane[] = [];
    const outCards = root.querySelectorAll<HTMLElement>(".stream-out .w-card");
    // launches wait inside the node until it is clicked
    gsap.set(outCards, releasedRef.current ? { autoAlpha: 1, x: 0, scale: 1 } : { autoAlpha: 0 });
    root.querySelectorAll<HTMLElement>("[data-lane]").forEach((lane) => {
      const track = lane.querySelector<HTMLElement>("[data-track]")!;
      const dur = Number(lane.dataset.speed) || 50;
      const out = !!lane.closest(".stream-out");
      // every lane flows left to right: drafts toward the node, launches away from it
      const tween = gsap.fromTo(track, { xPercent: -50 }, { xPercent: 0, duration: dur, ease: "none", repeat: -1 });
      tween.progress(Math.random());
      const item: Lane = { tween, hold: false, scale: out && !releasedRef.current ? 0 : 1, out };
      const hold = () => { item.hold = true; };
      const release = () => { item.hold = false; };
      lane.addEventListener("pointerenter", hold); lane.addEventListener("pointerleave", release);
      lane.addEventListener("focusin", hold); lane.addEventListener("focusout", release);
      list.push(item);
    });

    // scroll speeds the stream up, then it settles back
    let boost = 1, target = 1;
    const lenis = window.__lenis;
    const onScroll = (e: { velocity: number }) => { target = 1 + Math.min(4, Math.abs(e.velocity) / 10); };
    lenis?.on("scroll", onScroll);
    let visible = false;
    const tick = () => {
      if (!visible) return;
      target += (1 - target) * 0.06;
      boost += (target - boost) * 0.12;
      for (const l of list) {
        const goal = pausedRef.current || l.hold || (l.out && !releasedRef.current) ? 0 : boost;
        l.scale += (goal - l.scale) * 0.1;
        l.tween.timeScale(Math.abs(l.scale) < 0.004 ? 0 : l.scale);
      }
    };
    gsap.ticker.add(tick);

    // where each launch card sits along its lane right now (lane space: x 0 is the node)
    const slots = () => [...root.querySelectorAll<HTMLElement>(".stream-out [data-lane]")].flatMap((lane, li) => {
      const track = lane.querySelector<HTMLElement>("[data-track]")!;
      const tx = (Number(gsap.getProperty(track, "xPercent")) / 100) * track.offsetWidth;
      const w = lane.offsetWidth;
      return [...lane.querySelectorAll<HTMLElement>(".w-card")].map((card) => {
        const local = tx + card.offsetLeft;
        return { card, li, local, onLane: local + card.offsetWidth > 0 && local < w, reach: Math.min(1, Math.max(0, local / w)) };
      });
    });
    let busy = false;
    const burst = () => {
      const tl = gsap.timeline();
      for (const s of slots()) {
        if (!s.onLane) { gsap.set(s.card, { autoAlpha: 1, x: 0, scale: 1 }); continue; }
        // farthest slots leave first, so the launches pour out like a stream
        tl.fromTo(s.card, { x: -s.local + 24, scale: 0.5, autoAlpha: 0 },
          { x: 0, scale: 1, autoAlpha: 1, duration: 1.25, ease: "expo.out" }, 0.08 + s.li * 0.05 + (1 - s.reach) * 0.3);
      }
      return tl;
    };
    const collapse = () => {
      const tl = gsap.timeline();
      for (const s of slots()) {
        if (!s.onLane) { gsap.set(s.card, { autoAlpha: 0 }); continue; }
        tl.to(s.card, { x: -s.local + 24, scale: 0.5, autoAlpha: 0, duration: 0.5, ease: "power2.in" }, s.reach * 0.12);
      }
      return tl;
    };
    releaseFn.current = () => {
      if (busy) return;
      busy = true;
      target = 5; // the drafts rush in
      gsap.timeline()
        .to(node.current, { scale: 0.9, duration: 0.12, ease: "power2.out" })
        .to(node.current, { scale: 1.08, duration: 0.22, ease: "power2.out" })
        .to(node.current, { scale: 1, duration: 0.7, ease: "elastic.out(1, 0.45)" });
      gsap.to(root.querySelector(".node-hint"), { autoAlpha: 0, x: 16, duration: 0.4, ease: "power2.out" });
      const go = () => {
        releasedRef.current = false;
        burst().add(() => { releasedRef.current = true; }, 0.55).add(() => { busy = false; setReleased(true); });
      };
      if (releasedRef.current) { releasedRef.current = false; collapse().add(go); } else go();
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && e.intersectionRatio > 0;
      list.forEach((l) => (visible ? l.tween.resume() : l.tween.pause()));
    }, { threshold: [0, 0.01] });
    io.observe(root);
    return () => {
      gsap.ticker.remove(tick); io.disconnect(); lenis?.off("scroll", onScroll);
      list.forEach((l) => l.tween.kill());
    };
  }, [reduced, mobile]);

  if (reduced) {
    return (
      <div className="container stream-grid">
        {works.map((w, i) => <LaunchCard key={w.slug} w={w} index={i} hidden={false} onOpen={onOpen} />)}
      </div>
    );
  }

  return (
    <div ref={stage} className="stream" data-thread-node>
      {!mobile && (
        <div className="stream-half stream-in" aria-hidden="true">
          {[0, 1, 2].map((l) => (
            <div key={l} className={`lane lane-${l}`} data-lane data-speed={IN_SPEEDS[l]}>
              <div className="lane-track" data-track>
                {Array.from({ length: 12 }, (_, k) => <DraftCard key={k} />)}
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="stream-half stream-out">
        {lanes.map((items, l) => (
          <div key={l} className={`lane lane-${l}`} data-lane data-speed={OUT_SPEEDS[l]}>
            <div className="lane-track" data-track>
              {[0, 1].map((k) => items.map(({ w, i }) => <LaunchCard key={`${k}-${w.slug}`} w={w} index={i} hidden={k === 1 || !released} onOpen={onOpen} />))}
            </div>
          </div>
        ))}
      </div>
      <div ref={node} className="stream-node">
        <span className="node-ring" aria-hidden="true" />
        <LiquidGlass as="button" type="button" className="node-glass" radius={32} bezel={20} refraction={44} tint="var(--glass-tint-strong)"
          onClick={() => releaseFn.current?.()} aria-label={released ? "Replay: pull the launches back in and release them again" : `Release my ${works.length} launches`}>
          <img src="/media/pfp/pfp-x-400.jpg" alt="" width={84} height={84} />
        </LiquidGlass>
      </div>
      <p className="label node-hint" aria-hidden="true"><span>←</span> {coarse ? "Tap" : "Click"} me · {works.length} launches inside</p>
      <svg className="stream-beam" viewBox="0 0 200 300" preserveAspectRatio="none" aria-hidden="true">
        <path d="M97 0 H103 V170 C103 240 150 280 200 300 H0 C50 280 97 240 97 170 Z" />
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ detail */

function WorkDetail({ index, from, onIndex, onClosed }: { index: number; from: HTMLElement | null; onIndex: (i: number) => void; onClosed: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const first = useRef(true);
  const [reduced] = useState(prefersReducedMotion);
  const w = works[index];
  const n = works.length;

  // FLIP from the source rectangle to the panel
  const flipFrom = useCallback((src: DOMRect | null) => {
    const p = panel.current!;
    const dst = p.getBoundingClientRect();
    if (!src || src.width === 0) return { x: 0, y: 24, scaleX: 0.96, scaleY: 0.96, autoAlpha: 0 };
    return { x: src.left - dst.left, y: src.top - dst.top, scaleX: src.width / dst.width, scaleY: src.height / dst.height, autoAlpha: 1 };
  }, []);

  useLayoutEffect(() => {
    const lenis = window.__lenis;
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    const p = panel.current!;
    const items = p.querySelectorAll("[data-rise]");
    if (from) from.style.visibility = "hidden";
    if (reduced) {
      gsap.set(backdrop.current, { opacity: 1 });
    } else {
      const start = flipFrom(from?.getBoundingClientRect() ?? null);
      gsap.timeline()
        .fromTo(backdrop.current, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" }, 0)
        .fromTo(p, { ...start, transformOrigin: "0 0" }, { x: 0, y: 0, scaleX: 1, scaleY: 1, autoAlpha: 1, duration: 0.8, ease: "expo.inOut" }, 0)
        .fromTo(items, { y: 28, autoAlpha: 0, filter: "blur(10px)" }, { y: 0, autoAlpha: 1, filter: "blur(0px)", duration: 0.7, ease: EASE.reveal, stagger: 0.05, clearProps: "filter" }, 0.5);
    }
    wrap.current?.querySelector<HTMLElement>(".wd-close")?.focus({ preventScroll: true });
    return () => {
      document.documentElement.style.overflow = "";
      lenis?.start();
      if (from) { from.style.visibility = ""; from.focus({ preventScroll: true }); }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // content rises again when moving to another launch
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduced || !panel.current) return;
    // blur-in, like the tab swaps in the Halden reference
    gsap.fromTo(panel.current.querySelectorAll("[data-rise]"), { y: 16, autoAlpha: 0, filter: "blur(12px)" },
      { y: 0, autoAlpha: 1, filter: "blur(0px)", duration: 0.6, ease: EASE.reveal, stagger: 0.04, overwrite: true, clearProps: "filter" });
  }, [index, reduced]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    if (reduced) { onClosed(); return; }
    const p = panel.current!;
    // fly back into the card only if it is still the card for this launch
    const back = from && Number(from.dataset.work ?? -1) === index ? from.getBoundingClientRect() : null;
    const end = flipFrom(back);
    gsap.timeline({ onComplete: onClosed })
      .to(p.querySelectorAll("[data-rise]"), { autoAlpha: 0, duration: 0.2, ease: "power1.out" }, 0)
      .to(p, { ...end, autoAlpha: back ? 1 : 0, duration: back ? 0.7 : 0.4, ease: back ? "expo.inOut" : "power2.in" }, 0.08)
      .to(backdrop.current, { opacity: 0, duration: 0.5, ease: "power2.out" }, 0.15);
  }, [from, index, flipFrom, onClosed, reduced]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowRight") onIndex((index + 1) % n);
      else if (e.key === "ArrowLeft") onIndex((index - 1 + n) % n);
      else if (e.key === "Tab" && wrap.current) {
        const f = [...wrap.current.querySelectorAll<HTMLElement>("a[href], button")];
        const a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close, index, n, onIndex]);

  const dark = w.brand.dark;
  return (
    <div ref={wrap} className="wd" role="dialog" aria-modal="true" aria-labelledby="wd-title">
      <div ref={backdrop} className="wd-backdrop" onClick={close} />
      <article ref={panel} className="wd-panel work-card" data-lenis-prevent style={{ background: w.brand.bg, color: dark ? "#F4F2EE" : "#0D0D0F" }}>
        <div className="wd-copy">
          <div>
            <div data-rise className="wd-meta">
              <img src={w.logo} alt="" width={36} height={36} />
              <span className="label">{pad(index + 1)} / {pad(n)} · {w.category}</span>
            </div>
            <h3 id="wd-title" data-rise className="wd-name">{w.name}</h3>
            <p data-rise className="wd-one">{w.oneLiner}</p>
            <p data-rise className="wd-angle">“{w.angle}”</p>
            <ul data-rise className="wd-points">
              {w.points.map((p) => <li key={p}><span style={{ color: w.brand.accent }} aria-hidden="true">●</span>{p}</li>)}
            </ul>
          </div>
          <div data-rise className="wd-actions">
            <a href={w.post} target="_blank" rel="noopener noreferrer" className="btn-glass">View post on X <span aria-hidden="true">↗</span></a>
            <a href={w.site} target="_blank" rel="noopener noreferrer" className="btn-ghost">Visit {w.name} <span aria-hidden="true">↗</span></a>
            {showMetrics && w.metrics && <span className="label wd-metrics">{fmt(w.metrics.views)} views · {w.metrics.likes} likes</span>}
          </div>
        </div>
        <div data-rise className="wd-shot">
          <div className="wd-chrome"><i /><i /><i /><span className="label">{domain(w.site)}</span></div>
          <img src={w.thumb} alt={`${w.name} website`} width={1600} height={1000} />
        </div>
        <div className="wd-controls">
          <LiquidGlass as="button" type="button" className="wd-btn" radius={999} bezel={10} refraction={24} onClick={() => onIndex((index - 1 + n) % n)} aria-label="Previous launch">
            <span aria-hidden="true">←</span>
          </LiquidGlass>
          <LiquidGlass as="button" type="button" className="wd-btn" radius={999} bezel={10} refraction={24} onClick={() => onIndex((index + 1) % n)} aria-label="Next launch">
            <span aria-hidden="true">→</span>
          </LiquidGlass>
          <LiquidGlass as="button" type="button" className="wd-btn wd-close" radius={999} bezel={10} refraction={24} onClick={close}>
            Close <span aria-hidden="true">✕</span>
          </LiquidGlass>
        </div>
      </article>
    </div>
  );
}

/* ------------------------------------------------------------------ section */

export default function Works() {
  const [open, setOpen] = useState<{ index: number; from: HTMLElement | null } | null>(null);
  const onOpen = useCallback<Opener>((index, from) => setOpen({ index, from }), []);
  const onIndex = useCallback((index: number) => setOpen((o) => (o ? { ...o, index } : o)), []);
  const onClosed = useCallback(() => setOpen(null), []);

  return (
    <section id="work" className="works" aria-labelledby="work-title">
      <WorksIndex onOpen={onOpen} />
      <WorkStream onOpen={onOpen} paused={!!open} />
      {open && <WorkDetail index={open.index} from={open.from} onIndex={onIndex} onClosed={onClosed} />}
    </section>
  );
}
