/** Ghostwriting: big two-line title, two lead lines, an aside, then two ruled lists. No cards, no chips, no icons. */
import { useEffect, useRef } from "react";
import { ghostwriting as g } from "../content";
import { lineReveal, rise } from "../motion";

export default function Ghostwriting() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const r = root.current!;
    const c = [...r.querySelectorAll<HTMLElement>("[data-reveal]")].map((e) => lineReveal(e));
    // each ruled list enters as one wave; the second list waits for its own scroll position
    r.querySelectorAll<HTMLElement>(".gw__writes ul, .gw__how ol").forEach((list) => c.push(rise(list.children, { trigger: list })));
    return () => c.forEach((f) => f());
  }, []);
  return (
    <section ref={root} className="gw" id="ghostwriting">
      <div className="shead shead--wide grid"><span className="meta">{g.label}</span><h2 data-reveal>{g.title[0]}<br />{g.title[1]}</h2></div>
      <div className="gw__intro grid">
        {g.body.map((b) => <p key={b} data-reveal>{b}</p>)}
        <p className="gw__aside" data-reveal>{g.privacy}<br />{g.feedback}</p>
      </div>
      <div className="gw__cols grid">
        <div className="gw__writes"><span className="meta">{g.writesLabel}</span><ul>{g.writes.map((w) => <li key={w}>{w}</li>)}</ul></div>
        <div className="gw__how"><span className="meta">{g.howLabel}</span><ol>{g.how.map((h) => <li key={h.n}><span className="meta">{h.n}</span><strong>{h.title}</strong><span>{h.text}</span></li>)}</ol></div>
        {g.testimonials.length > 0 && (
          <div className="gw__quotes">{g.testimonials.map((t) => <figure key={t.quote}><blockquote>{t.quote}</blockquote><figcaption className="meta">{t.name}, {t.role}</figcaption></figure>)}</div>
        )}
      </div>
    </section>
  );
}
