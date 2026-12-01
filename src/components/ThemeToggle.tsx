/** Light / dark switch: a half-filled disc that turns over. Used in the hero bar and the nav pill. */
import { setTheme, useTheme } from "../theme";

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const t = useTheme();
  const next = t === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className={`theme-toggle ${className}`}
      aria-label={`switch to ${next} theme`}
      aria-pressed={t === "light"}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setTheme(next, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }}
    >
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
        <circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 1.75a8.25 8.25 0 0 1 0 16.5Z" fill="currentColor" />
      </svg>
    </button>
  );
}
