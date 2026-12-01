/**
 * Footer, Kitlink style, flipped to bone: CTA row with two magnetic buttons, four link columns, the giant "alan"
 * wordmark (letters rise once), then the real engraved crowd-at-computers loop recoloured ink on bone.
 * Video rules: plain <video muted loop playsInline>, preload none, plays only while near view (IO 400 px margin),
 * no transform, filter, blend or parallax on it. Reduced motion: the poster jpg only. A 18% bone gradient sits ABOVE it.
 */
import { useEffect, useRef, useState } from "react";
import { contact, nav, profile, about } from "../content";
import { magnetic, charRise, reduced, lineReveal, rise } from "../motion";

export default function SiteFooter() {
  const vid = useRef<HTMLVideoElement>(null), word = useRef<HTMLParagraphElement>(null), h2 = useRef<HTMLHeadingElement>(null);
  const [rm, setRm] = useState(false);
  useEffect(() => setRm(reduced()), []);
  useEffect(() => {
    const cols = document.querySelector(".foot__cols")!;
    const c = [charRise(word.current!), lineReveal(h2.current!), rise(cols.children, { trigger: cols }),
      ...[...document.querySelectorAll<HTMLElement>(".foot [data-magnetic]")].map((b) => magnetic(b))];
    return () => c.forEach((f) => f());
  }, []);
  useEffect(() => {
    if (rm || !vid.current) return; const v = vid.current;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (v.preload === "none") { v.preload = "auto"; v.load(); } v.play().catch(() => {}); } else v.pause(); }, { rootMargin: "400px 0px" });
    io.observe(v); return () => io.disconnect();
  }, [rm]);
  const ext = { target: "_blank", rel: "noopener noreferrer" };
  return (
    <footer className="foot" id="contact">
      <div className="foot__cta grid">
        <h2 ref={h2}>{contact.title[0]}<br />{contact.title[1]}</h2>
        <div className="foot__side"><p>{contact.body}</p>
          <div className="btns"><a className="btn btn--solid" data-magnetic href={contact.cta.href} {...ext}>{contact.cta.label} ↗</a><a className="btn" data-magnetic href={contact.secondary.href} {...ext}>{contact.secondary.label}</a></div></div>
      </div>
      <div className="foot__cols grid">
        <div><span className="meta">{contact.columns.index}</span>{nav.map((n) => <a key={n.href} className="ulink" href={n.href}>{n.label}</a>)}</div>
        <div><span className="meta">{contact.columns.socials}</span><a className="ulink" href={profile.links.x} {...ext}>x {profile.handle}</a><a className="ulink" href={profile.links.telegram} {...ext}>telegram @Alan_Earn</a><a className="ulink" href={profile.links.telegramChannel} {...ext}>telegram channel</a></div>
        <div><span className="meta">{contact.columns.kitlink}</span><a className="ulink" href={about.kitlink.url} {...ext}>kitlink.in</a><a className="ulink" href={`mailto:${about.kitlink.email}`}>{about.kitlink.email}</a></div>
        <div className="foot__email"><span className="meta">{contact.columns.email}</span><a className="ulink" href={`mailto:${profile.links.email}`}>{profile.links.email}</a></div>
      </div>
      <p ref={word} className="foot__word" aria-hidden="true">{profile.name}</p>
      <div className="foot__band">
        {rm ? <img src="/media/footer/footer-crowd-bone-poster-1920.jpg" alt="" />
          : <video ref={vid} muted loop playsInline preload="none" poster="/media/footer/footer-crowd-bone-poster-1920.jpg" aria-hidden="true"><source src="/media/footer/footer-crowd-bone-1920.mp4" type="video/mp4" /></video>}
      </div>
      <div className="foot__meta meta"><span>© {new Date().getFullYear()} {profile.name}</span><span>{contact.meta[0]}</span><a className="ulink" href="#home">{contact.meta[1]} ↑</a></div>
    </footer>
  );
}
