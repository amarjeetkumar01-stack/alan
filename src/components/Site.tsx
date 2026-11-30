/** Page order. Mount once at the root. */
import { useCallback, useEffect, useState } from "react";
import Preloader from "./Preloader";
import NavPill from "./NavPill";
import Hero from "./Hero";
import Statement from "./Statement";
import WorksCarousel from "./WorksCarousel";
import Ghostwriting from "./Ghostwriting";
import About from "./About";
import SiteFooter from "./SiteFooter";
import { smoothScroll } from "../motion";

export default function Site({ skipPreloader = false }: { skipPreloader?: boolean }) {
  const [ready, setReady] = useState(skipPreloader);
  const done = useCallback(() => setReady(true), []);
  useEffect(() => smoothScroll(), []);
  return (
    <>
      {!skipPreloader && <Preloader onDone={done} />}
      <NavPill />
      <main>
        <Hero ready={ready} />
        <Statement />
        <WorksCarousel />
        <Ghostwriting />
        <About />
      </main>
      <SiteFooter />
    </>
  );
}
