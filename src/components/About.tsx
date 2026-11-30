/** About + Kitlink: one grayscale photo (clip reveal + slow parallax), title, three short lines, Kitlink block. */
import { useEffect, useRef } from "react";
import { about, profile } from "../content";
import { imageReveal, lineReveal } from "../motion";

export default function About() {
  const img = useRef<HTMLDivElement>(null), h2 = useRef<HTMLHeadingElement>(null);
  useEffect(() => { const a = imageReveal(img.current!), b = lineReveal(h2.current!); return () => { a(); b(); }; }, []);
  const k = about.kitlink;
  return (
    <section className="about grid" id="about">
      <div ref={img} className="about__img"><img src="/media/pfp/pfp-about-1200.webp" alt="Alan" width={1200} height={1200} loading="lazy" decoding="async" /></div>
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
