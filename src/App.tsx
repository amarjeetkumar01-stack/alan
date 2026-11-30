import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Preloader from "./components/Preloader";
import Nav from "./components/Nav";
import Hero from "./components/Hero";
import LensSection from "./components/LensSection";
import Experience from "./components/Experience";
import WorksStack from "./components/WorksStack";
import EarlierWork from "./components/EarlierWork";
import Services from "./components/Services";
import DailyStack from "./components/DailyStack";
import Footer from "./components/Footer";
import { showMetrics, works } from "./content";
import { ScrollTrigger, prefersReducedMotion, scrollToTarget, setupReveals, startLenis } from "./lib/motion";
import { useTheme } from "./lib/theme";

const INTRO_KEY = "alan:intro";

export default function App() {
  const [reduced] = useState(prefersReducedMotion);
  const { theme, colors, toggle } = useTheme();
  const [preloader, setPreloader] = useState(() => {
    if (reduced) return false;
    try { return !sessionStorage.getItem(INTRO_KEY); } catch { return true; }
  });
  const [introStarted, setIntroStarted] = useState(!preloader);
  const page = useRef<HTMLDivElement>(null);

  // smooth scroll on the GSAP clock (not with reduced motion)
  useEffect(() => {
    if (reduced) return;
    return startLenis();
  }, [reduced]);

  // no scrolling while the preloader runs
  useEffect(() => {
    if (!preloader) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    window.__lenis?.stop();
    return () => { root.style.overflow = ""; window.__lenis?.start(); };
  }, [preloader]);

  // in-page links glide with Lenis (offset -72 for the nav)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") ?? "";
      if (href.length < 2 || href === "#main") return;
      const target = document.querySelector<HTMLElement>(href);
      if (!target) return;
      e.preventDefault();
      scrollToTarget(href === "#home" ? 0 : target);
      history.replaceState(null, "", href);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // section reveals (headings, paragraphs, images)
  useLayoutEffect(() => {
    if (reduced || !page.current) return;
    return setupReveals(page.current);
  }, [reduced]);

  // pins were created by several components: sort them top-down and measure again once fonts and images are in
  useEffect(() => {
    const refresh = () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); };
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);
    return () => window.removeEventListener("load", refresh);
  }, []);

  const onReveal = useCallback(() => setIntroStarted(true), []);
  const onDone = useCallback(() => {
    try { sessionStorage.setItem(INTRO_KEY, "1"); } catch { /* private mode */ }
    setPreloader(false);
  }, []);

  return (
    <div ref={page} className="site grain">
      <a className="skip-link" href="#main">Skip to content</a>
      {preloader && <Preloader onReveal={onReveal} onDone={onDone} />}
      <Nav theme={theme} onToggleTheme={toggle} introStarted={introStarted} reduced={reduced} />
      <main id="main" tabIndex={-1}>
        <Hero introStarted={introStarted} reduced={reduced} theme={theme} colors={colors} />
        <LensSection colors={colors} reduced={reduced} />
        <Experience />
        <WorksStack works={works} showMetrics={showMetrics} />
        <EarlierWork />
        <Services />
        <DailyStack />
      </main>
      <Footer theme={theme} colors={colors} />
    </div>
  );
}
