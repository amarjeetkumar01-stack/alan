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
