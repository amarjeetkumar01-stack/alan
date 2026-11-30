# alan

Portfolio of alan (@alannnfx): ghostwriter and building in AI.

Live: https://alann.site

## Design

Dark, type-led and monochrome, with one blue signal colour (#5B7CFF). Built from the final portfolio kit
(`PORTFOLIO_PROMPT_FINAL.md`).

- Preloader: a counter from 000 to 100, once per session
- Hero: a giant `alan` marquee behind the live ASCII portrait (WebGL, bone glyphs, blue eye bar), corner grid text
- Statement: three lines that light up word by word as you scroll
- Works: a conveyor of the 12 launches through a pillar with alan's pfp tile. Cards are grey drafts left of the
  pillar and turn into the real card as they cross it. Clicking the tile surges the conveyor
- Ghostwriting, About (with kitlink), then a bone footer with the giant `alan` wordmark and an engraved crowd video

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
| `src/components/` | One file per section, plus `AsciiPortrait` and `LiquidGlass` |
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

Reduced motion is respected everywhere: no smooth scroll, a still conveyor (a tile click steps one card), the
ASCII poster and the footer poster instead of video.
