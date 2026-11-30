/**
 * Hero, after "Personal Showcase" (motionsites): a giant name marquee runs behind the portrait, tiny grid text sits in
 * the corners. Here the portrait is Alan's live ASCII pfp (bone glyphs, transparent canvas, blue eye bar).
 * Layers: marquee (z1) < ascii portrait (z2, bottom-centred, fades into bg at its base) < top/bottom grid text (z3).
 * Motion: marquee 5.5 vw/s + scroll velocity; ASCII intro decode starts when the preloader lifts; h1 lineReveal.
 */
import { useEffect, useRef } from "react";
import AsciiPortrait from "./AsciiPortrait";
import { profile, nav, contact } from "../content";
import { marquee, lineReveal } from "../motion";

export default function Hero({ ready }: { ready: boolean }) {
  const track = useRef<HTMLDivElement>(null), h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => marquee(track.current!), []);
  useEffect(() => (ready ? lineReveal(h1.current!, { scroll: false, delay: 0.2 }) : undefined), [ready]);
  const words = Array.from({ length: 6 }, () => profile.marquee);
  return (
    <section className="hero" id="home">
      <div className="hero__top grid">
        <a className="brand" href="#home">{profile.name}<span className="meta"><i className="dot" />{profile.status}</span></a>
        <nav aria-label="Sections">{nav.map((n) => <a key={n.href} className="ulink" href={n.href}>{n.label}</a>)}</nav>
        <div className="socials">
          <a className="ulink" href={profile.links.x} target="_blank" rel="noopener noreferrer">x</a>
          <a className="ulink" href={profile.links.telegram} target="_blank" rel="noopener noreferrer">telegram</a>
          <a className="ulink" href={`mailto:${profile.links.email}`}>email</a>
        </div>
        <a className="talk ulink" href={contact.cta.href} target="_blank" rel="noopener noreferrer">let's talk</a>
      </div>
      <div className="hero__marquee" aria-hidden="true"><div ref={track} className="hero__marquee-track">{[...words, ...words].map((w, i) => <span key={i}>{w}</span>)}</div></div>
      <AsciiPortrait className="hero__portrait" src={profile.pfp.density} mask="/media/pfp/pfp-mask-512.png" maskFill="#0B0B0A" fg="#ECEAE4" bg="transparent" accent="#5B7CFF" mute="#3A3A37"
        eyeBar={profile.pfp.eyeBar} intro={ready} fontFamily='"Departure Mono", monospace' cellWidth={typeof window !== "undefined" && innerWidth < 768 ? 6 : 9}
        poster="/media/ascii/ascii-pfp-poster-bone.webp" />
      <div className="hero__bottom grid">
        <hr className="rule" />
        <div className="meta-l">{profile.meta.map((m) => <span key={m}>{m}</span>)}</div>
        <h1 ref={h1}>{profile.intro}</h1>
        <div className="meta-r meta"><span>{profile.handle}</span><span>scroll</span></div>
      </div>
    </section>
  );
}
