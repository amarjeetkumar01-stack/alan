/**
 * Halftone portrait on a dot field (hero). One WebGL quad draws the whole field:
 *  - a square grid of faint dots over the full canvas, a few of them brighter and slowly twinkling;
 *  - Alan's cutout photo placed by `place()`: inside the cutout every grid dot grows with the photo's tone, outside it
 *    nothing changes, so the photo background is gone and the figure is made of the same dots as the field;
 *  - the eye bar from his X avatar as full dots in the signal blue;
 *  - the top of the figure fades back into the grid; dots swell a little under the cursor (fine pointers only).
 * Dark theme: light dots, size follows brightness. Light theme: dark dots, size follows darkness (a print).
 * Intro: dots grow in row by row from the bottom over 1.6 s once `intro` is true.
 * Reduced motion: one still frame, redrawn on resize and theme change. No WebGL, a low-end device, or a slow first
 * 90 frames: a static image of the same portrait (pre-rendered per theme, the inactive one hidden by CSS).
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { palette, useTheme } from "../theme";

export type Place = (w: number, h: number) => { x: number; y: number; size: number };

type Props = {
  src?: string;
  place: Place;
  cell?: number | ((w: number) => number);
  eyeBar?: [number, number, number, number] | null;
  intro?: boolean;
  /** where the top of the figure fades into the grid, in image height (start, end). Smaller tiles fade less. */
  fade?: [number, number];
  /** hide from assistive tech when a parent already names it (the works tile button) */
  decorative?: boolean;
  /** 0..1, read every frame: dots sink back into the grid from the top (hero, scrubbed by scroll) */
  exit?: { current: number };
  className?: string;
  style?: CSSProperties;
};

const VERT = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}`;

const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D uTone;
uniform vec2 uGrid, uMouse;
uniform vec4 uRect, uBar;
uniform float uTime, uReveal, uAA, uMouseAmt, uAspect, uInvert;
uniform vec2 uFade;
uniform float uExit;
uniform vec3 uFg, uDot, uAcc;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 tone(vec2 iu){ if(any(lessThan(iu,vec2(0.)))||any(greaterThan(iu,vec2(1.))))return vec2(0.); return texture2D(uTone,iu).rg; }
void main(){
  vec2 g=v*uGrid, cell=floor(g), loc=fract(g)-.5, c=(cell+.5)/uGrid;
  float hc=h1(cell), t=uTime;
  vec2 iu=(c-uRect.xy)/uRect.zw;
  iu+=vec2(.0028*sin(iu.y*9.+t*.8)+.0012*sin((iu.x+iu.y)*13.-t*1.1),.0018*cos(iu.x*7.+t*.7));
  vec2 d=c-uMouse; d.x*=uAspect; float lens=uMouseAmt*smoothstep(.15,.02,length(d));
  vec2 hs=.25/(uGrid*uRect.zw);
  vec2 s=(tone(iu+vec2(-hs.x,-hs.y))+tone(iu+vec2(hs.x,-hs.y))+tone(iu+vec2(-hs.x,hs.y))+tone(iu+vec2(hs.x,hs.y)))*.25;
  float m=smoothstep(.3,.7,s.g);
  float tn=mix(s.r,1.-s.r,uInvert);
  float fade=smoothstep(uFade.x,uFade.y,iu.y);
  float r=mix(.105,mix(.48,.43,uInvert),pow(tn,.85))*m*fade;
  r*=1.+.3*lens;
  vec3 col=uFg;
  if(uBar.z>0.&&m>.5&&iu.x>uBar.x&&iu.x<uBar.x+uBar.z&&iu.y>uBar.y&&iu.y<uBar.y+uBar.w){r=.45*fade;col=uAcc;}
  float te=c.y*.6+hc*.15;
  r*=1.-smoothstep(te,te+.25,uExit*1.02);
  float th=(1.-c.y)*.82+hc*.18;
  r*=smoothstep(th,th+.1,uReveal*1.12);
  float spark=step(.985,h1(cell+3.17));
  float tw=spark*(.55+.45*sin(t*1.1+hc*40.));
  float rg=.085+.055*tw; vec3 gc=mix(uDot,uFg,.6*tw);
  float dl=length(loc);
  float aP=smoothstep(r+uAA,r-uAA,dl), aG=smoothstep(rg+uAA,rg-uAA,dl);
  bool fig=r>rg;
  float a=fig?aP:aG; vec3 o=fig?col:gc;
  gl_FragColor=vec4(o*a,a);
}`;

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

function lowEnd() {
  if (typeof navigator === "undefined") return false;
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return !!n.connection?.saveData || (n.deviceMemory ?? 8) <= 2 || (n.hardwareConcurrency ?? 8) <= 2;
}

export default function HalftonePortrait({ src = "/media/pfp/pfp-halftone-512.png", place, cell = 9, eyeBar = null, intro = true, fade = [0.04, 0.34], decorative = false, exit, className, style }: Props) {
  const wrap = useRef<HTMLDivElement>(null), cvs = useRef<HTMLCanvasElement>(null);
  const theme = useTheme();
  const [mode, setMode] = useState<"live" | "poster">(() => {
    if (typeof window === "undefined" || lowEnd()) return "poster";
    try { return document.createElement("canvas").getContext("webgl") ? "live" : "poster"; } catch { return "poster"; }
  });
  const live = useRef({ intro, theme, place, exit, redraw: () => {} });
  live.current.intro = intro; live.current.theme = theme; live.current.place = place; live.current.exit = exit;

  useEffect(() => { live.current.redraw(); }, [theme, intro]);

  useEffect(() => {
    if (mode !== "live") return;
    const el = wrap.current!, canvas = cvs.current!;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) { setMode("poster"); return; }
    const sh = (type: number, code: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, code); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader"); return s; };
    const prog = gl.createProgram()!;
    try { gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); }
    catch { setMode("poster"); return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const ap = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(U("uTone"), 0); gl.uniform4fv(U("uBar"), eyeBar ?? [0, 0, 0, 0]); gl.uniform2f(U("uFade"), fade[0], fade[1]);
    const uGrid = U("uGrid"), uRect = U("uRect"), uTime = U("uTime"), uReveal = U("uReveal"), uAA = U("uAA"), uMouse = U("uMouse"),
      uMouseAmt = U("uMouseAmt"), uAspect = U("uAspect"), uInvert = U("uInvert"), uFg = U("uFg"), uDot = U("uDot"), uAcc = U("uAcc"), uExit = U("uExit");

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    let disposed = false, ready = false, raf = 0, visible = true, introStart = -1, frames = 0, slow = 0, last = performance.now();
    let W = 0, H = 0, cols = 1, rows = 1, cpx = 9;
    const m = { x: .5, y: .5, tx: .5, ty: .5, amt: 0, tamt: 0 };

    const layout = () => {
      const r = el.getBoundingClientRect(); W = r.width; H = r.height;
      cpx = typeof cell === "function" ? cell(W) : cell;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      cols = Math.ceil(W / cpx) + 1; rows = Math.ceil(H / cpx) + 1;
      const cw = cols * cpx, chh = rows * cpx;
      canvas.style.width = `${cw}px`; canvas.style.height = `${chh}px`;
      canvas.style.left = `${(W - cw) / 2}px`; canvas.style.top = "0px";
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(chh * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uGrid, cols, rows); gl.uniform1f(uAA, 0.9 / (cpx * dpr)); gl.uniform1f(uAspect, cw / chh);
      const p = live.current.place(W, H), ox = (cw - W) / 2;
      gl.uniform4f(uRect, (p.x + ox) / cw, p.y / chh, p.size / cw, p.size / chh);
    };

    const draw = (now: number) => {
      if (live.current.intro && introStart < 0) introStart = now;
      const reveal = still ? (live.current.intro ? 1 : 0) : introStart < 0 ? 0 : 1 - Math.pow(2, -10 * Math.min(1, (now - introStart) / 1600));
      m.x += (m.tx - m.x) * 0.12; m.y += (m.ty - m.y) * 0.12; m.amt += (m.tamt - m.amt) * 0.08;
      const pal = palette[live.current.theme];
      gl.uniform3fv(uFg, rgb(pal.fg)); gl.uniform3fv(uDot, rgb(pal.dot)); gl.uniform3fv(uAcc, rgb(pal.signal));
      gl.uniform1f(uInvert, live.current.theme === "light" ? 1 : 0);
      gl.uniform1f(uTime, still ? 0 : now / 1000); gl.uniform1f(uReveal, reveal); gl.uniform1f(uExit, live.current.exit?.current ?? 0);
      gl.uniform2f(uMouse, m.x, m.y); gl.uniform1f(uMouseAmt, still ? 0 : m.amt);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const loop = (now: number) => {
      if (disposed) return;
      raf = requestAnimationFrame(loop);
      if (!visible || !ready) return;
      draw(now);
      const dt = now - last; last = now;
      if (frames < 90) { frames++; if (dt > 45) slow++; if (frames === 90 && slow > 45) setMode("poster"); }
    };
    live.current.redraw = () => { if (ready && still) draw(performance.now()); };

    const img = new Image(); img.src = src;
    img.onload = () => {
      if (disposed) return;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      layout(); ready = true;
      if (still) draw(performance.now()); else raf = requestAnimationFrame(loop);
    };
    img.onerror = () => setMode("poster");

    const onMove = (e: PointerEvent) => {
      if (!fine || e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      m.tx = (e.clientX - r.left) / r.width; m.ty = (e.clientY - r.top) / r.height;
      m.tamt = m.tx > 0 && m.tx < 1 && m.ty > 0 && m.ty < 1 ? 1 : 0;
    };
    const onLeave = () => { m.tamt = 0; };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting && !document.hidden; last = performance.now(); });
    io.observe(el);
    let rt = 0; const ro = new ResizeObserver(() => { clearTimeout(rt); rt = window.setTimeout(() => { if (!ready) return; layout(); if (still) draw(performance.now()); }, 100); });
    ro.observe(el);
    const lost = (e: Event) => { e.preventDefault(); setMode("poster"); };
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      disposed = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); clearTimeout(rt);
      window.removeEventListener("pointermove", onMove); document.documentElement.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("webglcontextlost", lost); live.current.redraw = () => {};
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, src, fade[0], fade[1], ...(eyeBar ?? [0, 0, 0, 0])]);

  return (
    <div ref={wrap} className={className} data-halftone={mode}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": "Portrait of Alan drawn in dots" })}
      style={{ position: "absolute", overflow: "hidden", ...style }}>
      {mode === "live" && <canvas ref={cvs} style={{ position: "absolute", display: "block" }} />}
      {/* placed by CSS (container units, mirroring place()) so it paints on first render and can be the LCP image */}
      {mode === "poster" && (["dark", "light"] as const).map((t) => (
        <img key={t} className={`ht-poster ht-poster--${t}`} src={`/media/pfp/pfp-halftone-${t}.webp`} alt="" width={1008} height={1008} decoding="async"
          loading={t === theme ? "eager" : "lazy"} fetchPriority={t === theme ? "high" : "low"} />
      ))}
    </div>
  );
}
