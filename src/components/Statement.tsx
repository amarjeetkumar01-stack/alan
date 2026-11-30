/** After "Ink Portfolio": one big statement whose words light up with scroll (opacity .14 to 1, scrubbed). */
import { useEffect, useRef } from "react";
import { statement } from "../content";
import { wordScrub, lineReveal } from "../motion";

export default function Statement() {
  const p = useRef<HTMLParagraphElement>(null), proof = useRef<HTMLParagraphElement>(null);
  useEffect(() => { const a = wordScrub(p.current!), b = lineReveal(proof.current!); return () => { a(); b(); }; }, []);
  return (
    <section className="statement grid" aria-label={statement.label}>
      <span className="meta">{statement.label}</span>
      <p ref={p} className="statement__text">{statement.lines.map((l, i) => <span key={i}>{l}<br /></span>)}</p>
      <p ref={proof} className="statement__proof">{statement.proof}</p>
    </section>
  );
}
