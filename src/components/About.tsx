/** About + Kitlink: the same dot portrait as the hero and the works tile (no photo), title, three short lines, Kitlink block.
 *  The dots grow in from the bottom the first time the portrait is 40 % in view. */
import { useEffect, useRef, useState } from "react";
import HalftonePortrait, { type Place } from "./HalftonePortrait";
import { about, profile } from "../content";
import { lineReveal, rise } from "../motion";

// head and shoulders, filling the width, standing on the bottom edge
const place: Place = (w, h) => { const size = Math.min(w * 1.08, h); return { x: (w - size) / 2, y: h - size * 0.97, size }; };
const cell = (w: number) => (w < 420 ? 6 : 7);
const fade: [number, number] = [0.02, 0.2];

export default function About() {
  const img = useRef<HTMLDivElement>(null), h2 = useRef<HTMLHeadingElement>(null);
  const [seen, setSeen] = useState(false);
  const copy = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = copy.current!;
    const off = [lineReveal(h2.current!),
      rise(c.querySelectorAll(".about__body p"), { trigger: c.querySelector(".about__body")! }),
      rise(c.querySelectorAll(".kit > *"), { trigger: c.querySelector(".kit")! })];
    return () => off.forEach((f) => f());
  }, []);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(img.current!); return () => io.disconnect();
  }, []);
  const k = about.kitlink;
  return (
    <section className="about grid" id="about">
      <div ref={img} className="about__img">
        <HalftonePortrait className="about__ht" place={place} cell={cell} fade={fade} eyeBar={profile.pfp.eyeBar} intro={seen} />
      </div>
      <div ref={copy} className="about__copy">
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
