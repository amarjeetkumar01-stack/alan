import AsciiFooter from "./AsciiFooter";
import LiquidGlass from "./LiquidGlass";
import TornReveal from "./TornReveal";
import { nightLayer } from "../lib/tearLayers";
import { contact, profile } from "../content";
import { scrollToTarget } from "../lib/motion";
import type { Theme, ThemeColors } from "../lib/theme";

export default function Footer({ theme, colors }: { theme: Theme; colors: ThemeColors }) {
  const t = theme === "dark" ? "dark" : "light";
  return (
    <footer id="contact" className="footer" aria-labelledby="contact-title">
      <div className="container foot-top">
        <div>
          <p className="label" data-reveal="fade" data-thread-anchor><i className="pulse-dot" aria-hidden="true" /> Contact</p>
          <h2 id="contact-title" className="section-title" data-reveal="heading">
            {contact.title[0]}<br /><span className="hl">{contact.title[1]}</span>
          </h2>
        </div>
        <div className="foot-cta" data-reveal="fade">
          <p className="section-intro">{contact.body}</p>
          <div className="hero-ctas">
            <LiquidGlass as="a" href={contact.cta.href} target="_blank" rel="noopener noreferrer" className="btn-pill btn-glass-strong" radius={999} bezel={16} refraction={36} tint="var(--glass-tint-strong)">
              {contact.cta.label} <span aria-hidden="true">↗</span>
            </LiquidGlass>
            <a className="btn-pill btn-ghost-line" href={contact.secondary.href} target="_blank" rel="noopener noreferrer">{contact.secondary.label}</a>
          </div>
        </div>
      </div>

      <div className="foot-stage">
      <AsciiFooter
        className="foot-ascii"
        fg={colors.ink} bg={colors.paper} accent={colors.accent} mute={colors.mute}
        poster={`/media/ascii/ascii-footer-poster-${t}-1920.png`}
        fallback={{ mp4: `/media/ascii/ascii-footer-loop-${t}-1920.mp4`, webm: `/media/ascii/ascii-footer-loop-${t}-1920.webm` }}
      />
        <TornReveal className="tear-layer" draw={nightLayer} />
      </div>

      <div className="foot-bottom">
        <span className="label">© {new Date().getFullYear()} Alan</span>
        <span className="label foot-role">{profile.role}</span>
        <nav className="foot-links" aria-label="Elsewhere">
          <a className="label" href={profile.links.x} target="_blank" rel="noopener noreferrer">X {profile.handle}</a>
          <a className="label" href={profile.links.telegramChannel} target="_blank" rel="noopener noreferrer">Telegram channel</a>
          <a className="label" href={profile.links.telegram} target="_blank" rel="noopener noreferrer">Telegram @Alan_Earn</a>
        </nav>
        <a className="label foot-top-link" href="#home" onClick={(e) => { e.preventDefault(); scrollToTarget(0, { duration: 1.6 }); }}>
          Back to top <span aria-hidden="true">↑</span>
        </a>
      </div>
    </footer>
  );
}
