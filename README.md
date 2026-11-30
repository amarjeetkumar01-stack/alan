# Alan

Portfolio of Alan (@alannnfx): AI creator and ghostwriter. I write, launch and explain AI products on X.

Live: https://alann.site

## Design

Paper, ink and one signal colour (orange). Editorial and calm, with three moments that share one visual language:

- a live ASCII portrait in the hero (WebGL, decode intro, cursor lens, dissolves on scroll)
- a work stream for the 12 launches: drafts flow in on 3D lanes into a glass node with the portrait. Click the
  node and the launches burst out of it along the lanes, then flow. Scrolling speeds it up, hover pauses a lane,
  a click on a launch expands it into the full project card
- ASCII 3D objects and an ASCII "ALAN" wordmark in the footer

A thread line runs down the page through every section label and into the work node, drawing itself as you scroll.
With a mouse, the cursor tears the paper: in the hero it reveals the real photo under the ASCII portrait, in the
footer a night sky. The tears grow while you hold still and heal behind you.

Liquid glass (real SVG refraction in Chromium, blur fallback in Safari and Firefox) is the material for the nav,
the hero chip, primary buttons, the work node and the tool chips. A glass capsule bends real 3D type in the
Ghostwriter / AI creator opener. Light and dark themes both work, including the ASCII canvases.

## Stack

- React 18 + Vite + TypeScript
- GSAP (ScrollTrigger, SplitText) and Lenis on one clock for all motion
- three.js, React Three Fiber and drei, lazy loaded for the glass lens section only
- Tailwind CSS 3 with the design tokens in `src/styles/tokens.css`
- Fonts: Geist, Geist Mono (variable) and Instrument Serif italic, self hosted in `public/fonts`

## Where things live

| Path | What |
|---|---|
| `src/content.ts` | All copy and data: profile, works, earlier work, experience, services, tools, contact |
| `src/styles/tokens.css` | Colours, type scale, radii, eases, glass, dark theme |
| `src/lib/motion.ts` | Lenis setup, smooth anchor scroll, section reveals |
| `src/components/` | Sections and the kit components (AsciiPortrait, AsciiFooter, LiquidGlass, GlassLens3D), Works (stream and detail), Thread |
| `public/media/` | Portrait, ASCII posters and loops, work screenshots, logos |

To add testimonials, fill `experience[0].testimonials` in `src/content.ts` with real quotes only. The block stays
hidden while the list is empty.

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # type check + production build into dist/
npm run preview  # serve the build
```

Reduced motion is respected everywhere: no smooth scroll, no pins, no thread, posters instead of canvases, and the
work stream becomes a plain grid.
