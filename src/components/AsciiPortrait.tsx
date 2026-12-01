/**
 * AsciiPortrait: Alan's pfp drawn as live ASCII in WebGL (one full-screen quad, one draw call per frame).
 *
 * Motion (all subtle, all in the shader):
 *  - Intro decode: rows resolve top to bottom with a short scramble front (1.6 s, expo out). Starts when `intro` is true.
 *  - Breathing: low-frequency warp of the sample uv (max 0.25 % of the image) + 0.8 % scale breath, 7 s period.
 *  - Flicker: about 2 % of inked cells step one glyph darker, re-rolled 1.5x per second.
 *  - Eye bar: the redaction bar is a solid accent block. Every 3 to 5 s it glitches sideways by 1 to 3 cells for 120 ms.
 *  - Cursor lens: within `lensRadius` the image is magnified 1.22x, glyphs get 2 steps denser and a thin accent ring
 *    follows the pointer (eased 0.12 per frame). Touch devices: the lens wanders on a slow Lissajous path at 60 %.
 *  - Dust: a few faint dots in the empty paper drift and blink.
 *  - `dissolve` (0..1, drive it from ScrollTrigger): cells drop out in a random order as the hero scrolls away.
 *
 * Pass bg="transparent" to draw only the glyphs (premultiplied alpha) so type behind the portrait shows through.
 * Colours (fg, accent, mute) can change at any time, e.g. on a theme switch; they are uploaded every frame.
 * Fallbacks: prefers-reduced-motion -> static poster PNG (or `posterMask`, painted in fg). No WebGL, low-end device, Save-Data, slow first 90 frames
 * or context loss -> pre-rendered loop video. Pauses off screen and when the tab is hidden.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";

/** Base rule so the component is positioned without overriding your className (also add it to globals.css). */
function ensureBaseStyle() {
  if (typeof document === "undefined" || document.getElementById("alan-ui-base")) return;
  const s = document.createElement("style"); s.id = "alan-ui-base";
  s.textContent = ":where([data-ascii-mode],[data-liquid-glass]){position:relative}:where([data-liquid-glass]){isolation:isolate}";
  document.head.appendChild(s);
}

export type AsciiPortraitProps = {
  /** Alpha mask (pfp-mask-512.png). With bg="transparent" the silhouette is filled with maskFill. */
  mask?: string; maskFill?: string;
  /** Density map (white = full ink). Built by tools/make_density_map.py. */
  src?: string;
  fg?: string; bg?: string; accent?: string; mute?: string;
  /** Cell width in CSS px. Height = width * 1.875. 8 to 10 on desktop. */
  cellWidth?: number;
  /** Eye bar rect in image uv [x, y, w, h]. Pass null to disable. */
  eyeBar?: [number, number, number, number] | null;
  /** Part of the image to show, image uv [x, y, w, h]. Default trims the empty paper above the hair. */
  crop?: [number, number, number, number];
  fit?: "contain" | "cover";
  /** Lens radius as a fraction of the box height. 0 disables the lens. */
  lensRadius?: number;
  /** Start the decode intro (e.g. after the preloader). */
  intro?: boolean;
  /** 0..1, cells drop out as it rises. */
  dissolve?: number;
  ramp?: string;
  fontFamily?: string; fontWeight?: number;
  poster?: string;
  /** Alpha-only poster painted in `fg` through a CSS mask, so the fallback follows the theme. Also skips the video. */
  posterMask?: string;
  fallback?: { mp4: string; webm?: string };
  forceMode?: "live" | "video" | "poster";
  className?: string; style?: CSSProperties;
  onReady?: () => void;
};

const RAMP = ` .,:;_~^!"\\+*jJ}unIkwOZm%&BWM$@`;

const VERT = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}`;

const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D uImg, uAtlas, uMask; uniform float uHasMask;
uniform vec2 uGrid; uniform float uCount, uTime, uReveal, uDissolve, uAspect, uRadius, uMouseAmt, uBarOff;
uniform vec4 uMap, uBar; uniform vec2 uMouse;
uniform vec3 uFg, uBg, uAcc, uMute; uniform float uClear;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float dens(vec2 b){ vec2 uv=uMap.xy+b*uMap.zw; if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return 0.; return texture2D(uImg,uv).r; }
void main(){
  vec2 g=v*uGrid, cell=floor(g), loc=fract(g), cs=1./uGrid, c=(cell+.5)*cs;
  float t=uTime, hc=h1(cell), hc2=h1(cell+17.3);
  // cursor lens
  vec2 d=c-uMouse; d.x*=uAspect; float r=length(d);
  float lens=uMouseAmt*smoothstep(uRadius,uRadius*.15,r);
  float ring=uMouseAmt*smoothstep(.012,.0,abs(r-uRadius*.82));
  // breathing warp + scale
  float s=1.+.008*sin(t*.9);
  vec2 b=(c-.5)/s+.5;
  b+=vec2(.0025*sin(b.y*10.+t*.9)+.0012*sin((b.x+b.y)*14.-t*1.3),.002*cos(b.x*8.+t*.8));
  b=mix(b,uMouse+(b-uMouse)/1.22,lens);
  // 2x2 supersample per cell
  float sum=0.,mx=0.;
  for(int j=0;j<2;j++)for(int i=0;i<2;i++){float x=dens(b+(vec2(float(i),float(j))-.5)*cs*.5);sum+=x;mx=max(mx,x);}
  float val=.7*sum*.25+.3*mx;
  float idx=floor(val*(uCount-1.)+.5);
  if(val>.06&&h1(cell+floor(t*1.5))<.02)idx+=1.;
  idx+=floor(lens*2.+.5)*step(.04,val);
  vec3 col=uFg; float a;
  // dust in empty paper
  bool dust=val<.02&&fract(hc2+t*.03)<.004;
  if(dust){idx=1.;col=uMute;}
  // reveal: rows decode top to bottom with a scramble front
  float th=c.y*.85+hc*.15, front=uReveal*1.12;
  if(front<th){idx=0.;}
  else if(front<th+.07&&val>.02){idx=floor(h1(cell+floor(t*24.))*(uCount-1.));col=mix(uFg,uAcc,.35);}
  // scroll dissolve
  if(hc2<uDissolve)idx=0.;
  idx=clamp(idx,0.,uCount-1.);
  a=texture2D(uAtlas,vec2((idx+loc.x)/uCount,loc.y)).a;
  // eye bar: solid accent block in image space
  vec2 iu=uMap.xy+b*uMap.zw;
  if(uBar.z>0.&&front>=th&&hc2>=uDissolve&&iu.x>uBar.x+uBarOff&&iu.x<uBar.x+uBar.z+uBarOff&&iu.y>uBar.y&&iu.y<uBar.y+uBar.w){
    a=step(.03,loc.x)*step(loc.x,.97); col=uAcc; }
  col=mix(col,uAcc,ring*.9*step(.02,a));
  if(uClear>.5){
    // Opaque silhouette from the cutout alpha so type behind the portrait is hidden by the head, like a photo cutout
    float m=uHasMask>.5?smoothstep(.35,.65,texture2D(uMask,clamp(uMap.xy+((v-.5)/s+.5)*uMap.zw,0.,1.)).a)*smoothstep(th-.02,th+.04,front)*(1.-uDissolve):0.;
    gl_FragColor=vec4(col*a+uBg*m*(1.-a),a+m*(1.-a));
  } else gl_FragColor=vec4(mix(uBg,col,a),1.);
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

function atlas(ramp: string, cw: number, ch: number, font: string, weight: number) {
  const chars = Array.from(new Set(Array.from(ramp)));
  const c = document.createElement("canvas"); c.width = cw * chars.length; c.height = ch;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = `${weight} ${Math.round(ch * 0.78)}px ${font}`;
  chars.forEach((k, i) => x.fillText(k, i * cw + cw / 2, ch / 2));
  const cov = chars.map((_, i) => { const d = x.getImageData(i * cw, 0, cw, ch).data; let s = 0; for (let k = 3; k < d.length; k += 4) s += d[k]; return s; });
  const order = chars.map((_, i) => i).sort((a, b) => cov[a] - cov[b]);
  const o = document.createElement("canvas"); o.width = c.width; o.height = ch;
  const ox = o.getContext("2d")!; order.forEach((s, d) => ox.drawImage(c, s * cw, 0, cw, ch, d * cw, 0, cw, ch));
  return { canvas: o, count: chars.length };
}

const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));

export default function AsciiPortrait({
  src = "/media/pfp/pfp-density-1024.png",
  mask, maskFill = "#0B0B0A", fg = "#0D0D0F", bg = "#EFEDE8", accent = "#FF4F1A", mute = "#A8A49B",
  cellWidth = 9,
  eyeBar = [0.3625, 0.4637, 0.1288, 0.0325],
  crop = [0.04, 0.07, 0.92, 0.93],
  fit = "contain",
  lensRadius = 0.16,
  intro = true,
  dissolve = 0,
  ramp = RAMP,
  fontFamily = `"Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace`,
  fontWeight = 600,
  poster = "/media/ascii/ascii-pfp-poster-bone.webp",
  posterMask,
  fallback = { mp4: "/media/ascii/ascii-pfp-loop-800.mp4", webm: "/media/ascii/ascii-pfp-loop-800.webm" },
  forceMode, className, style, onReady,
}: AsciiPortraitProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const cvs = useRef<HTMLCanvasElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const live = useRef({ intro, dissolve, fg, accent, mute });
  // colours are read every frame, so a theme switch recolours the glyphs without rebuilding the context or replaying the intro
  Object.assign(live.current, { intro, dissolve, fg, accent, mute });
  const noVideo = !!posterMask;
  // decide before the first render: a low-end phone should never build the WebGL context it is about to drop,
  // and the fallback's poster starts loading straight away
  const [mode, setMode] = useState<"live" | "video" | "poster">(() => {
    if (forceMode) return forceMode;
    if (typeof window === "undefined") return "live";
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return "poster";
    return lowEnd() ? (noVideo ? "poster" : "video") : "live";
  });

  useEffect(() => {
    ensureBaseStyle();
    if (forceMode) return setMode(forceMode);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setMode("poster");
    if (lowEnd()) return setMode(noVideo ? "poster" : "video");
    setMode("live");
  }, [forceMode, noVideo]);

  useEffect(() => {
    if (mode !== "live") return;
    const el = wrap.current!, canvas = cvs.current!;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: bg === "transparent", premultipliedAlpha: true, powerPreference: "low-power", preserveDrawingBuffer: false }) as WebGLRenderingContext | null;
    if (!gl) { setMode("video"); return; }
    const sh = (type: number, s: string) => { const o = gl.createShader(type)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) || ""); return o; };
    let prog: WebGLProgram;
    try { prog = gl.createProgram()!; gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw 0; }
    catch { setMode("video"); return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const ap = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const tex = (unit: number) => { const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
    const imgTex = tex(0), atlasTex = tex(1), maskTex = tex(2);
    gl.uniform1i(U("uImg"), 0); gl.uniform1i(U("uAtlas"), 1); gl.uniform1i(U("uMask"), 2); gl.uniform1f(U("uHasMask"), 0);
    if (mask) { const mi = new Image(); mi.crossOrigin = "anonymous"; mi.src = mask; mi.onload = () => { if (disposed) return;
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, maskTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mi);
      gl.useProgram(prog); gl.uniform1f(U("uHasMask"), 1); }; }
    gl.uniform3fv(U("uBg"), rgb(bg === "transparent" ? maskFill : bg)); gl.uniform1f(U("uClear"), bg === "transparent" ? 1 : 0);
    const uFg = U("uFg"), uAcc = U("uAcc"), uMute = U("uMute");
    gl.uniform4fv(U("uBar"), eyeBar ?? [0, 0, 0, 0]);
    const uGrid = U("uGrid"), uCount = U("uCount"), uTime = U("uTime"), uReveal = U("uReveal"), uDissolve = U("uDissolve"),
      uAspect = U("uAspect"), uRadius = U("uRadius"), uMouse = U("uMouse"), uMouseAmt = U("uMouseAmt"), uBarOff = U("uBarOff"), uMap = U("uMap");
    gl.uniform1f(uRadius, lensRadius);

    let disposed = false, raf = 0, visible = true, ready = false, cols = 1, rows = 1, mapW = 1;
    const ch = Math.round(cellWidth * 1.875);
    const coarse = matchMedia("(pointer: coarse)").matches;
    const m = { x: 0.5, y: 0.45, tx: 0.5, ty: 0.45, amt: 0, tamt: 0 };
    let introStart = -1, barOff = 0, nextGlitch = 3000 + Math.random() * 2000, glitchEnd = 0;
    let frames = 0, slow = 0, last = performance.now();

    const layout = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2), r = el.getBoundingClientRect();
      cols = Math.max(1, Math.floor(r.width / cellWidth)); rows = Math.max(1, Math.floor(r.height / ch));
      const cw = Math.round(cellWidth * dpr), chp = Math.round(ch * dpr);
      canvas.width = cols * cw; canvas.height = rows * chp; gl.viewport(0, 0, canvas.width, canvas.height);
      const a = atlas(ramp, cw, chp, fontFamily, fontWeight);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a.canvas);
      gl.uniform2f(uGrid, cols, rows); gl.uniform1f(uCount, a.count);
      const box = (cols * cellWidth) / (rows * ch); gl.uniform1f(uAspect, box);
      const [cx, cy, cw2, chh] = crop; const cropA = cw2 / chh; let x = cx, y = cy, w = cw2, h = chh;
      if ((box > cropA) === (fit === "cover")) { h = cw2 / box; y = cy + (chh - h) / 2; } else { w = chh * box; x = cx + (cw2 - w) / 2; }
      gl.uniform4f(uMap, x, y, w, h); mapW = w;
    };

    const img = new Image(); img.crossOrigin = "anonymous"; img.src = src;
    const start = async () => {
      try { await (document as any).fonts?.load?.(`${fontWeight} 20px ${fontFamily}`); } catch {}
      if (disposed) return;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, imgTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      layout(); ready = true; onReady?.(); raf = requestAnimationFrame(draw);
    };
    img.onload = start; img.onerror = () => setMode("video");

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      m.tx = (e.clientX - r.left) / r.width; m.ty = (e.clientY - r.top) / r.height;
      m.tamt = m.tx > -0.05 && m.tx < 1.05 && m.ty > -0.05 && m.ty < 1.05 ? 1 : 0;
    };
    const onLeave = () => { m.tamt = 0; };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    const draw = (now: number) => {
      if (disposed) return;
      raf = requestAnimationFrame(draw);
      if (!visible || !ready) return;
      if (live.current.intro && introStart < 0) introStart = now;
      const reveal = introStart < 0 ? 0 : easeOutExpo(Math.min(1, (now - introStart) / 1600));
      if (coarse) { const t = now / 1000; m.tx = 0.5 + 0.28 * Math.sin(t * 0.31); m.ty = 0.45 + 0.22 * Math.sin(t * 0.47 + 1); m.tamt = 0.6; }
      m.x += (m.tx - m.x) * 0.12; m.y += (m.ty - m.y) * 0.12; m.amt += (m.tamt - m.amt) * 0.08;
      if (now > nextGlitch) { barOff = ((Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 3))) / cols; glitchEnd = now + 120; nextGlitch = now + 3000 + Math.random() * 2000; }
      if (now > glitchEnd) barOff = 0;
      gl.uniform3fv(uFg, rgb(live.current.fg)); gl.uniform3fv(uAcc, rgb(live.current.accent)); gl.uniform3fv(uMute, rgb(live.current.mute));
      gl.uniform1f(uTime, now / 1000); gl.uniform1f(uReveal, reveal); gl.uniform1f(uDissolve, live.current.dissolve);
      gl.uniform2f(uMouse, m.x, m.y); gl.uniform1f(uMouseAmt, lensRadius > 0 ? m.amt : 0); gl.uniform1f(uBarOff, barOff * mapW);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const dt = now - last; last = now;
      if (frames < 90) { frames++; if (dt > 45) slow++; if (frames === 90 && slow > 45) setMode("video"); }
    };

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting && e.intersectionRatio > 0 && !document.hidden; }, { threshold: [0, 0.01] });
    io.observe(el);
    const onVis = () => { visible = !document.hidden; };
    document.addEventListener("visibilitychange", onVis);
    let rt = 0; const ro = new ResizeObserver(() => { clearTimeout(rt); rt = window.setTimeout(() => ready && layout(), 120); }); ro.observe(el);
    const lost = (e: Event) => { e.preventDefault(); setMode("video"); };
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      disposed = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); clearTimeout(rt);
      window.removeEventListener("pointermove", onMove); document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis); canvas.removeEventListener("webglcontextlost", lost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, src, mask, maskFill, bg, cellWidth, lensRadius, ramp, fontFamily, fontWeight, fit, ...(crop as number[]), ...((eyeBar ?? [0, 0, 0, 0]) as number[])]);

  useEffect(() => {
    if (mode !== "video") return;
    const v = vid.current!, io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
    io.observe(wrap.current!); return () => io.disconnect();
  }, [mode]);

  const fill: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" };
  return (
    <div ref={wrap} className={className} data-ascii-mode={mode} role="img" aria-label="Portrait of Alan drawn in ASCII characters"
      style={{ overflow: "hidden", background: bg === "transparent" ? "none" : bg, ...style }}>
      {mode === "poster" && (posterMask
        ? <div style={{ ...fill, background: fg, WebkitMask: `url(${posterMask}) center/${fit} no-repeat`, mask: `url(${posterMask}) center/${fit} no-repeat` }} />
        : <img src={poster} alt="" style={{ ...fill, objectFit: fit }} />)}
      {mode === "live" && <canvas ref={cvs} style={fill} />}
      {mode === "video" && (
        <video ref={vid} muted loop playsInline autoPlay preload="metadata" poster={poster} style={{ ...fill, objectFit: fit }}>
          {fallback.webm && <source src={fallback.webm} type="video/webm" />}
          <source src={fallback.mp4} type="video/mp4" />
        </video>
      )}
    </div>
  );
}
