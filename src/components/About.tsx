/** About + Kitlink: Alan's portrait as live ASCII on the page (no photo, no box), title, three short lines, Kitlink block.
 *  The glyphs decode top to bottom the first time the portrait is 40 % in view. */
import { useEffect, useRef, useState } from "react";
import AsciiPortrait from "./AsciiPortrait";
import { about, profile } from "../content";
import { lineReveal } from "../motion";
import { palette, useTheme } from "../theme";

export default function About() {
  const img = useRef<HTMLDivElement>(null), h2 = useRef<HTMLHeadingElement>(null);
  const [seen, setSeen] = useState(false);
  const pal = palette[useTheme()];
  useEffect(() => lineReveal(h2.current!), []);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(img.current!); return () => io.disconnect();
  }, []);
  const k = about.kitlink;
  return (
    <section className="about grid" id="about">
      <div ref={img} className="about__img">
        <AsciiPortrait className="about__ascii" src={profile.pfp.density} bg="transparent" fg={pal.fg} accent={pal.signal} mute={pal.mute}
          eyeBar={profile.pfp.eyeBar} intro={seen} fit="cover" cellWidth={typeof window !== "undefined" && innerWidth < 768 ? 6 : 7}
          fontFamily='"Departure Mono", monospace' fontWeight={400} lensRadius={0.18} posterMask="/media/ascii/ascii-pfp-about-mask.webp" />
      </div>
      <div className="about__copy">
        <div><span className="meta">{about.label}</span><h2 ref={h2}>{about.title}</h2></div>
        <div className="about__body">{about.body.map((b) => <p key={b}>{b}</p>)}</div>
        <div className="kit">
          <div><span className="meta">{k.label}</span><div className="kit__name">{k.name}</div></div>
          <div className="kit__lines">{k.lines.map((l) => <p key={l}>{l}</p>)}</div>
          <a className="kit__cta" href={k.url} target="_blank" rel="noopener noreferrer"><span>{k.cta}</span><span className="arrow">↗</span></a>
        </div>
      </div>
    </section>
  );
}
