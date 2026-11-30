import { useEffect, useRef, useState } from "react";
import { ScrollTrigger, gsap } from "../lib/motion";
import { useMedia } from "../lib/useMedia";

/**
 * The thread: one line that runs down the page in the left gutter, past every section label, and turns in to the
 * works node and out again under its beam (the scroll line from the "Conduit" reference). It draws itself as you
 * scroll, with a small glowing capsule riding its tip; section dots light up as the tip passes them.
 * Desktop only (900 px and up), off with reduced motion. Rebuilt on every ScrollTrigger refresh, so pins count.
 */

type Pt = { x: number; y: number; len: number };

export default function Thread({ reduced }: { reduced: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const base = useRef<SVGPathElement>(null);
  const draw = useRef<SVGPathElement>(null);
  const head = useRef<SVGRectElement>(null);
  const wide = useMedia("(min-width: 900px)");
  const [dots, setDots] = useState<{ x: number; y: number; len: number }[]>([]);

  useEffect(() => {
    if (reduced || !wide) return;
    const el = svg.current!, b = base.current!, d = draw.current!, h = head.current!;
    let samples: Pt[] = [], total = 1, cur = 0, raf = 0;
    let dotLens: number[] = [];
    let dotEls: SVGCircleElement[] = [];

    const build = () => {
      const site = el.parentElement!;
      const sy = window.scrollY;
      const W = document.documentElement.clientWidth, H = site.scrollHeight;
      el.setAttribute("viewBox", `0 0 ${W} ${H}`);
      el.style.height = `${H}px`;
      const container = document.querySelector<HTMLElement>(".works-index") ?? document.querySelector<HTMLElement>(".container");
      const stage = document.querySelector<HTMLElement>("[data-thread-node]");
      const anchors = [...document.querySelectorAll<HTMLElement>("[data-thread-anchor]")];
      if (!container || anchors.length < 2) return;
      const cr = container.getBoundingClientRect();
      const pl = parseFloat(getComputedStyle(container).paddingLeft) || 32;
      const X = Math.round(cr.left + pl * 0.45);
      const ys = anchors.map((a) => { const r = a.getBoundingClientRect(); return Math.round(r.top + sy + r.height / 2); });
      const r = 36;
      let p = `M ${X} ${ys[0]}`;
      const marks: number[] = [ys[0]];
      let routedStage = false;
      for (let i = 1; i < ys.length; i++) {
        const y = ys[i];
        if (stage && !routedStage) {
          const s = stage.getBoundingClientRect();
          const top = s.top + sy, bottom = s.bottom + sy, cx = s.left + s.width / 2;
          const nodeTop = top + s.height / 2 - 58;
          if (y > bottom) {
            // turn in to the node, hide behind it and the beam, come back out at the stage bottom
            const t1 = top - 40, t2 = bottom + 18;
            p += ` L ${X} ${t1 - r} Q ${X} ${t1} ${X + r} ${t1} L ${cx - r} ${t1} Q ${cx} ${t1} ${cx} ${t1 + r} L ${cx} ${nodeTop}`;
            p += ` M ${cx} ${bottom} L ${cx} ${t2 - r} Q ${cx} ${t2} ${cx - r} ${t2} L ${X + r} ${t2} Q ${X} ${t2} ${X} ${t2 + r}`;
            routedStage = true;
          }
        }
        p += ` L ${X} ${y}`;
        marks.push(y);
      }
      b.setAttribute("d", p);
      d.setAttribute("d", p);
      total = d.getTotalLength();
      d.style.strokeDasharray = `${total} ${total}`;
      samples = [];
      for (let l = 0; l <= total; l += 6) { const q = d.getPointAtLength(l); samples.push({ x: q.x, y: q.y, len: l }); }
      // length at which the line reaches each section dot
      dotLens = marks.map((my) => samples.find((s) => Math.abs(s.x - X) < 0.5 && Math.abs(s.y - my) < 4)?.len ?? total);
      setDots(marks.map((my, i) => ({ x: X, y: my, len: dotLens[i] })));
      update(true);
    };

    // the tip sits 62 % down the viewport; across the turns it glides because cur eases toward the target
    const targetLen = () => {
      const y = window.scrollY + window.innerHeight * 0.62;
      let lo = 0;
      for (let i = 0; i < samples.length; i++) { if (samples[i].y <= y) lo = i; else if (Math.abs(samples[i].x - samples[0].x) < 0.5) break; }
      return samples[lo]?.len ?? 0;
    };
    const place = (len: number) => {
      d.style.strokeDashoffset = String(total - len);
      const a = d.getPointAtLength(Math.max(0, len - 2)), z = d.getPointAtLength(Math.min(total, len + 2));
      const ang = (Math.atan2(z.y - a.y, z.x - a.x) * 180) / Math.PI - 90;
      const pt = d.getPointAtLength(len);
      h.setAttribute("transform", `translate(${pt.x} ${pt.y}) rotate(${ang})`);
      h.style.opacity = len > 4 && len < total - 2 ? "1" : "0";
      if (!dotEls.length) dotEls = [...el.querySelectorAll<SVGCircleElement>(".thread-dot")];
      dotEls.forEach((c, i) => c.classList.toggle("is-lit", len >= (dotLens[i] ?? total) - 1));
    };
    const update = (snap = false) => {
      const t = targetLen();
      cur = snap ? t : cur + (t - cur) * 0.14;
      place(cur);
    };
    const loop = () => { update(); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);

    const onRefresh = () => { dotEls = []; build(); };
    ScrollTrigger.addEventListener("refresh", onRefresh);
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    fonts?.ready.then(() => gsap.delayedCall(0.1, build));
    build();
    return () => { cancelAnimationFrame(raf); ScrollTrigger.removeEventListener("refresh", onRefresh); };
  }, [reduced, wide]);

  if (reduced || !wide) return null;
  return (
    <svg ref={svg} className="thread" aria-hidden="true" preserveAspectRatio="none">
      <path ref={base} className="thread-base" />
      <path ref={draw} className="thread-draw" />
      {dots.map((p, i) => <circle key={i} className="thread-dot" cx={p.x} cy={p.y} r={4.5} />)}
      <rect ref={head} className="thread-head" x={-4} y={-13} width={8} height={26} rx={4} />
    </svg>
  );
}
