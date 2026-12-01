/**
 * Hero, laid out after the reference Alan sent (Nexara): a framed top bar (name / sections / theme + let's talk),
 * the line on the left with its first words dimmed, the three bio lines and the telegram button on the right,
 * the halftone portrait rising out of a dot field, and a strip of the launches he wrote for along the bottom.
 * Copy is unchanged from content.ts. One moment on load: the line rises while the portrait's dots grow in.
 */
import { useEffect, useRef } from "react";
import HalftonePortrait, { type Place } from "./HalftonePortrait";
import ThemeToggle from "./ThemeToggle";
import { profile, nav, contact, works, worksCopy } from "../content";
import { marquee, lineReveal, heroExit } from "../motion";

// figure: rises from the strip, a touch right of centre so the hair clears the end of the headline
const place: Place = (w, h) => {
  if (w < 768) { const size = Math.min(w * 1.08, h * 0.6); return { x: (w - size) / 2, y: h - size * 0.97, size }; }
  const size = Math.min(h * 0.86, w * 0.48, 960);
  return { x: w * 0.54 - size / 2, y: h - size * 0.95, size };
};
const cell = (w: number) => (w < 768 ? 7 : w > 1800 ? 11 : 9);

export default function Hero({ ready }: { ready: boolean }) {
  const h1 = useRef<HTMLHeadingElement>(null), track = useRef<HTMLDivElement>(null), root = useRef<HTMLElement>(null);
  const exit = useRef(0); // 0..1 as the hero scrolls away; the portrait reads it every frame
  useEffect(() => (ready ? lineReveal(h1.current!, { scroll: false, delay: 0.15 }) : undefined), [ready]);
  useEffect(() => marquee(track.current!, 1.6), []);
  useEffect(() => heroExit(root.current!, [...root.current!.querySelectorAll<HTMLElement>(".hero__copy, .hero__side")], exit), []);
  const words = profile.intro.split(" ");
  const ext = { target: "_blank", rel: "noopener noreferrer" };

  return (
    <section ref={root} className="hero" id="home">
      <HalftonePortrait className="hero__field" place={place} cell={cell} eyeBar={profile.pfp.eyeBar} intro={ready} exit={exit} />
      <div className="hero__frame" aria-hidden="true" />

      <header className="hero__bar">
        <a className="brand" href="#home">{profile.name}</a>
        <nav aria-label="Sections">{nav.map((n) => <a key={n.href} className="ulink" href={n.href}>{n.label}</a>)}</nav>
        <div className="hero__actions">
          <ThemeToggle />
          <a className="pill pill--solid" href={contact.cta.href} {...ext}>let's talk</a>
        </div>
      </header>

      <div className="hero__main">
        <div className="hero__copy">
          <span className="hero__status meta"><i className="dot" />{profile.status}</span>
          <h1 ref={h1}><span className="hero__dim">{words.slice(0, 2).join(" ")}</span> {words.slice(2).join(" ")}</h1>
        </div>
        <div className="hero__side">
          <ul>{profile.meta.map((m) => <li key={m}>{m}</li>)}</ul>
          <a className="pill" href={contact.cta.href} {...ext}>{contact.cta.label}</a>
        </div>
      </div>

      <div className="hero__strip">
        <p>{worksCopy.sub}</p>
        <div className="hero__logos">
          <div ref={track} className="hero__logos-track">
            {[0, 1].map((k) => (
              <ul key={k} aria-hidden={k === 1 || undefined}>
                {works.map((w) => (
                  <li key={w.slug}><span className="hero__logo"><img src={w.logo} alt="" loading="lazy" decoding="async" /></span>{w.name}</li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
