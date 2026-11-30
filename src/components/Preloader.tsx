/** Preloader: big tabular counter bottom-left, mono meta top row, 2px bone bar along the bottom. Once per session. */
import { useEffect, useRef } from "react";
import { preloader as copy, profile } from "../content";
import { preloader } from "../motion";

export default function Preloader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => preloader(root.current!, onDone), [onDone]);
  return (
    <div ref={root} className="pre" aria-hidden="true">
      <div className="pre__meta meta"><span>{copy.word}</span><span>{profile.handle}</span><span>{copy.note}</span></div>
      <div className="pre__count" data-count>000</div>
      <div className="pre__bar" data-bar />
    </div>
  );
}
