import { useLayoutEffect, useRef } from "react";
import { gsap, EASE } from "../lib/motion";

/**
 * First visit per session only: "Alan." and a Geist Mono counter 000 to 100 in 0.9 s,
 * then the panel wipes up (clip-path, 0.7 s power3.inOut) and the hero intro starts.
 * App skips it entirely with reduced motion or a repeat visit.
 */
export default function Preloader({ onReveal, onDone }: { onReveal: () => void; onDone: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = panel.current!;
    const counter = { v: 0 };
    const tl = gsap.timeline({ onComplete: onDone });
    tl.from(el.querySelector(".preloader-word"), { yPercent: 110, duration: 0.7, ease: EASE.reveal })
      .to(counter, {
        v: 100, duration: 0.9, ease: "power2.inOut",
        onUpdate: () => { if (count.current) count.current.textContent = String(Math.round(counter.v)).padStart(3, "0"); },
      }, 0.1)
      .add(() => onReveal(), "+=0.05")
      .to(el, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.7, ease: EASE.wipe }, "<");
    return () => { tl.kill(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={panel} className="preloader" aria-hidden="true" style={{ clipPath: "inset(0% 0% 0% 0%)" }}>
      <span className="preloader-mask"><span className="preloader-word">Alan.</span></span>
      <span ref={count} className="preloader-count">000</span>
    </div>
  );
}
