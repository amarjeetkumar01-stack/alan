/**
 * GlassLens3D: the one real 3D moment (R3F). A thick liquid glass capsule floats over two big lines of type
 * ("Ghostwriter" / "AI creator") and bends them for real (MeshTransmissionMaterial refracts the scene behind it).
 * Use it as the About / Experience section opener, 100vh tall, pinned for 60vh of scroll.
 *
 * Motion:
 *  - Idle: Float (speed 1.2, rotationIntensity 0.25, floatIntensity 0.5).
 *  - Pointer: the lens eases toward the cursor (lerp 0.08), clamped to the text band; it tilts 0.25 rad into the move.
 *  - Scroll (`progress` 0..1 from ScrollTrigger): the lens travels from the left word to the right word and turns
 *    90 deg on Z; text lines drift apart 6 % in x (parallax).
 * Perf: dpr [1, 1.75], transmission samples 6, resolution 512, frameloop "demand" when off screen.
 * Fallback: reduced motion or no WebGL -> the static PNG `poster` (render one with the preview page).
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, MeshTransmissionMaterial, RoundedBox, Text, Lightformer, Environment } from "@react-three/drei";
import { Suspense, useEffect, useRef, useState } from "react";
import type { Group, Mesh } from "three";

type Props = {
  lines?: [string, string];
  progress?: number;
  /** Optional live progress source (read every frame, so scroll does not re-render the scene). */
  progressRef?: { current: number };
  paper?: string; ink?: string; accent?: string;
  fontSans?: string; fontSerif?: string;
  poster?: string;
  className?: string;
};

function Scene({ lines, progress: progressProp = 0, progressRef, paper, ink, accent, fontSans, fontSerif }: Required<Omit<Props, "poster" | "className" | "progressRef">> & { progressRef?: { current: number } }) {
  const lens = useRef<Mesh>(null); const words = useRef<Group>(null);
  const { viewport, pointer } = useThree();
  useFrame((_, dt) => {
    const l = lens.current; if (!l) return;
    const progress = progressRef ? progressRef.current : progressProp;
    const w = viewport.width;
    const tx = (pointer.x * w) / 2 * 0.6 + (progress - 0.5) * w * 0.35;
    const ty = (pointer.y * viewport.height) / 2 * 0.35;
    const vx = tx - l.position.x;
    l.position.x += vx * Math.min(1, dt * 4.8); l.position.y += (ty - l.position.y) * Math.min(1, dt * 4.8);
    l.rotation.y += (vx * 0.25 - l.rotation.y) * Math.min(1, dt * 4);
    l.rotation.z = progress * Math.PI * 0.5;
    if (words.current) { words.current.children[0].position.x = -progress * w * 0.06; words.current.children[1].position.x = progress * w * 0.06; }
  });
  const size = Math.min(viewport.width / 6.2, 1.6);
  return (
    <>
      <color attach="background" args={[paper]} />
      <group ref={words} position={[0, 0, -1.2]}>
        <Text font={fontSans} fontSize={size} letterSpacing={-0.05} color={ink} anchorX="center" anchorY="bottom" position={[0, 0.05, 0]}>{lines[0]}</Text>
        <Text font={fontSerif} fontSize={size * 1.05} color={ink} anchorX="center" anchorY="top" position={[0, -0.05, 0]}>{lines[1]}</Text>
      </group>
      <mesh position={[viewport.width * 0.36, -viewport.height * 0.36, -1.25]}>
        <circleGeometry args={[0.07, 32]} />
        <meshBasicMaterial color={accent} />
      </mesh>
      <Float speed={1.2} rotationIntensity={0.25} floatIntensity={0.5}>
        <RoundedBox ref={lens} args={[size * 2.2, size * 1.05, 0.55]} radius={0.27} smoothness={8}>
          <MeshTransmissionMaterial samples={6} resolution={512} thickness={0.55} roughness={0.02} ior={1.32}
            chromaticAberration={0.05} anisotropicBlur={0.08} distortion={0.12} distortionScale={0.4} temporalDistortion={0.06}
            backside backsideThickness={0.3} transmission={1} color="#ffffff" />
        </RoundedBox>
      </Float>
      {/* studio light without network HDRs */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 2]} scale={[8, 1.4, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[-4, 0, 2]} rotation-y={Math.PI / 2} scale={[4, 6, 1]} />
        <Lightformer form="ring" intensity={2} color={accent} position={[4, -1, 3]} scale={1.2} />
      </Environment>
    </>
  );
}

export default function GlassLens3D({
  lines = ["Ghostwriter", "AI creator"], progress = 0, progressRef,
  paper = "#EFEDE8", ink = "#0D0D0F", accent = "#FF4F1A",
  fontSans = "/media/fonts/Geist-SemiBold.woff", fontSerif = "/media/fonts/InstrumentSerif-Italic.ttf",
  poster = "/media/glass-lens-poster.png", className,
}: Props) {
  const [ok, setOk] = useState<boolean | null>(null);
  const [onScreen, setOnScreen] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = !!document.createElement("canvas").getContext("webgl2");
    setOk(!rm && gl);
    // ratio > 0: an edge that only touches the viewport counts as intersecting, but nothing of the canvas shows yet
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting && e.intersectionRatio > 0), { threshold: [0, 0.01] }); if (wrap.current) io.observe(wrap.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={wrap} className={className} style={{ position: "relative", background: paper }} aria-label={`${lines[0]}, ${lines[1]}`} role="img">
      {ok === false && <img src={poster} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
      {ok && (
        <Canvas dpr={[1, 1.75]} frameloop={onScreen ? "always" : "never"} camera={{ position: [0, 0, 5], fov: 35 }} gl={{ antialias: true, powerPreference: "high-performance" }} style={{ position: "absolute", inset: 0 }}>
          <Suspense fallback={null}><Scene lines={lines} progress={progress} progressRef={progressRef} paper={paper} ink={ink} accent={accent} fontSans={fontSans} fontSerif={fontSerif} /></Suspense>
        </Canvas>
      )}
    </div>
  );
}
