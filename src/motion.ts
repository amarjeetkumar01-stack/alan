/**
 * alann.site motion. Few effects, done precisely. GSAP 3.13+ (ScrollTrigger + SplitText are free) and Lenis.
 * Every helper returns a cleanup and has a reduced-motion path (content simply visible, no movement).
 *
 *  1 preloader        counter 000 to 100 in 1.1 s (power2.inOut), bar scaleX, then panel yPercent -100 in 0.9 s expo.inOut
 *  2 smoothScroll     Lenis duration 1.1, easing expo out, driven by gsap.ticker (lagSmoothing 0)
 *  3 lineReveal       SplitText lines + mask, yPercent 110 to 0, 1.0 s expo.out, stagger 0.07, start "top 88%", once
 *  4 wordScrub        SplitText words, opacity .14 to 1, stagger 0.1, scrub true, "top 75%" to "bottom 55%"
 *  5 marquee          infinite x loop at 5.5 vw/s (measured from the Personal Showcase ref), scroll velocity adds
 *                     up to 4x speed and flips direction, eased back over 0.6 s
 *  6 imageReveal      clip-path inset(100% 0 0 0) to inset(0), 1.4 s expo.out, inner img scale 1.18 to 1, once
 *  7 parallax         inner img yPercent -6 to 6, scrub
 *  8 magnetic         two CTAs only: 30% pull, quickTo .5 s power3.out, release elastic.out(1,.45) .9 s
 *  9 charRise         footer wordmark letters yPercent 100 to 0, 1.1 s expo.out, stagger .045, once
 * 10 rise             a group that would otherwise pop in (ruled rows, short copy, footer columns): y 18 px to 0 + opacity,
 *                     0.8 s expo.out, gaps shrink down the group (stagger amount <= .32 s, eased power2.out), once
 * 11 heroExit         scrubbed with the scroll as the hero leaves: copy drifts down 8 vh and fades, the portrait's dots
 *                     sink back into the grid from the top (shader uniform, written to a ref, no React state)
 * 12 powerOn          works stage, once: line draws down into the tile (cause), tile lands, base rises, then the cards
 *                     appear outward from the pillar (effect) and the hint fades in. 1.3 s end to end
 * Everything is transform / opacity (plus one shader uniform). Reduced motion: none of 10-12 run; content is simply there.
 * The works conveyor runs its own loop inside WorksCarousel.tsx.
 * Split text keeps its words readable to screen readers (aria: "none"): an aria-label on a plain <p> is not allowed.
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, SplitText);
export const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const EXPO = "expo.out";

export function smoothScroll() {
  if (reduced()) return () => {};
  const lenis = new Lenis({ duration: 1.1, easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), anchors: true }); // anchors: nav links glide with the same easing
  (window as any).__lenis = lenis;
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (t: number) => lenis.raf(t * 1000);
  gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
  return () => { gsap.ticker.remove(tick); lenis.destroy(); };
}

export function preloader(root: HTMLElement, onDone: () => void) {
  const count = root.querySelector<HTMLElement>("[data-count]")!, bar = root.querySelector<HTMLElement>("[data-bar]")!;
  if (reduced() || sessionStorage.getItem("pre")) { root.style.display = "none"; onDone(); return () => {}; }
  const o = { v: 0 };
  const tl = gsap.timeline({ onComplete: () => { sessionStorage.setItem("pre", "1"); root.style.display = "none"; } });
  tl.to(o, { v: 100, duration: 1.1, ease: "power2.inOut", onUpdate: () => { count.textContent = String(Math.round(o.v)).padStart(3, "0"); } })
    .to(bar, { scaleX: 1, duration: 1.1, ease: "power2.inOut" }, 0)
    .add(onDone, "-=0.15")
    .to(root, { yPercent: -100, duration: 0.9, ease: "expo.inOut" }, "+=0.05");
  return () => tl.kill();
}

export function lineReveal(el: HTMLElement, { delay = 0, scroll = true } = {}) {
  if (reduced()) return () => {};
  let tw: gsap.core.Tween | undefined;
  const st = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "split-line", autoSplit: true, aria: "none",
    onSplit: (self) => { tw?.kill(); tw = gsap.from(self.lines, { yPercent: 110, duration: 1, ease: EXPO, stagger: 0.07, delay,
      scrollTrigger: scroll ? { trigger: el, start: "top 88%", once: true } : undefined }); return tw; } });
  return () => { tw?.kill(); st.revert(); };
}

export function wordScrub(el: HTMLElement) {
  if (reduced()) return () => {};
  const st = SplitText.create(el, { type: "words", wordsClass: "w", aria: "none" });
  const tw = gsap.fromTo(st.words, { opacity: 0.14 }, { opacity: 1, ease: "none", stagger: 0.1,
    scrollTrigger: { trigger: el, start: "top 75%", end: "bottom 55%", scrub: true } });
  return () => { tw.scrollTrigger?.kill(); tw.kill(); st.revert(); };
}

export function marquee(track: HTMLElement, vwPerSec = 5.5) {
  if (reduced()) return () => {};
  const half = () => track.scrollWidth / 2; let x = 0, boost = 1, dir = -1;
  const st = ScrollTrigger.create({ onUpdate: (s) => { const v = s.getVelocity(); dir = v >= 0 ? -1 : 1;
    boost = 1 + Math.min(3, Math.abs(v) / 800); } });
  const tick = (_t: number, dt: number) => {
    boost += (1 - boost) * Math.min(1, dt / 600);  // ease back to base over ~0.6 s
    x += dir * (vwPerSec * innerWidth / 100) * boost * (dt / 1000);
    const h = half(); if (x <= -h) x += h; if (x > 0) x -= h;
    gsap.set(track, { x });
  };
  gsap.ticker.add(tick);
  return () => { gsap.ticker.remove(tick); st.kill(); };
}

export function imageReveal(box: HTMLElement) {
  const img = box.querySelector("img");
  if (reduced()) return () => {};
  const tl = gsap.timeline({ scrollTrigger: { trigger: box, start: "top 80%", once: true } })
    .fromTo(box, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: EXPO })
    .from(img, { scale: 1.18, duration: 1.4, ease: EXPO }, 0);
  const px = img ? gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: box, start: "top bottom", end: "bottom top", scrub: true } }) : null;
  return () => { tl.scrollTrigger?.kill(); tl.kill(); px?.scrollTrigger?.kill(); px?.kill(); };
}

export function magnetic(el: HTMLElement, strength = 0.3) {
  if (reduced() || matchMedia("(hover: none)").matches) return () => {};
  const qx = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" }), qy = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" });
  const mv = (e: PointerEvent) => { const r = el.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * strength); qy((e.clientY - r.top - r.height / 2) * strength); };
  const lv = () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1,0.45)" });
  el.addEventListener("pointermove", mv); el.addEventListener("pointerleave", lv);
  return () => { el.removeEventListener("pointermove", mv); el.removeEventListener("pointerleave", lv); };
}

export function charRise(el: HTMLElement) {
  if (reduced()) return () => {};
  const st = SplitText.create(el, { type: "chars", charsClass: "ch", mask: "chars" });
  const tw = gsap.from(st.chars, { yPercent: 100, duration: 1.1, ease: EXPO, stagger: 0.045, scrollTrigger: { trigger: el, start: "top 92%", once: true } });
  return () => { tw.scrollTrigger?.kill(); tw.kill(); st.revert(); };
}

/** 10. A group enters once, as one wave: the first item moves first, the gaps after it shrink. */
export function rise(items: Iterable<Element>, { trigger, start = "top 86%", y = 18 }: { trigger?: Element; start?: string; y?: number } = {}) {
  const els = [...items];
  if (reduced() || !els.length) return () => {};
  const tw = gsap.from(els, {
    y, opacity: 0, duration: 0.8, ease: EXPO, clearProps: "transform,opacity",
    stagger: { amount: Math.min(0.32, 0.08 * (els.length - 1)), ease: "power2.out" },
    scrollTrigger: { trigger: trigger ?? els[0], start, once: true },
  });
  return () => { tw.scrollTrigger?.kill(); tw.kill(); };
}

/** 11. Hero hand-off, scrubbed: copy drifts and fades, and `exit` (0..1) tells the portrait to dissolve into the grid. */
export function heroExit(hero: HTMLElement, copy: HTMLElement[], exit: { current: number }) {
  if (reduced()) return () => {};
  const tw = gsap.to(copy, {
    y: () => innerHeight * 0.08, opacity: 0, ease: "none",
    scrollTrigger: { trigger: hero, start: "top top", end: "bottom 35%", scrub: true, invalidateOnRefresh: true },
  });
  // the portrait finishes dissolving by the time 70 % of the hero has scrolled away
  const st = ScrollTrigger.create({ trigger: hero, start: "top top", end: "bottom top",
    onUpdate: (self) => { exit.current = Math.min(1, self.progress / 0.7); } });
  return () => { tw.scrollTrigger?.kill(); tw.kill(); st.kill(); exit.current = 0; gsap.set(copy, { clearProps: "transform,opacity" }); };
}

/** 12. Works stage switches on once: the line feeds the tile, then the conveyor's cards appear outward from it. */
export function powerOn(stage: HTMLElement) {
  if (reduced()) return () => {};
  const q = <T extends Element>(sel: string) => stage.querySelector<T>(sel);
  const line = q(".wc-line"), base = q(".wc-base"), tile = q(".wc-logobtn"), glow = q(".wc-glow"), hint = stage.parentElement?.querySelector(".wc-hint") ?? null;
  const cards = () => [...stage.querySelectorAll(".wc-card")].sort((a, b) =>   // nearest the pillar first
    Math.abs(a.getBoundingClientRect().left + a.getBoundingClientRect().width / 2 - (stage.getBoundingClientRect().left + stage.clientWidth / 2)) -
    Math.abs(b.getBoundingClientRect().left + b.getBoundingClientRect().width / 2 - (stage.getBoundingClientRect().left + stage.clientWidth / 2)));
  gsap.set(line, { scaleY: 0, transformOrigin: "50% 0%" });
  gsap.set(base, { scaleY: 0, transformOrigin: "50% 100%" });
  gsap.set(tile, { scale: 0.9, opacity: 0, transition: "none" }); // the tile's CSS transition would fight the tween
  gsap.set([glow, hint], { opacity: 0 });
  stage.classList.add("is-off");
  const tl = gsap.timeline({ paused: true, defaults: { ease: EXPO } })
    .to(line, { scaleY: 1, duration: 0.7 }, 0)
    .to(tile, { scale: 1, opacity: 1, duration: 0.7, clearProps: "transform,opacity,transition" }, 0.3)
    .to(base, { scaleY: 1, duration: 0.8 }, 0.38)
    .to(glow, { opacity: 1, duration: 1.2 }, 0.38)
    .add(() => {
      stage.classList.remove("is-off");
      gsap.fromTo(cards(), { opacity: 0 }, { opacity: 1, duration: 0.6, ease: EXPO, stagger: { amount: 0.4, ease: "power1.out" }, clearProps: "opacity" });
    }, 0.5)
    .to(hint, { opacity: 1, duration: 0.6 }, 0.9);
  const st = ScrollTrigger.create({ trigger: stage, start: "top 78%", once: true, onEnter: () => tl.play() });
  return () => { st.kill(); tl.kill(); stage.classList.remove("is-off"); gsap.set([line, base, tile, glow, hint], { clearProps: "transform,opacity,transition" }); };
}
