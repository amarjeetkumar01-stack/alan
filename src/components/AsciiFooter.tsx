/**
 * AsciiFooter: three slowly turning 3D objects (torus, octahedron, ringed planet) and a giant "ALAN" wordmark,
 * all drawn as ASCII. Same glyph look as AsciiPortrait so the page opens and closes with one visual language.
 *
 * Pass 1 raymarches the SDF scene once per character cell into a small texture (cols x rows, so it is cheap).
 * Pass 2 draws glyphs from that texture with a font atlas. Specular hot spots use the accent colour.
 *
 * Motion:
 *  - Reveal when 25 % visible: wordmark rows decode bottom to top, objects rise 18 % and fade in (1.4 s, expo out).
 *  - Idle: each object turns at 0.35 rad/s on its own axes, with a 6 s bob of 2 % height.
 *  - Pointer: the whole scene tilts up to 10 deg toward the cursor (eased 0.08). The object under the cursor spins 3x
 *    faster and grows 6 %. Touch: no tilt, objects keep idling.
 * Fallbacks: reduced motion -> poster PNG; no WebGL / low-end / slow -> loop video.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";

/** Base rule so the component is positioned without overriding your className (also add it to globals.css). */
function ensureBaseStyle() {
  if (typeof document === "undefined" || document.getElementById("alan-ui-base")) return;
  const s = document.createElement("style"); s.id = "alan-ui-base";
  s.textContent = ":where([data-ascii-mode],[data-liquid-glass]){position:relative}:where([data-liquid-glass]){isolation:isolate}";
  document.head.appendChild(s);
}

export type AsciiFooterProps = {
  word?: string;
  fg?: string; bg?: string; accent?: string; mute?: string;
  cellWidth?: number;
  ramp?: string;
  fontFamily?: string; wordFont?: string;
  poster?: string; fallback?: { mp4: string; webm?: string };
  forceMode?: "live" | "video" | "poster";
  className?: string; style?: CSSProperties;
};

const RAMP = ` .,:;_~^!"\\+*jJ}unIkwOZm%&BWM$@`;
const VERT = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;

// pass 1: one ray per cell. r = light, g = specular, b = wordmark mask, a = object hit
const SCENE = `
precision highp float;
varying vec2 v;
uniform float uAspect, uReveal; uniform vec3 uRot; uniform vec3 uScale; uniform vec2 uTilt; uniform float uTime;
uniform sampler2D uWord;
mat3 rX(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}
mat3 rY(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}
mat3 rZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0,-s,c,0,0,0,1);}
float torus(vec3 p){vec2 q=vec2(length(p.xz)-.62,p.y);return length(q)-.24;}
float octa(vec3 p){p=abs(p);return (p.x+p.y+p.z-.8)*.57735;}
float planet(vec3 p){float s=length(p)-.42;vec3 q=rX(.45)*p;float ring=max(abs(length(q.xz)-.72)-.12,abs(q.y)-.012);return min(s,ring);}
float span(){return uAspect*.62;}
float rise(){return (1.-uReveal)*-.55;}
float bob(float k){return .04*sin(uTime*1.05+k*2.1);}
float map(vec3 p){
  p=rY(uTilt.x)*rX(uTilt.y)*p;
  float r=rise();
  vec3 a=p-vec3(-span(),.02+r+bob(0.),0.); a=rZ(.35*sin(uRot.x))*rX(uRot.x+.6)*a/uScale.x;
  vec3 b=p-vec3(0.,r+bob(1.),0.);           b=rZ(.5)*rY(uRot.y)*rX(.6+.25*sin(uRot.y))*b/uScale.y;
  vec3 c=p-vec3(span(),.02+r+bob(2.),0.);   c=rZ(.18)*rY(-uRot.z)*c/uScale.z;
  return min(min(torus(a)*uScale.x,octa(b)*uScale.y),planet(c)*uScale.z);
}
void main(){
  vec2 uv=(v*2.-1.)*vec2(uAspect,1.);
  vec3 ro=vec3(0,0,4.1), rd=normalize(vec3(uv,-2.6));
  float t=0.; bool hit=false;
  for(int i=0;i<72;i++){float d=map(ro+rd*t); if(d<.002){hit=true;break;} t+=d*.9; if(t>8.)break;}
  float word=texture2D(uWord,vec2(v.x,1.-v.y)).r;
  if(!hit){gl_FragColor=vec4(0.,0.,word,0.);return;}
  vec3 p=ro+rd*t; vec2 e=vec2(.002,0.);
  vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
  vec3 L=normalize(vec3(-.5,.7,.6)); float dif=max(dot(n,L),0.);
  float spec=pow(max(dot(n,normalize(L-rd)),0.),40.);
  float rim=pow(1.-max(dot(n,-rd),0.),3.);
  gl_FragColor=vec4(clamp(.12+.78*dif+.35*rim,0.,1.),spec,word,1.);
}`;

// pass 2: glyphs
const GLYPH = `
precision highp float;
varying vec2 v;
uniform sampler2D uScene, uAtlas; uniform vec2 uGrid; uniform float uCount, uReveal, uTime;
uniform vec3 uFg, uBg, uAcc, uMute;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec2 vv=vec2(v.x,1.-v.y); vec2 g=vv*uGrid, cell=floor(g), loc=fract(g);
  vec4 s=texture2D(uScene,vec2((cell.x+.5)/uGrid.x,1.-(cell.y+.5)/uGrid.y));
  float hc=h1(cell);
  float idx=0.; vec3 col=uFg;
  // wordmark: mid-density glyphs, decoding bottom to top
  float wth=(1.-(cell.y+.5)/uGrid.y)*.8+hc*.2;
  if(s.b>.5&&uReveal>wth){idx=floor((.3+.1*h1(cell+floor(uTime*.7)))*(uCount-1.));col=uMute;}
  if(s.a>.5){idx=floor(s.r*(uCount-1.)+.5); col=uFg; if(s.g>.55)col=uAcc;}
  // dotted floor
  if(idx<.5&&cell.y>uGrid.y*.8&&mod(cell.x,6.)<.5){idx=1.;col=uMute;}
  float a=texture2D(uAtlas,vec2((clamp(idx,0.,uCount-1.)+loc.x)/uCount,loc.y)).a;
  gl_FragColor=vec4(mix(uBg,col,a),1.);
}`;

const rgb = (hex: string): [number, number, number] => { const n = parseInt(hex.replace("#", ""), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));

function atlas(ramp: string, cw: number, ch: number, font: string) {
  const chars = Array.from(new Set(Array.from(ramp)));
  const c = document.createElement("canvas"); c.width = cw * chars.length; c.height = ch;
  const x = c.getContext("2d", { willReadFrequently: true })!; x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = `560 ${Math.round(ch * 0.78)}px ${font}`; chars.forEach((k, i) => x.fillText(k, i * cw + cw / 2, ch / 2));
  const cov = chars.map((_, i) => { const d = x.getImageData(i * cw, 0, cw, ch).data; let s = 0; for (let k = 3; k < d.length; k += 4) s += d[k]; return s; });
  const order = chars.map((_, i) => i).sort((a, b) => cov[a] - cov[b]);
  const o = document.createElement("canvas"); o.width = c.width; o.height = ch; const ox = o.getContext("2d")!;
  order.forEach((s, d) => ox.drawImage(c, s * cw, 0, cw, ch, d * cw, 0, cw, ch)); return { canvas: o, count: chars.length };
}

export default function AsciiFooter({
  word = "ALAN", fg = "#0D0D0F", bg = "#EFEDE8", accent = "#FF4F1A", mute = "#B4B0A7",
  cellWidth = 8, ramp = RAMP,
  fontFamily = `"Geist Mono", ui-monospace, Menlo, monospace`, wordFont = `800 1px "Geist", system-ui, sans-serif`,
  poster = "/media/ascii/ascii-footer-poster-light-1920.png",
  fallback = { mp4: "/media/ascii/ascii-footer-loop-light-1920.mp4", webm: "/media/ascii/ascii-footer-loop-light-1920.webm" },
  forceMode, className, style,
}: AsciiFooterProps) {
  const wrap = useRef<HTMLDivElement>(null), cvs = useRef<HTMLCanvasElement>(null), vid = useRef<HTMLVideoElement>(null);
  const [mode, setMode] = useState<"live" | "video" | "poster">(forceMode ?? "live");

  useEffect(() => {
    ensureBaseStyle();
    if (forceMode) return setMode(forceMode);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setMode("poster");
    const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (n.connection?.saveData || (n.deviceMemory ?? 8) <= 2) return setMode("video");
    setMode("live");
  }, [forceMode]);

  useEffect(() => {
    if (mode !== "live") return;
    const el = wrap.current!, canvas = cvs.current!;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" }) as WebGLRenderingContext | null;
    if (!gl) { setMode("video"); return; }
    const mk = (fs: string) => {
      const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) || ""); return o; };
      const p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("link"); return p;
    };
    let P1: WebGLProgram, P2: WebGLProgram;
    try { P1 = mk(SCENE); P2 = mk(GLYPH); } catch { setMode("video"); return; }
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const bindQuad = (p: WebGLProgram) => { const a = gl.getAttribLocation(p, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); };
    const tex = (filter: number) => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); return t; };
    const sceneTex = tex(gl.NEAREST), atlasTex = tex(gl.LINEAR), wordTex = tex(gl.LINEAR);
    const fbo = gl.createFramebuffer();
    const U1 = (n: string) => gl.getUniformLocation(P1, n), U2 = (n: string) => gl.getUniformLocation(P2, n);
    gl.useProgram(P2);
    gl.uniform3fv(U2("uFg"), rgb(fg)); gl.uniform3fv(U2("uBg"), rgb(bg)); gl.uniform3fv(U2("uAcc"), rgb(accent)); gl.uniform3fv(U2("uMute"), rgb(mute));

    let cols = 1, rows = 1, disposed = false, raf = 0, visible = false, ready = false, revealStart = -1, last = performance.now();
    const ch = Math.round(cellWidth * 1.875);
    const rot = [0, 1.2, 2.4], spd = [1, 1, 1], scl = [1, 1, 1];
    const ptr = { x: 0, y: 0, tx: 0, ty: 0, inside: false };
    const coarse = matchMedia("(pointer: coarse)").matches;

    const layout = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2), r = el.getBoundingClientRect();
      cols = Math.max(1, Math.floor(r.width / cellWidth)); rows = Math.max(1, Math.floor(r.height / ch));
      const cw = Math.round(cellWidth * dpr), chp = Math.round(ch * dpr);
      canvas.width = cols * cw; canvas.height = rows * chp;
      gl.bindTexture(gl.TEXTURE_2D, sceneTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      const a = atlas(ramp, cw, chp, fontFamily); gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a.canvas);
      // wordmark mask, sized to the grid aspect, letters fill ~88 % width
      const wc = document.createElement("canvas"); wc.width = cols * 4; wc.height = rows * 4 * (ch / cellWidth);
      const wx = wc.getContext("2d")!; wx.fillStyle = "#000"; wx.fillRect(0, 0, wc.width, wc.height); wx.fillStyle = "#fff";
      wx.textAlign = "center"; wx.textBaseline = "alphabetic";
      let fs = wc.height * 0.74; wx.font = wordFont.replace("1px", `${fs}px`);
      const w = wx.measureText(word).width; if (w > wc.width * 0.88) { fs *= (wc.width * 0.88) / w; wx.font = wordFont.replace("1px", `${fs}px`); }
      wx.fillText(word, wc.width / 2, wc.height * 0.9);
      gl.bindTexture(gl.TEXTURE_2D, wordTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wc);
      gl.useProgram(P2); gl.uniform2f(U2("uGrid"), cols, rows); gl.uniform1f(U2("uCount"), a.count);
      gl.useProgram(P1); gl.uniform1f(U1("uAspect"), (cols * cellWidth) / (rows * ch));
    };

    const onMove = (e: PointerEvent) => {
      if (coarse) return; const r = el.getBoundingClientRect();
      ptr.tx = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
      ptr.inside = Math.abs(ptr.tx) <= 1 && Math.abs(ptr.ty) <= 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const draw = (now: number) => {
      if (disposed) return; raf = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!visible || !ready) return;
      const reveal = revealStart < 0 ? 0 : easeOutExpo(Math.min(1, (now - revealStart) / 1400));
      ptr.x += ((ptr.inside ? ptr.tx : 0) - ptr.x) * 0.08; ptr.y += ((ptr.inside ? ptr.ty : 0) - ptr.y) * 0.08;
      const hot = ptr.inside ? (ptr.tx < -0.33 ? 0 : ptr.tx > 0.33 ? 2 : 1) : -1;
      for (let i = 0; i < 3; i++) { spd[i] += ((i === hot ? 3 : 1) - spd[i]) * 0.06; scl[i] += ((i === hot ? 1.06 : 1) - scl[i]) * 0.1; rot[i] += 0.35 * spd[i] * dt; }
      gl.useProgram(P1); bindQuad(P1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, cols, rows);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, wordTex); gl.uniform1i(U1("uWord"), 2);
      gl.uniform3f(U1("uRot"), rot[0], rot[1], rot[2]); gl.uniform3f(U1("uScale"), scl[0], scl[1], scl[2]);
      gl.uniform2f(U1("uTilt"), ptr.x * 0.17, ptr.y * 0.12); gl.uniform1f(U1("uReveal"), reveal); gl.uniform1f(U1("uTime"), now / 1000);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(P2); bindQuad(P2);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sceneTex); gl.uniform1i(U2("uScene"), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.uniform1i(U2("uAtlas"), 1);
      gl.uniform1f(U2("uReveal"), reveal); gl.uniform1f(U2("uTime"), now / 1000);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    (async () => {
      try { await (document as any).fonts?.load?.(`560 20px ${fontFamily}`); await (document as any).fonts?.load?.(wordFont.replace("1px", "40px")); } catch {}
      if (disposed) return; layout(); ready = true; raf = requestAnimationFrame(draw);
    })();
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && e.intersectionRatio > 0 && !document.hidden;
      if (e.intersectionRatio >= 0.25 && revealStart < 0) revealStart = performance.now();
    }, { threshold: [0, 0.25] });
    io.observe(el);
    let rt = 0; const ro = new ResizeObserver(() => { clearTimeout(rt); rt = window.setTimeout(() => ready && layout(), 120); }); ro.observe(el);
    const lost = (e: Event) => { e.preventDefault(); setMode("video"); }; canvas.addEventListener("webglcontextlost", lost);
    return () => { disposed = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); window.removeEventListener("pointermove", onMove); canvas.removeEventListener("webglcontextlost", lost); gl.getExtension("WEBGL_lose_context")?.loseContext(); };
  }, [mode, word, fg, bg, accent, mute, cellWidth, ramp, fontFamily, wordFont]);

  useEffect(() => {
    if (mode !== "video") return; const v = vid.current!;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause())); io.observe(wrap.current!); return () => io.disconnect();
  }, [mode]);

  const fill: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" };
  return (
    <div ref={wrap} className={className} aria-hidden="true" data-ascii-mode={mode} style={{ overflow: "hidden", background: bg, ...style }}>
      {mode === "poster" && <img src={poster} alt="" style={{ ...fill, objectFit: "cover" }} />}
      {mode === "live" && <canvas ref={cvs} style={fill} />}
      {mode === "video" && (
        <video ref={vid} muted loop playsInline autoPlay preload="metadata" poster={poster} style={{ ...fill, objectFit: "cover" }}>
          {fallback.webm && <source src={fallback.webm} type="video/webm" />}<source src={fallback.mp4} type="video/mp4" />
        </video>
      )}
    </div>
  );
}
