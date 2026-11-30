import { useEffect, useRef } from "react";
import LiquidGlass from "./LiquidGlass";
import { experience } from "../content";
import { gsap } from "../lib/motion";

type Testimonial = { quote: string; name: string; title: string; avatar?: string };

/** Glass quote cards in a slow marquee (40 s), drag to scroll. Only rendered when real quotes exist. */
function Testimonials({ items }: { items: Testimonial[] }) {
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = track.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.to(el, { xPercent: -50, duration: 40, ease: "none", repeat: -1 });
    let startX = 0, startP = 0, dragging = false;
    const down = (e: PointerEvent) => { dragging = true; startX = e.clientX; startP = tween.progress(); tween.pause(); el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const p = startP - (e.clientX - startX) / (el.scrollWidth / 2);
      tween.progress(((p % 1) + 1) % 1);
    };
    const up = () => { if (dragging) { dragging = false; tween.play(); } };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return () => { tween.kill(); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
  }, []);
  return (
    <div className="quotes" aria-label="What clients say">
      <div ref={track} className="quotes-track">
        {[0, 1].map((k) => items.map((t, i) => (
          <LiquidGlass key={`${k}-${i}`} as="figure" className="quote-card" radius={22} bezel={18} refraction={40} interactive={false} aria-hidden={k === 1 || undefined}>
            <blockquote>{t.quote}</blockquote>
            <figcaption>
              {t.avatar && <img src={t.avatar} alt="" width={36} height={36} />}
              <span><strong>{t.name}</strong><span className="label">{t.title}</span></span>
            </figcaption>
          </LiquidGlass>
        )))}
      </div>
    </div>
  );
}

export default function Experience() {
  const testimonials = (experience[0] as { testimonials?: Testimonial[] }).testimonials ?? [];
  return (
    <section id="experience" className="section experience" aria-labelledby="experience-title">
      <div className="container">
        <p className="label" data-reveal="fade" data-thread-anchor>Writing · Experience</p>
        <h2 id="experience-title" className="section-title" data-reveal="heading">What I <span className="hl">do</span></h2>
        <div className="exp-grid">
          {experience.map((x, i) => (
            <article key={x.role} className={`exp-card${i === 0 ? " exp-card-lead" : ""}`} data-reveal="fade">
              <div className="exp-meta">
                <span className="label">{x.org}</span>
                <span className="label">{x.period}</span>
              </div>
              <h3 className="exp-role">{x.role}</h3>
              <p className="exp-summary">{x.summary}</p>
              <ul className="dot-list">
                {x.bullets.map((b) => <li key={b}>{b}</li>)}
              </ul>
            </article>
          ))}
        </div>
        {testimonials.length > 0 && <Testimonials items={testimonials} />}
      </div>
    </section>
  );
}
