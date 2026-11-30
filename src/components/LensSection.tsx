import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ScrollTrigger, gsap } from "../lib/motion";
import { useMedia } from "../lib/useMedia";
import type { ThemeColors } from "../lib/theme";

// three.js, R3F and drei stay out of the first bundle: this chunk loads when the section is a viewport away.
const GlassLens3D = lazy(() => import("./GlassLens3D"));

const POSTER = "/media/glass-lens-poster.png";

/**
 * Writing / experience opener. 100vh, pinned for 60vh of scroll (scrub 0.8) on desktop; the pin progress
 * moves the glass lens from the left word to the right one. Mobile: no pin, progress follows the scroll.
 */
export default function LensSection({ colors, reduced }: { colors: ThemeColors; reduced: boolean }) {
  const root = useRef<HTMLElement>(null);
  const progress = useRef({ current: 0 }).current;
  const [mount, setMount] = useState(false);
  const desktop = useMedia("(min-width: 768px)", true);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    // within one viewport: mount, but let the hero intro and first paint go first
    let cancel = () => {};
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
      if (w.requestIdleCallback) { const id = w.requestIdleCallback(() => setMount(true), { timeout: 2500 }); cancel = () => w.cancelIdleCallback?.(id); }
      else { const id = window.setTimeout(() => setMount(true), 1200); cancel = () => window.clearTimeout(id); }
    }, { rootMargin: "100% 0px" });
    io.observe(el);
    return () => { io.disconnect(); cancel(); };
  }, []);

  // layout effect so this pin is created before the works deck pin below it (ScrollTrigger wants top-down order)
  useLayoutEffect(() => {
    if (reduced) return;
    const proxy = { p: 0 };
    const ctx = gsap.context(() => {
      gsap.to(proxy, {
        p: 1, ease: "none",
        onUpdate: () => { progress.current = proxy.p; },
        scrollTrigger: desktop
          ? { trigger: root.current, start: "top top", end: () => `+=${window.innerHeight * 0.6}`, pin: true, scrub: 0.8, invalidateOnRefresh: true }
          : { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.8 },
      });
    }, root);
    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [reduced, desktop, progress]);

  return (
    <section ref={root} className="lens-section" aria-label="Ghostwriter and AI creator">
      <div className="lens-stage">
        {mount ? (
          <Suspense fallback={<img className="lens-poster" src={POSTER} alt="" width={1600} height={1000} />}>
            <GlassLens3D className="lens-canvas" progressRef={progress} paper={colors.paper} ink={colors.ink} accent={colors.accent} poster={POSTER} />
          </Suspense>
        ) : (
          <img className="lens-poster" src={POSTER} alt="" width={1600} height={1000} loading="lazy" />
        )}
      </div>
    </section>
  );
}
