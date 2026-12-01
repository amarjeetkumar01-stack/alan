/** The only liquid glass on the site: a small nav pill that slides in once the hero is gone (y -120% to 0, .6 s expo.out). */
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import LiquidGlass from "./LiquidGlass";
import ThemeToggle from "./ThemeToggle";
import { nav, contact } from "../content";
import { reduced } from "../motion";

export default function NavPill() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const n = el.current!; gsap.set(n, { yPercent: -160, autoAlpha: 0 });
    // visible between the end of the hero and the start of the footer (the footer has its own links)
    const show = (on: boolean) => gsap.to(n, { yPercent: on ? 0 : -160, autoAlpha: on ? 1 : 0, duration: reduced() ? 0 : 0.6, ease: "expo.out", overwrite: true });
    const st = ScrollTrigger.create({ trigger: "#home", start: "bottom 20%", endTrigger: "#contact", end: "top 60%", onToggle: (s) => show(s.isActive) });
    return () => st.kill();
  }, []);
  return (
    <div ref={el} className="navpill-wrap"><LiquidGlass as="nav" className="navpill" radius={999} bezel={14} refraction={30} chroma={0.04} aria-label="Main">
      {nav.slice(0, 3).map((n) => <a key={n.href} href={n.href}>{n.label}</a>)}
      <ThemeToggle className="navpill__theme" />
      <a className="navpill__cta" href={contact.cta.href} target="_blank" rel="noopener noreferrer">let's talk</a>
    </LiquidGlass></div>
  );
}
