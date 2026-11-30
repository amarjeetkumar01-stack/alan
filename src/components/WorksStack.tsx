/**
 * WorksStack: the works section. An index list on top, then a pinned 3D card deck.
 *
 *  Index: 12 rows (number, name, category, date). Hover shows a floating thumbnail that trails the cursor
 *  (lerp 0.14, clip-path reveal 450 ms). Click a row -> smooth scroll (Lenis if present) straight to that card.
 *
 *  Deck (desktop, >= 768 px, motion allowed):
 *   - The deck pins for (n - 1) * 100vh. Each step, the next card slides up from yPercent 105 to 0 while the card
 *     under it drops back: scale 1 -> 0.9, y 0 -> -4 %, rotateX 0 -> 8 deg (perspective 1400 px), a black dim layer 0 -> 0.45 opacity (cheaper than a CSS filter).
 *     Cards two or more steps back hide (autoAlpha 0) so only two layers ever paint.
 *   - scrub 0.6, snap to each card (duration 0.45 to 0.8 s, power2.inOut).
 *   - Inside each card: the screenshot parallaxes 8 % against the card and the title lines rise 40 px with 60 ms stagger
 *     when the card lands.
 *   - Side rail: numbered ticks, the active one fills with the accent. Click a tick to jump.
 *  Mobile: no pin. Cards use CSS sticky stacking (top: 72px + i * 10px) and scale down slightly as the next one arrives.
 *  Reduced motion: a plain vertical list of cards, no pin, no parallax.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Work } from "../content";
import LiquidGlass from "./LiquidGlass";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);
const useIso = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type Props = { works: Work[]; showMetrics?: boolean; title?: string; intro?: string };

const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : String(n));
const monthYear = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { month: "short", year: "numeric" });

function scrollToY(y: number) {
  const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number, o?: object) => void } }).__lenis;
  if (lenis) lenis.scrollTo(y, { duration: 1.2, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: y, behavior: "smooth" });
}

export default function WorksStack({ works, showMetrics = false, title = "Selected work", intro = "Launches I wrote and posted for AI teams. Click any name to jump to it." }: Props) {
  const root = useRef<HTMLElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  const cards = useRef<HTMLElement[]>([]);
  const preview = useRef<HTMLDivElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  // pick the mode before the first layout effect, so the deck pin is never built on phones or with reduced motion
  const [mode, setMode] = useState<"deck" | "sticky" | "plain">(() => {
    if (typeof window === "undefined") return "deck";
    return matchMedia("(prefers-reduced-motion: reduce)").matches ? "plain" : matchMedia("(min-width: 768px)").matches ? "deck" : "sticky";
  });

  useEffect(() => {
    const rm = matchMedia("(prefers-reduced-motion: reduce)"), mq = matchMedia("(min-width: 768px)");
    const pick = () => setMode(rm.matches ? "plain" : mq.matches ? "deck" : "sticky");
    pick(); rm.addEventListener("change", pick); mq.addEventListener("change", pick);
    return () => { rm.removeEventListener("change", pick); mq.removeEventListener("change", pick); };
  }, []);

  // deck timeline
  useIso(() => {
    if (mode !== "deck" || !deck.current) return;
    const n = works.length;
    const ctx = gsap.context(() => {
      const els = cards.current.slice(0, n);
      gsap.set(els, { yPercent: (i) => (i === 0 ? 0 : 105), transformPerspective: 1400, transformOrigin: "50% 0%" });
      const tl = gsap.timeline({ defaults: { ease: "none" } });
      for (let i = 1; i < n; i++) {
        const at = i - 1;
        tl.to(els[i], { yPercent: 0, duration: 1 }, at)
          .to(els[i - 1], { scale: 0.9, yPercent: -4, rotateX: 8, duration: 1 }, at)
          .to(els[i - 1].querySelector("[data-dim]"), { opacity: 0.45, duration: 1 }, at)
          .to(els[i].querySelector("[data-shot]"), { yPercent: -8, duration: 1 }, at);
        if (i >= 2) tl.to(els[i - 2], { autoAlpha: 0, duration: 0.01 }, at + 0.99);
      }
      stRef.current = ScrollTrigger.create({
        trigger: deck.current, start: "top top", end: () => `+=${(n - 1) * window.innerHeight}`,
        pin: true, scrub: 0.6, animation: tl, anticipatePin: 1, invalidateOnRefresh: true,
        snap: { snapTo: 1 / (n - 1), duration: { min: 0.45, max: 0.8 }, ease: "power2.inOut", delay: 0.05, inertia: false },
        onUpdate: (st) => setActive(Math.round(st.progress * (n - 1))),
      });
    }, root);
    return () => { ctx.revert(); stRef.current = null; };
  }, [mode, works.length]);

  // title lines rise when a card lands
  useEffect(() => {
    const el = cards.current[active]; if (!el || mode === "plain") return;
    gsap.fromTo(el.querySelectorAll("[data-rise]"), { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: "expo.out", stagger: 0.06, overwrite: true });
  }, [active, mode]);

  // hover preview that trails the cursor
  useEffect(() => {
    const el = preview.current; if (!el) return;
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
    const move = (e: PointerEvent) => { tx = e.clientX; ty = e.clientY; };
    const tick = () => { x += (tx - x) * 0.14; y += (ty - y) * 0.14; el.style.transform = `translate3d(${x + 24}px, ${y - 120}px, 0)`; raf = requestAnimationFrame(tick); };
    window.addEventListener("pointermove", move, { passive: true }); raf = requestAnimationFrame(tick);
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);

  const jump = (i: number) => {
    if (mode === "deck" && stRef.current) {
      const st = stRef.current; scrollToY(st.start + (st.end - st.start) * (i / (works.length - 1)) + 1);
    } else {
      const el = cards.current[i]; if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY - 72 - i * 10);
    }
  };

  return (
    <section ref={root} id="work" aria-labelledby="work-title" style={{ position: "relative" }}>
      {/* index */}
      <div className="shell" style={{ padding: "var(--section-y) var(--gutter) 4rem", maxWidth: "var(--maxw)", margin: "0 auto" }}>
        <p className="label">Work · {String(works.length).padStart(2, "0")} launches</p>
        <h2 id="work-title" data-reveal="heading" style={{ fontSize: "var(--fs-h1)", letterSpacing: "var(--tracking-title)", lineHeight: "var(--lh-tight)", margin: "1rem 0 1.25rem", fontWeight: 600 }}>
          {title.split(" ")[0]} <span className="hl">{title.split(" ").slice(1).join(" ")}</span>
        </h2>
        <p data-reveal="fade" style={{ color: "var(--mute)", maxWidth: 520, fontSize: "var(--fs-body)", lineHeight: "var(--lh-body)" }}>{intro}</p>
        <ol style={{ listStyle: "none", padding: 0, margin: "3rem 0 0", borderTop: "1px solid var(--line)" }} onPointerLeave={() => setHover(null)}>
          {works.map((w, i) => (
            <li key={w.slug} style={{ borderBottom: "1px solid var(--line)" }}>
              <button type="button" onClick={() => jump(i)} onPointerEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
                data-works-row
                style={{ all: "unset", cursor: "pointer", display: "grid", gridTemplateColumns: "3.5rem 1fr auto auto", gap: "1.25rem", alignItems: "baseline", width: "100%", padding: "1.15rem 0",
                  transition: "color var(--dur-1)", color: hover !== null && hover !== i ? "var(--mute)" : "var(--ink)" }}>
                <span className="label" style={{ color: hover === i ? "var(--accent-ink)" : undefined }}>{String(i + 1).padStart(2, "0")}</span>
                <span style={{ fontSize: "var(--fs-h2)", fontWeight: 560, letterSpacing: "var(--tracking-title)", lineHeight: 1.05, transform: hover === i ? "translateX(1rem)" : "none", transition: "transform var(--dur-2) var(--ease-out)" }}>{w.name}</span>
                <span className="label hide-sm">{w.category}</span>
                <span className="label">{monthYear(w.date)}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div ref={preview} aria-hidden style={{ position: "fixed", left: 0, top: 0, width: 320, aspectRatio: "16 / 10", pointerEvents: "none", zIndex: 40, borderRadius: 14, overflow: "hidden",
        boxShadow: "0 30px 60px -20px rgb(13 13 15 / .45)", clipPath: hover === null ? "inset(50% 50% 50% 50% round 14px)" : "inset(0 0 0 0 round 14px)",
        transition: "clip-path 450ms var(--ease-out)", willChange: "transform, clip-path" }}>
        {works.map((w, i) => (
          <img key={w.slug} src={w.thumbSmall} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: hover === i ? 1 : 0, transition: "opacity 200ms" }} />
        ))}
      </div>

      {/* deck */}
      {/* key: a mode change mounts fresh nodes, so ScrollTrigger's pin revert cannot restore the old mode's inline styles */}
      <div key={mode} ref={deck} data-mode={mode} style={{ position: "relative", height: mode === "deck" ? "100vh" : "auto", overflow: mode === "deck" ? "hidden" : "visible", padding: mode === "deck" ? 0 : "0 var(--gutter) var(--section-y)" }}>
        {works.map((w, i) => (
          <article key={w.slug} ref={(n) => { if (n) cards.current[i] = n; }} aria-label={`${w.name}: ${w.oneLiner}`}
            style={{
              position: mode === "deck" ? "absolute" : mode === "sticky" ? "sticky" : "relative",
              inset: mode === "deck" ? "4vh var(--gutter)" : undefined, top: mode === "sticky" ? `calc(72px + ${i * 10}px)` : undefined,
              height: mode === "deck" ? "92vh" : "auto", marginBottom: mode === "deck" ? 0 : "1.25rem",
              background: w.brand.bg, color: w.brand.dark ? "#F4F2EE" : "#0D0D0F", borderRadius: "var(--r-lg)", overflow: "hidden",
              display: "grid", gridTemplateColumns: "minmax(0, 5fr) minmax(0, 7fr)", gap: "clamp(1rem, 3vw, 3rem)", padding: "clamp(1.25rem, 3.5vw, 3.5rem)",
              boxShadow: "0 -1px 0 rgb(255 255 255 / .4) inset, 0 40px 80px -40px rgb(13 13 15 / .5)", willChange: mode === "deck" ? "transform" : undefined, zIndex: i,
            }} className="work-card">
            <div data-dim aria-hidden style={{ position: "absolute", inset: 0, background: "#000", opacity: 0, pointerEvents: "none", zIndex: 5, borderRadius: "inherit" }} />
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minWidth: 0 }}>
              <div>
                <div data-rise style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <img src={w.logo} alt="" width={36} height={36} style={{ borderRadius: 10, background: "#fff", padding: 4, objectFit: "contain" }} />
                  <span className="label" style={{ color: "inherit", opacity: 0.7 }}>{String(i + 1).padStart(2, "0")} / {String(works.length).padStart(2, "0")} · {w.category}</span>
                </div>
                <h3 data-rise style={{ fontSize: "clamp(2.5rem, 5.4vw, 5.5rem)", lineHeight: 0.95, letterSpacing: "var(--tracking-display)", fontWeight: 620, margin: "1.5rem 0 1rem" }}>{w.name}</h3>
                <p data-rise style={{ fontSize: "var(--fs-body)", lineHeight: "var(--lh-body)", opacity: 0.8, maxWidth: 440 }}>{w.oneLiner}</p>
                <p data-rise style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: "clamp(1.25rem, 1.8vw, 1.75rem)", lineHeight: 1.25, margin: "1.5rem 0", maxWidth: 460 }}>“{w.angle}”</p>
                <ul data-rise style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
                  {w.points.map((p) => (<li key={p} style={{ display: "flex", gap: 10, fontSize: "var(--fs-small)", opacity: 0.85 }}><span style={{ color: w.brand.accent }}>●</span>{p}</li>))}
                </ul>
              </div>
              <div data-rise style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginTop: "1.5rem" }}>
                <a href={w.post} target="_blank" rel="noopener noreferrer" className="btn-glass" data-cursor="View">View post on X ↗</a>
                <a href={w.site} target="_blank" rel="noopener noreferrer" className="btn-ghost">Visit {w.name} ↗</a>
                {showMetrics && w.metrics && (
                  <span className="label" style={{ color: "inherit", opacity: 0.6 }}>{fmt(w.metrics.views)} views · {w.metrics.likes} likes</span>
                )}
              </div>
            </div>
            <div style={{ position: "relative", minWidth: 0, borderRadius: "var(--r-md)", overflow: "hidden", background: "rgb(0 0 0 / .06)", alignSelf: "stretch" }}>
              {/* browser chrome */}
              <div style={{ position: "absolute", inset: "0 0 auto 0", height: 34, display: "flex", alignItems: "center", gap: 6, padding: "0 12px", background: "rgb(255 255 255 / .55)", backdropFilter: "blur(10px)", zIndex: 2 }}>
                {[0, 1, 2].map((k) => <span key={k} style={{ width: 9, height: 9, borderRadius: 9, background: "rgb(13 13 15 / .18)" }} />)}
                <span className="label" style={{ marginLeft: 10, color: "#0D0D0F", opacity: 0.6, textTransform: "none", letterSpacing: 0 }}>{w.site.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</span>
              </div>
              <img data-shot src={w.thumb} alt={`${w.name} website`} loading={i < 2 ? "eager" : "lazy"} decoding="async"
                style={{ position: "absolute", left: 0, top: 34, width: "100%", height: "112%", objectFit: "cover", objectPosition: "top" }} />
            </div>
          </article>
        ))}
        {mode === "deck" && (
          <LiquidGlass as="nav" aria-label="Works" radius={999} bezel={10} refraction={24} interactive={false}
            style={{ position: "absolute", right: "calc(var(--gutter) * .35)", top: "50%", transform: "translateY(-50%)", display: "grid", justifyItems: "end", gap: 0, padding: "6px 8px", zIndex: 50 }}>
            {works.map((w, i) => (
              <button key={w.slug} type="button" onClick={() => jump(i)} aria-label={`Go to ${w.name}`} aria-current={i === active}
                className="rail-tick" style={{ all: "unset", cursor: "pointer", display: "grid", alignItems: "center", justifyItems: "end", width: 26, height: 24 }}>
                <span style={{ display: "block", width: i === active ? 22 : 10, height: 3, borderRadius: 3, background: i === active ? "var(--accent)" : "var(--line-strong)", transition: "width var(--dur-2) var(--ease-out), background var(--dur-2)" }} />
              </button>
            ))}
          </LiquidGlass>
        )}
      </div>
    </section>
  );
}

/* global CSS this component expects (add to globals.css):
.btn-glass { display:inline-flex; align-items:center; gap:.5rem; padding:.8rem 1.15rem; border-radius:999px; background:rgb(255 255 255 / .35);
  backdrop-filter: blur(12px) saturate(160%); box-shadow: var(--glass-shadow); color:inherit; text-decoration:none; font-weight:520; font-size:.95rem; }
.btn-ghost { display:inline-flex; padding:.8rem 1.1rem; border-radius:999px; border:1px solid currentColor; opacity:.75; color:inherit; text-decoration:none; font-size:.95rem; }
.btn-ghost:hover { opacity:1 }
@media (max-width: 767px) { .work-card { grid-template-columns: 1fr !important; } .work-card > div:last-child { aspect-ratio: 16/10; } .hide-sm { display:none } }
*/
