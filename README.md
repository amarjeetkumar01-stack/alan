# alan

Portfolio of alan (@alannnfx): ghostwriter and building in AI.

Live: https://alann.site

## Design

Type-led and monochrome, with one blue signal colour (#5B7CFF on dark, #2F4FE0 on light). Dark by default, with a
light theme behind the half-filled disc in the top bar and the nav pill. The site follows the system setting until
a visitor picks one, then remembers it. Built from the final portfolio kit (`PORTFOLIO_PROMPT_FINAL.md`).

- Preloader: a counter from 000 to 100, once per session
- Hero: a framed top bar (name, sections, theme, let's talk), the line on the left, the bio lines and the telegram
  button on the right, and alan's photo as a halftone of dots rising out of a dot field (WebGL, background removed,
  blue eye bar). A strip of the launches he wrote for runs along the bottom
- Statement: three lines that light up word by word as you scroll
- Works: a conveyor of the 12 launches through a pillar with alan's pfp tile. Cards are grey drafts left of the
  pillar and turn into the real card as they cross it. Clicking the tile surges the conveyor
- Ghostwriting, About (the same dot portrait instead of a photo, plus kitlink), then a bone footer with the giant `alan` wordmark and an engraved crowd video

Scroll motion, each once per visit: the hero copy drifts away while the dot portrait sinks back into the grid
(scrubbed with the scroll), the works stage switches on (line, tile, stand, then the cards outward from the
centre), and lists, short copy and footer columns rise in as one wave. All of it lives in `src/motion.ts`.

The nav pill that appears after the hero is the only liquid glass on the site.

## Stack

- React 19, Vite, TypeScript
- GSAP (ScrollTrigger, SplitText) and Lenis, nothing else at runtime
- Fonts: Switzer (variable) and Departure Mono, self hosted in `public/media/fonts` with their licences

## Where things live

| Path | What |
|---|---|
| `src/content.ts` | Every string, link, work and X metric on the site |
| `src/motion.ts` | Smooth scroll, preloader, reveals, marquee, magnetic buttons, footer letters |
| `src/styles/tokens.css` | Colours, type scale, grid, easing |
| `src/styles/site.css` | All section styles |
| `src/theme.ts` | Light / dark switch and the colours the WebGL portraits use |
| `src/components/` | One file per section, plus `HalftonePortrait` (hero, works tile, About), `ThemeToggle` and `LiquidGlass` |
| `tools/` | Python scripts that rebuild the halftone texture and the static fallbacks from the cutout pfp |
| `public/media/` | Fonts, pfp files, ASCII posters and loops, footer video, logos, thumbnails |

Testimonials: add real client quotes to `ghostwriting.testimonials` in `src/content.ts`. The block stays hidden
while the list is empty.

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # type check + production build into dist/
npm run preview  # serve the build
```

Reduced motion is respected everywhere: no smooth scroll, a still conveyor (a tile click steps one card), a still
halftone frame, a still logo strip and the footer poster instead of video. Phones with little
memory or few cores get pre-rendered images of both portraits instead of WebGL.
