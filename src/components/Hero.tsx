import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import AsciiPortrait, { type AsciiPortraitProps } from "./AsciiPortrait";
import LiquidGlass from "./LiquidGlass";
import TornReveal from "./TornReveal";
import { photoLayer } from "../lib/tearLayers";
import { contact, profile, works } from "../content";
import { EASE, ScrollTrigger, SplitText, gsap } from "../lib/motion";
import { useMedia } from "../lib/useMedia";
import type { Theme, ThemeColors } from "../lib/theme";

type Props = { introStarted: boolean; reduced: boolean; theme: Theme; colors: ThemeColors };

/** "an AI creator", "a ghostwriter": the rolling word keeps its article so the line reads right. */
const withArticle = (role: string) => {
  const word = role.startsWith("AI") ? role : role.toLowerCase();
  return `${/^(AI\b|[aeiou])/i.test(word) ? "an" : "a"} ${word}`;
};

const monthYear = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { month: "short", year: "numeric" });

/** Only this wrapper re-renders while the hero scrolls away, the rest of the hero stays still. */
function LivePortrait({ driver, ...props }: AsciiPortraitProps & { driver: MutableRefObject<((d: number) => void) | null> }) {
  const [dissolve, setDissolve] = useState(0);
  useEffect(() => {
    driver.current = setDissolve;
    return () => { driver.current = null; };
  }, [driver]);
  return <AsciiPortrait {...props} dissolve={dissolve} />;
}

function Roles({ run }: { run: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!run) return;
    const t = window.setInterval(() => { if (!document.hidden) setI((x) => (x + 1) % profile.roles.length); }, 2400);
    return () => window.clearInterval(t);
  }, [run]);
  return (
    <span className="roles" aria-hidden="true">
      <span className="roles-track" style={{ transform: `translateY(${-i * 1.25}em)` }}>
        {profile.roles.map((r) => <span key={r}>{withArticle(r)}</span>)}
      </span>
    </span>
  );
}

export default function Hero({ introStarted, reduced, theme, colors }: Props) {
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const chipMove = useRef<HTMLDivElement>(null);
  const chipIn = useRef<HTMLDivElement>(null);
  const dissolveDriver = useRef<((d: number) => void) | null>(null);
  const [portraitIntro, setPortraitIntro] = useState(reduced);
  const [introDone, setIntroDone] = useState(reduced);
  const mobile = useMedia("(max-width: 767px)");
  // with a mouse the cursor tears the paper instead of the lens; touch keeps the wandering lens
  const finePointer = useMedia("(pointer: fine)", true);
  const latest = works[0];
  const dark = theme === "dark" ? "dark" : "light";

  // hidden start state, set before first paint
  useLayoutEffect(() => {
    if (reduced) return;
    const q = gsap.utils.selector(root);
    gsap.set(title.current, { autoAlpha: 0 });
    gsap.set(q("[data-hero-fade]"), { autoAlpha: 0, y: 24 });
    gsap.set(q("[data-hero-label]"), { autoAlpha: 0, y: 12 });
    gsap.set(chipIn.current, { autoAlpha: 0, scale: 0.92 });
    gsap.set(q(".ticker"), { autoAlpha: 0 });
  }, [reduced]);

  // intro timeline, starts with the preloader wipe (or at once on repeat visits)
  useEffect(() => {
    if (!introStarted || reduced) return;
    let split: SplitText | null = null;
    let tl: gsap.core.Timeline | null = null;
    let cancelled = false;
    const q = gsap.utils.selector(root);
    const run = () => {
      if (cancelled || !title.current) return;
      split = SplitText.create(title.current, { type: "lines", mask: "lines", linesClass: "split-line" });
      gsap.set(split.lines, { yPercent: 110 });
      gsap.set(title.current, { autoAlpha: 1 });
      tl = gsap.timeline({ onComplete: () => { split?.revert(); split = null; setIntroDone(true); } });
      tl.to(q("[data-hero-label]"), { autoAlpha: 1, y: 0, duration: 0.8, ease: EASE.reveal }, 0.1)
        .to(split.lines, { yPercent: 0, duration: 1.1, ease: EASE.reveal, stagger: 0.09 }, 0.15)
        .add(() => setPortraitIntro(true), 0.35)
        .to(q("[data-hero-fade]"), { autoAlpha: 1, y: 0, duration: 0.8, ease: EASE.reveal, stagger: 0.06 }, 0.6)
        .to(chipIn.current, { autoAlpha: 1, scale: 1, duration: 0.9, ease: EASE.spring }, 0.9)
        .to(q(".ticker"), { autoAlpha: 1, duration: 0.8, ease: "power2.out" }, 1.2);
    };
    // split after the webfonts are in so the lines break where they will stay
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    if (fonts?.ready) fonts.ready.then(run); else run();
    return () => { cancelled = true; tl?.kill(); split?.revert(); };
  }, [introStarted, reduced]);

  // scroll out: title lifts and fades, portrait dissolves from 30 % on, chip floats up.
  // Built after the intro so the tweens start from the settled values, not the hidden ones.
  useEffect(() => {
    if (reduced || !introDone) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "none" } }).to(chipMove.current, { y: -120, duration: 1 }, 0);
      // on phones the copy sits under the portrait, so lifting the title would slide it over its label
      if (!mobile) tl.to(title.current, { y: -80, opacity: 0.2, duration: 1 }, 0);
      ScrollTrigger.create({
        trigger: root.current, start: "top top", end: "bottom top", scrub: true, animation: tl,
        onUpdate: (self) => {
          const d = Math.min(1, Math.max(0, (self.progress - 0.3) / 0.7)) * 0.85;
          dissolveDriver.current?.(Math.round(d * 100) / 100);
        },
      });
    }, root);
    return () => ctx.revert();
  }, [reduced, introDone, mobile]);

  return (
    <section ref={root} id="home" className="hero" aria-labelledby="hero-title">
      <div className="hero-grid">
        <div className="hero-copy">
          <p className="label hero-label" data-hero-label><i className="pulse-dot" aria-hidden="true" />{profile.available}</p>
          <h1 ref={title} id="hero-title" className="hero-title">
            {profile.headline[0]}<br />get <span className="hl">heard.</span>
          </h1>
          <p className="hero-sub" data-hero-fade>{profile.subline}</p>
          <div className="hero-ctas" data-hero-fade>
            <LiquidGlass as="a" href="#work" className="btn-pill btn-glass-strong" radius={999} bezel={16} refraction={36} tint="var(--glass-tint-strong)">
              See my work <span aria-hidden="true">↗</span>
            </LiquidGlass>
            <a className="btn-pill btn-ghost-line" href={contact.cta.href} target="_blank" rel="noopener noreferrer">Message me</a>
          </div>
          <p className="label hero-roles" data-hero-fade>
            <span className="sr-only">Alan is an AI creator, ghostwriter, builder and marketer.</span>
            <span aria-hidden="true">Alan is</span> <Roles run={introDone} />
          </p>
        </div>
      </div>

      <div className="hero-art">
        <LivePortrait
          driver={dissolveDriver}
          className="hero-ascii"
          cellWidth={mobile ? 5 : 8}
          lensRadius={finePointer ? 0 : 0.16}
          intro={portraitIntro}
          fg={colors.ink} bg={colors.paper} accent={colors.accent} mute={colors.dust}
          poster={`/media/ascii/ascii-pfp-poster-${dark}-2160.png`}
          fallback={{ mp4: `/media/ascii/ascii-pfp-loop-${dark}-1080.mp4`, webm: `/media/ascii/ascii-pfp-loop-${dark}-1080.webm` }}
        />
        <TornReveal className="tear-layer" draw={photoLayer} />
        <div ref={chipMove} className="hero-chip-move">
          <div ref={chipIn}>
            <LiquidGlass className="hero-chip" radius={22} bezel={20} refraction={56} blur={2.5} interactive={false} tint="var(--glass-tint-strong)">
              <span className="label">Latest launch</span>
              <strong>{latest.name}</strong>
              <span className="hero-chip-meta">{monthYear(latest.date)} · {latest.category}</span>
            </LiquidGlass>
          </div>
        </div>
      </div>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {[0, 1].map((k) => (
            <span key={k} className="ticker-set">
              {works.map((w) => <span key={w.slug + k}>{w.name}<b>✳</b></span>)}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
