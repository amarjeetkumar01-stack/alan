import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, SplitText);

export { gsap, ScrollTrigger, SplitText };

/** Reveal ease set from the spec: reveals expo.out, wipes power3.inOut, glass spring. */
export const EASE = { reveal: "expo.out", wipe: "power3.inOut", text: "power3.out", spring: "back.out(1.6)" } as const;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Smooth scroll to an element, selector or y position. Uses Lenis when it runs, native smooth scroll otherwise. */
export function scrollToTarget(target: string | number | HTMLElement, opts: { offset?: number; duration?: number } = {}) {
  const { offset = -72, duration = 1.2 } = opts;
  const lenis = window.__lenis;
  if (lenis) {
    lenis.scrollTo(target, { offset: typeof target === "number" ? 0 : offset, duration });
    return;
  }
  const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : typeof target === "number" ? null : target;
  const y = typeof target === "number" ? target : el ? el.getBoundingClientRect().top + window.scrollY + offset : 0;
  window.scrollTo({ top: y, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

/** Lenis driven by the GSAP ticker so scroll, ScrollTrigger and every tween share one clock. */
export function startLenis() {
  const lenis = new Lenis({ duration: 1.1, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  window.__lenis = lenis;
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
    if (window.__lenis === lenis) delete window.__lenis;
  };
}

/**
 * Section reveals, set up once for everything on the page that carries a data-reveal attribute:
 *  heading: SplitText lines with a mask, yPercent 110 to 0, 0.9 s expo.out, stagger 0.08, start "top 80%", once
 *  fade:    opacity 0 to 1, y 24 to 0, 0.7 s power3.out, start "top 85%", once
 *  image:   clip-path inset 12 % to 0, inner image scale 1.15 to 1, 1.1 s expo.out
 */
export function setupReveals(scope: HTMLElement) {
  const splits: SplitText[] = [];
  const ctx = gsap.context(() => {
    gsap.utils.toArray<HTMLElement>('[data-reveal="heading"]', scope).forEach((el) => {
      splits.push(
        SplitText.create(el, {
          type: "lines",
          mask: "lines",
          linesClass: "split-line",
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.lines, {
              yPercent: 110,
              duration: 0.9,
              ease: EASE.reveal,
              stagger: 0.08,
              scrollTrigger: { trigger: el, start: "top 80%", once: true },
            }),
        }),
      );
    });
    gsap.utils.toArray<HTMLElement>('[data-reveal="fade"]', scope).forEach((el) => {
      gsap.from(el, { autoAlpha: 0, y: 24, duration: 0.7, ease: EASE.text, scrollTrigger: { trigger: el, start: "top 85%", once: true } });
    });
    gsap.utils.toArray<HTMLElement>('[data-reveal="image"]', scope).forEach((el) => {
      const img = el.querySelector("img");
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 85%", once: true } });
      tl.fromTo(el, { clipPath: "inset(12% 12% 12% 12% round 32px)" }, { clipPath: "inset(0% 0% 0% 0% round 32px)", duration: 1.1, ease: EASE.reveal });
      if (img) tl.fromTo(img, { scale: 1.15 }, { scale: 1, duration: 1.1, ease: EASE.reveal }, 0);
    });
  }, scope);
  return () => {
    splits.forEach((s) => s.revert());
    ctx.revert();
  };
}
