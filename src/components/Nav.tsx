import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import LiquidGlass from "./LiquidGlass";
import { contact, nav } from "../content";
import { EASE, ScrollTrigger, gsap, scrollToTarget } from "../lib/motion";
import type { Theme } from "../lib/theme";

type Props = { theme: Theme; onToggleTheme: () => void; introStarted: boolean; reduced: boolean };

function ThemeIcon({ theme }: { theme: Theme }) {
  return theme === "dark" ? (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M20.2 14.6A8.3 8.3 0 0 1 9.4 3.8a8.3 8.3 0 1 0 10.8 10.8Z" />
    </svg>
  );
}

export default function Nav({ theme, onToggleTheme, introStarted, reduced }: Props) {
  const bar = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const openRef = useRef(open);
  openRef.current = open;
  const themeLabel = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";

  // intro: y -24 to 0 and fade, 0.8 s expo.out, at the start of the hero timeline
  useLayoutEffect(() => {
    if (reduced) return;
    gsap.set(intro.current, { y: -24, autoAlpha: 0 });
  }, [reduced]);
  useEffect(() => {
    if (!introStarted || reduced) return;
    gsap.to(intro.current, { y: 0, autoAlpha: 1, duration: 0.8, ease: EASE.reveal });
  }, [introStarted, reduced]);

  // hide after 120 px of downward scroll, show on any upward scroll
  useEffect(() => {
    if (reduced) return;
    const el = bar.current!;
    const show = () => gsap.to(el, { yPercent: 0, duration: 0.45, ease: "power3.out", overwrite: true });
    const hide = () => gsap.to(el, { yPercent: -130, duration: 0.45, ease: "power3.out", overwrite: true });
    let hidden = false;
    const st = ScrollTrigger.create({
      start: 0, end: "max",
      onUpdate: (self) => {
        if (openRef.current) return;
        const y = self.scroll();
        if (self.direction === 1 && y > 120 && !hidden) { hidden = true; hide(); }
        else if ((self.direction === -1 || y <= 120) && hidden) { hidden = false; show(); }
      },
    });
    const onFocus = () => { if (hidden) { hidden = false; show(); } };
    el.addEventListener("focusin", onFocus);
    return () => { st.kill(); el.removeEventListener("focusin", onFocus); };
  }, [reduced]);

  // mobile sheet: lock scroll, focus, Esc, line rise
  useEffect(() => {
    const lenis = window.__lenis;
    const root = document.documentElement;
    if (!open) return;
    lenis?.stop();
    root.style.overflow = "hidden";
    const links = sheet.current?.querySelectorAll<HTMLElement>("[data-sheet-line]");
    if (links && !reduced) gsap.fromTo(links, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: EASE.reveal, stagger: 0.05 });
    sheet.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "Tab" && sheet.current && bar.current) {
        const items = [...bar.current.querySelectorAll<HTMLElement>("a, button"), ...sheet.current.querySelectorAll<HTMLElement>("a, button")]
          .filter((n) => n.offsetParent !== null);
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      root.style.overflow = "";
      lenis?.start();
      document.querySelector<HTMLElement>(".nav-menu")?.focus({ preventScroll: true });
    };
  }, [open, reduced]);

  const go = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    if (openRef.current) {
      document.documentElement.style.overflow = "";
      window.__lenis?.start();
      setOpen(false);
    }
    scrollToTarget(href === "#home" ? 0 : href);
    if (href !== "#home") history.replaceState(null, "", href);
  };

  return (
    <>
      <div ref={bar} className="nav-bar">
        <div ref={intro} className="nav-intro">
          <LiquidGlass as="header" className="nav-pill" radius={999} bezel={18} refraction={42} interactive={false} tint="var(--glass-tint-strong)">
            <a className="nav-brand" href="#home" onClick={(e) => go(e, "#home")} aria-label="Alan, back to top">
              <img src="/media/pfp/pfp-x-400.jpg" alt="" width={26} height={26} />
              <span>Alan.</span>
            </a>
            <nav className="nav-links" aria-label="Main">
              {nav.map((n) => <a key={n.href} href={n.href} onClick={(e) => go(e, n.href)}>{n.label}</a>)}
            </nav>
            <a className="nav-talk" href={contact.cta.href} target="_blank" rel="noopener noreferrer">
              <i className="pulse-dot" aria-hidden="true" />Let's talk
            </a>
          </LiquidGlass>
          <LiquidGlass as="button" type="button" className="nav-icon nav-theme" radius={999} bezel={12} refraction={28}
            onClick={onToggleTheme} aria-label={themeLabel} title={themeLabel}>
            <ThemeIcon theme={theme} />
          </LiquidGlass>
          <LiquidGlass as="button" type="button" className="nav-icon nav-menu" radius={999} bezel={12} refraction={28}
            onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"}>
            <span className={`menu-lines${open ? " is-open" : ""}`} aria-hidden="true"><i /><i /></span>
          </LiquidGlass>
        </div>
      </div>

      <div ref={sheet} id="mobile-menu" className={`menu-sheet${open ? " is-open" : ""}`} role="dialog" aria-modal="true" aria-label="Menu" hidden={!open}>
        <nav className="menu-sheet-links" aria-label="Mobile">
          {nav.map((n, i) => (
            <span key={n.href} className="menu-sheet-mask">
              <a data-sheet-line href={n.href} onClick={(e) => go(e, n.href)}>
                <span className="label">{String(i + 1).padStart(2, "0")}</span>{n.label}
              </a>
            </span>
          ))}
        </nav>
        <div className="menu-sheet-foot">
          <a className="btn-pill btn-ink" href={contact.cta.href} target="_blank" rel="noopener noreferrer">
            <i className="pulse-dot" aria-hidden="true" />Message on Telegram
          </a>
          <button type="button" className="btn-pill btn-ghost-line" onClick={onToggleTheme} aria-label={themeLabel}>
            <ThemeIcon theme={theme} />{theme === "dark" ? "Light" : "Dark"}
          </button>
        </div>
      </div>
    </>
  );
}
