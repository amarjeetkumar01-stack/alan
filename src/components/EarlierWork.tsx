import LiquidGlass from "./LiquidGlass";
import { earlierWorks } from "../content";

/** Older AI work kept from the previous site, as small glass logo chips linking to the X posts. */
export default function EarlierWork() {
  return (
    <section className="earlier" aria-labelledby="earlier-title">
      <div className="container earlier-inner">
        <h3 id="earlier-title" className="label" data-reveal="fade">Earlier work</h3>
        <ul className="earlier-list" data-reveal="fade">
          {earlierWorks.map((w) => (
            <li key={w.name}>
              {w.more ? (
                <LiquidGlass className="earlier-chip earlier-chip-multi" radius={999} bezel={12} refraction={28} interactive={false}>
                  <img src={w.logo} alt="" width={22} height={22} loading="lazy" />
                  <span>{w.name}</span>
                  <span className="earlier-posts label">
                    Post{" "}
                    {[w.post, ...w.more].map((href, i) => (
                      <span key={href}>
                        {i > 0 && <span aria-hidden="true"> · </span>}
                        <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${w.name} post ${i + 1} on X`}>{i + 1}</a>
                      </span>
                    ))}
                  </span>
                </LiquidGlass>
              ) : (
                <LiquidGlass as="a" href={w.post} target="_blank" rel="noopener noreferrer" className="earlier-chip" radius={999} bezel={12} refraction={28}
                  aria-label={`${w.name} post on X`}>
                  <img src={w.logo} alt="" width={22} height={22} loading="lazy" />
                  <span>{w.name}</span>
                  <span aria-hidden="true">↗</span>
                </LiquidGlass>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
