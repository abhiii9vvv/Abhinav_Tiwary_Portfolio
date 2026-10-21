"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export type RackUnit = { key: string; label: string; kind: "app" | "infra" };

const U = 0.36; // one rack unit
const W = 2.2;
const D = 1.5;
const ACCENT = "#e95420";

/** Unit label drawn to a canvas in the site's mono font, so it stays crisp on the 3D face. */
function useLabelTexture(text: string, index: number, kind: RackUnit["kind"]) {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 160;
    const ctx = c.getContext("2d")!;
    const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-mono").trim() || "monospace";
    ctx.font = `600 72px ${mono}, ui-monospace, monospace`;
    ctx.textBaseline = "middle";
    ctx.fillStyle = kind === "app" ? ACCENT : "#6f6a64";
    ctx.fillText(String(index + 1).padStart(2, "0"), 8, 84);
    ctx.fillStyle = kind === "app" ? "#f3f1ee" : "#a49f98";
    ctx.fillText(text, 150, 84);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, [text, index, kind]);
}

function Blade({
  unit,
  index,
  total,
  active,
  reduced,
  onHover,
  onSelect,
}: {
  unit: RackUnit;
  index: number;
  total: number;
  active: boolean;
  reduced: boolean;
  onHover: (i: number | null) => void;
  onSelect: (i: number) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const ledA = useRef<THREE.MeshStandardMaterial>(null);
  const ledB = useRef<THREE.MeshStandardMaterial>(null);
  const label = useLabelTexture(unit.label, index, unit.kind);
  const phase = useMemo(() => index * 1.7 + 0.4, [index]);
  const y = ((total - 1) / 2) * U - index * U;
  const app = unit.kind === "app";

  useFrame((state, dt) => {
    if (!group.current) return;
    const target = active ? 1.05 : 0;
    group.current.position.z = reduced ? target : THREE.MathUtils.damp(group.current.position.z, target, 7, dt);
    const t = state.clock.elapsedTime;
    // Activity LEDs flicker like real disk/network lights; the active unit burns brighter.
    const flick = reduced ? 1 : Math.sin(t * 9 + phase) * Math.sin(t * 3.1 + phase * 2) > 0.25 ? 0.35 : 1;
    if (ledA.current) ledA.current.emissiveIntensity = (active ? 4 : 2) * flick;
    if (ledB.current) ledB.current.emissiveIntensity = active ? 3 : 1.4;
  });

  return (
    <group
      ref={group}
      position={[0, y, 0]}
      onPointerOver={(e) => {
        if (!app) return;
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        onHover(index);
      }}
      onPointerOut={() => {
        if (!app) return;
        document.body.style.cursor = "";
        onHover(null);
      }}
      onClick={(e) => {
        if (!app) return;
        e.stopPropagation();
        onSelect(index);
      }}
    >
      <RoundedBox args={[W, U * 0.92, D]} radius={0.02} smoothness={3}>
        <meshStandardMaterial color={active ? "#2f2b28" : "#1f1d1b"} metalness={0.7} roughness={0.42} />
      </RoundedBox>

      {/* Front face: label plate, vent grille, handles, LEDs */}
      <mesh position={[-0.3, 0, D / 2 + 0.002]}>
        <planeGeometry args={[1.35, 0.21]} />
        <meshBasicMaterial map={label} transparent toneMapped={false} />
      </mesh>
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={i} position={[0.42 + i * 0.045, 0, D / 2 + 0.002]}>
          <planeGeometry args={[0.026, U * 0.5]} />
          <meshBasicMaterial color="#0d0c0b" />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2 - 0.07), 0, D / 2 + 0.03]}>
          <boxGeometry args={[0.05, U * 0.62, 0.06]} />
          <meshStandardMaterial color="#3a3633" metalness={0.9} roughness={0.25} />
        </mesh>
      ))}
      <mesh position={[0.9, 0.05, D / 2 + 0.006]}>
        <boxGeometry args={[0.035, 0.035, 0.01]} />
        <meshStandardMaterial ref={ledA} color={app ? ACCENT : "#4ade80"} emissive={app ? ACCENT : "#4ade80"} toneMapped={false} />
      </mesh>
      <mesh position={[0.9, -0.05, D / 2 + 0.006]}>
        <boxGeometry args={[0.035, 0.035, 0.01]} />
        <meshStandardMaterial ref={ledB} color="#4ade80" emissive="#4ade80" toneMapped={false} />
      </mesh>
    </group>
  );
}

function Rack({
  units,
  active,
  reduced,
  onHover,
  onSelect,
}: {
  units: RackUnit[];
  active: number;
  reduced: boolean;
  onHover: (i: number | null) => void;
  onSelect: (i: number) => void;
}) {
  const root = useRef<THREE.Group>(null);
  const H = units.length * U + 0.12;
  // Narrow canvases (phones) centre the rack and shrink it so a pulled unit still fits.
  const wide = useThree((s) => s.size.width / s.size.height > 1.15);
  const BASE_Y = -0.42;

  useFrame((state, dt) => {
    if (!root.current) return;
    // Scroll journey: as the hero leaves, the camera pushes in and drops toward the rack's lower units.
    const p = reduced ? 0 : Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
    const cam = state.camera;
    cam.position.z = THREE.MathUtils.damp(cam.position.z, 6.9 - p * 3.4, 5, dt);
    cam.position.y = THREE.MathUtils.damp(cam.position.y, 0.4 - p * 1.2, 5, dt);
    cam.lookAt(0, -p * 0.9, 0);
    // Lean toward the pointer so the rack reads as an object in space, not a picture.
    const ty = reduced ? BASE_Y : BASE_Y + state.pointer.x * 0.28 + p * 0.9;
    const tx = reduced ? 0.06 : 0.06 - state.pointer.y * 0.08;
    root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, ty, 3, dt);
    root.current.rotation.x = THREE.MathUtils.damp(root.current.rotation.x, tx, 3, dt);
  });

  return (
    <group ref={root} position={[wide ? 0.45 : 0.3, 0, 0]} scale={wide ? 0.9 : 0.74} rotation={[0.06, BASE_Y, 0]}>
      {/* Frame: posts, caps, back panel */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2 + 0.07), 0, 0]}>
          <boxGeometry args={[0.12, H + 0.2, D + 0.12]} />
          <meshStandardMaterial color="#141312" metalness={0.8} roughness={0.35} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, s * (H / 2 + 0.1), 0]}>
          <boxGeometry args={[W + 0.28, 0.1, D + 0.12]} />
          <meshStandardMaterial color="#141312" metalness={0.8} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 0, -D / 2 - 0.04]}>
        <boxGeometry args={[W + 0.14, H + 0.1, 0.04]} />
        <meshStandardMaterial color="#0e0d0c" roughness={0.9} />
      </mesh>
      {/* Mounting rails with holes, on the front of each post */}
      {[-1, 1].map((s) =>
        Array.from({ length: units.length * 3 }).map((_, i) => (
          <mesh key={`${s}-${i}`} position={[s * (W / 2 + 0.07), H / 2 - 0.06 - i * (U / 3), D / 2 + 0.062]}>
            <planeGeometry args={[0.03, 0.03]} />
            <meshBasicMaterial color="#050505" />
          </mesh>
        )),
      )}

      {units.map((u, i) => (
        <Blade
          key={u.key}
          unit={u}
          index={i}
          total={units.length}
          active={i === active}
          reduced={reduced}
          onHover={onHover}
          onSelect={onSelect}
        />
      ))}

    </group>
  );
}

export default function RackScene(props: {
  units: RackUnit[];
  active: number;
  reduced: boolean;
  onHover: (i: number | null) => void;
  onSelect: (i: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [loop, setLoop] = useState<"always" | "never">("always");

  // Stop rendering when the hero is scrolled away.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setLoop(e.isIntersecting ? "always" : "never"));
    io.observe(el);
    return () => {
      io.disconnect();
      document.body.style.cursor = "";
    };
  }, []);

  return (
    <div ref={host} className="h-full w-full">
      <Canvas
        camera={{ position: [0, 0.4, 6.9], fov: 32 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        frameloop={loop}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <ambientLight intensity={0.55} />
        <directionalLight position={[4, 6, 6]} intensity={1.8} />
        <directionalLight position={[-5, 2, 3]} intensity={0.5} />
        {/* Orange rim light behind the rack */}
        <pointLight position={[0, 0.5, -2.4]} intensity={14} distance={7} color={ACCENT} />
        <Rack {...props} />
      </Canvas>
    </div>
  );
}
