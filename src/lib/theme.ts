import { useCallback, useLayoutEffect, useState } from "react";

export type Theme = "light" | "dark";

/** Colours the canvases need, read from the CSS tokens so light and dark stay in one place (tokens.css). */
export type ThemeColors = { paper: string; ink: string; accent: string; mute: string; dust: string };

const FALLBACK: Record<Theme, ThemeColors> = {
  light: { paper: "#EFEDE8", ink: "#0D0D0F", accent: "#FF4F1A", mute: "#B4B0A7", dust: "#A8A49B" },
  dark: { paper: "#0B0B0C", ink: "#EFEDE8", accent: "#FF4F1A", mute: "#3B3A37", dust: "#4F4D48" },
};

function readColors(theme: Theme): ThemeColors {
  if (typeof document === "undefined") return FALLBACK[theme];
  const cs = getComputedStyle(document.documentElement);
  const get = (name: string, fb: string) => {
    const v = cs.getPropertyValue(name).trim();
    return /^#[0-9a-f]{6}$/i.test(v) ? v : fb;
  };
  const fb = FALLBACK[theme];
  return {
    paper: get("--paper", fb.paper),
    ink: get("--ink", fb.ink),
    accent: get("--accent", fb.accent),
    mute: get("--ascii-mute", fb.mute),
    dust: get("--ascii-dust", fb.dust),
  };
}

function initialTheme(): Theme {
  if (typeof document === "undefined") return "light";
  const set = document.documentElement.dataset.theme;
  return set === "dark" ? "dark" : "light";
}

const THEME_COLOR: Record<Theme, string> = { light: "#EFEDE8", dark: "#0B0B0C" };

/** Theme state: index.html applies the saved or system theme before paint, this keeps it in sync. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [colors, setColors] = useState<ThemeColors>(() => readColors(initialTheme()));

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", THEME_COLOR[theme]));
    setColors(readColors(theme));
  }, [theme]);

  const toggle = useCallback(() => {
    setTheme((t) => {
      const next = t === "dark" ? "light" : "dark";
      try { localStorage.setItem("alan:theme", next); } catch { /* private mode */ }
      return next;
    });
  }, []);

  return { theme, colors, toggle };
}
