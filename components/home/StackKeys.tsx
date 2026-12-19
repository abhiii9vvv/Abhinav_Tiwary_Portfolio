"use client";

import { useEffect, useRef, useState } from "react";

export type KeyTool = {
  name: string;
  /** 24x24 SVG path. Filled for brand marks, stroked for line glyphs. */
  path: string;
  stroke: boolean;
  color: string;
};
export type KeyRow = { label: string; role: string; tools: KeyTool[] };

const ACCENT = "#FF5A1F";
const STAGE = "#ECF0F8";
const NAVY = 0x0c1e54;

/**
 * The stack as a keyboard: one row per layer, one key per tool. Keys press and
 * glow in their brand color on hover or tap, typing a letter presses the
 * matching tool, and when left alone the board taps keys by itself. Three.js
 * loads only once the section is near the viewport and renders only while it
 * is on screen.
 */
export function StackKeys({ rows }: { rows: KeyRow[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState({ name: rows[0].tools[0].name, color: rows[0].tools[0].color, row: 0 });

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let disposed = false;
    let teardown = () => {};

    const start = async () => {
      const THREE = await import("three");
      const { RoundedBoxGeometry } = await import("three/examples/jsm/geometries/RoundedBoxGeometry.js");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      await document.fonts.ready;
      if (disposed) return;

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const font = getComputedStyle(document.body).fontFamily;

      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true });
      } catch {
        el.dataset.webgl = "off";
        return;
      }
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setClearColor(NAVY, 1);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.domElement.setAttribute("aria-hidden", "true");
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      const eye = new THREE.Vector3(0, 12.5, 11).normalize();
      scene.add(new THREE.HemisphereLight(0xdbe6ff, NAVY, 1.0));
      const sun = new THREE.DirectionalLight(0xffffff, 1.4);
      sun.position.set(-4, 10, 6);
      scene.add(sun);

      const tex = (c: HTMLCanvasElement) => {
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      };
      const canvas = (w: number, h: number) => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        return [c, c.getContext("2d")!] as const;
      };
      const iconTex = (tool: KeyTool) => {
        const [c, g] = canvas(256, 256);
        const pad = tool.stroke ? 0.18 : 0.1;
        g.translate(256 * pad, 256 * pad);
        g.scale((256 * (1 - pad * 2)) / 24, (256 * (1 - pad * 2)) / 24);
        const p = new Path2D(tool.path);
        if (tool.stroke) {
          g.strokeStyle = tool.color;
          g.lineWidth = 1.7;
          g.lineCap = g.lineJoin = "round";
          g.stroke(p);
        } else {
          g.fillStyle = tool.color;
          g.fill(p);
        }
        return tex(c);
      };
      const glowTex = (color: string) => {
        const [c, g] = canvas(128, 128);
        const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        grd.addColorStop(0, color + "ff");
        grd.addColorStop(0.35, color + "88");
        grd.addColorStop(1, color + "00");
        g.fillStyle = grd;
        g.fillRect(0, 0, 128, 128);
        return tex(c);
      };
      const labelTex = (index: string, text: string) => {
        const [c, g] = canvas(512, 220);
        g.fillStyle = ACCENT;
        g.font = `800 64px ${font}`;
        g.textBaseline = "top";
        g.fillText(index, 26, 22);
        g.fillStyle = STAGE;
        g.font = `700 50px ${font}`;
        g.textBaseline = "bottom";
        g.fillText(text, 26, 196);
        return tex(c);
      };

      const U = 1.12;
      const MOD = 2.2;
      const widest = Math.max(...rows.map((r) => r.tools.length));
      const W = MOD + 0.12 + widest * U;
      const D = rows.length * U;
      const board = new THREE.Group();
      scene.add(board);

      const plate = new THREE.Mesh(
        new RoundedBoxGeometry(W + 0.7, 0.36, D + 0.7, 4, 0.16),
        new THREE.MeshStandardMaterial({ color: 0x0a1a4a, roughness: 0.55, metalness: 0.5 }),
      );
      plate.position.y = -0.3;
      board.add(plate);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: ACCENT }));
      lip.position.set(0, -0.14, D / 2 + 0.36);
      board.add(lip);

      type Key = {
        group: InstanceType<typeof THREE.Group>;
        body: InstanceType<typeof THREE.Mesh>;
        mat: InstanceType<typeof THREE.MeshStandardMaterial>;
        glow: InstanceType<typeof THREE.MeshBasicMaterial>;
        tool: KeyTool;
        row: number;
        y: number;
        v: number;
        hold: number;
      };
      const keys: Key[] = [];
      const keyGeo = new RoundedBoxGeometry(U - 0.12, 0.5, U - 0.12, 4, 0.14);
      const modGeo = new RoundedBoxGeometry(MOD - 0.12, 0.5, U - 0.12, 4, 0.14);
      const iconGeo = new THREE.PlaneGeometry(0.74, 0.74);
      const glowGeo = new THREE.PlaneGeometry(2.4, 2.4);

      rows.forEach((row, r) => {
        const z = (r - (rows.length - 1) / 2) * U;
        const x0 = -W / 2;
        const mod = new THREE.Mesh(modGeo, new THREE.MeshStandardMaterial({ color: 0x14296a, roughness: 0.45, metalness: 0.25 }));
        mod.position.set(x0 + MOD / 2, 0, z);
        const label = new THREE.Mesh(
          new THREE.PlaneGeometry(MOD - 0.3, ((MOD - 0.3) * 220) / 512),
          new THREE.MeshBasicMaterial({ map: labelTex(String(r + 1).padStart(2, "0"), row.label), transparent: true }),
        );
        label.rotation.x = -Math.PI / 2;
        label.position.y = 0.252;
        mod.add(label);
        board.add(mod);

        row.tools.forEach((tool, k) => {
          const group = new THREE.Group();
          const mat = new THREE.MeshStandardMaterial({
            color: 0x1c3678,
            roughness: 0.4,
            metalness: 0.25,
            emissive: new THREE.Color(tool.color),
            emissiveIntensity: 0,
          });
          const body = new THREE.Mesh(keyGeo, mat);
          const icon = new THREE.Mesh(iconGeo, new THREE.MeshBasicMaterial({ map: iconTex(tool), transparent: true }));
          icon.rotation.x = -Math.PI / 2;
          icon.position.y = 0.252;
          body.add(icon);
          group.add(body);
          const glow = new THREE.MeshBasicMaterial({
            map: glowTex(tool.color),
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          const glowMesh = new THREE.Mesh(glowGeo, glow);
          glowMesh.rotation.x = -Math.PI / 2;
          glowMesh.position.y = -0.1;
          group.add(glowMesh);
          group.position.set(x0 + MOD + 0.06 + (k + 0.5) * U, 0, z);
          board.add(group);
          keys.push({ group, body, mat, glow, tool, row: r, y: 0, v: 0, hold: 0 });
        });
      });

      // Frame the whole board at any width.
      const resize = () => {
        const { width, height } = el.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const dist = Math.max(16.6, (W / 2 + 0.6) / (half * camera.aspect) + 2);
        camera.position.copy(eye).multiplyScalar(dist);
        camera.lookAt(0, 0, 0.4);
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      let idle = 0;
      const press = (k: Key, hold: number) => {
        k.hold = hold;
        idle = 0;
        setCurrent({ name: k.tool.name, color: k.tool.color, row: k.row });
      };

      const ray = new THREE.Raycaster();
      const ndc = new THREE.Vector2(9, 9);
      let hovered: Key | null = null;
      const toNdc = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      };
      const pick = () => {
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects(keys.map((k) => k.body))[0];
        return hit ? keys.find((k) => k.body === hit.object) ?? null : null;
      };
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "mouse") toNdc(e);
      };
      const onDown = (e: PointerEvent) => {
        toNdc(e);
        const k = pick();
        if (k) press(k, 30);
        if (e.pointerType !== "mouse") ndc.set(9, 9);
      };
      const onLeave = () => ndc.set(9, 9);
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointerleave", onLeave);

      // Typing presses the next tool that starts with that letter, while the board is on screen.
      let onScreen = false;
      const cursor: Record<string, number> = {};
      const onKey = (e: KeyboardEvent) => {
        if (!onScreen || e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
        const t = e.target as HTMLElement;
        if (t.closest("input, textarea, [contenteditable], [role='dialog']")) return;
        const ch = e.key.toLowerCase();
        const matches = keys.filter((k) => k.tool.name.toLowerCase().startsWith(ch));
        if (!matches.length) return;
        cursor[ch] = ((cursor[ch] ?? -1) + 1) % matches.length;
        press(matches[cursor[ch]], 26);
      };
      window.addEventListener("keydown", onKey);

      const clock = new THREE.Clock();
      let nextTap = 1.2;
      const frame = () => {
        const t = clock.getElapsedTime();
        idle++;
        const hasPointer = Math.abs(ndc.x) < 2;
        board.rotation.y = (hasPointer ? ndc.x * 0.05 : 0) + (reduced ? 0 : Math.sin(t * 0.25) * 0.02);
        board.rotation.x = 0.06 + (hasPointer ? -ndc.y * 0.03 : 0);

        const h = hasPointer ? pick() : null;
        if (h !== hovered) {
          hovered = h;
          if (h) press(h, 6);
        }
        // Left alone, the board taps keys by itself.
        if (!reduced && idle > 90 && t > nextTap) {
          press(keys[Math.floor(Math.random() * keys.length)], 14);
          nextTap = t + 0.9 + Math.random() * 0.6;
        }

        for (const k of keys) {
          const down = k.hold > 0 || k === hovered;
          if (k.hold > 0) k.hold--;
          const to = down ? -0.2 : 0;
          if (reduced) k.y = to;
          else {
            k.v = (k.v + (to - k.y) * 0.22) * 0.62;
            k.y += k.v;
          }
          k.group.position.y = k.y;
          k.glow.opacity += ((down ? 0.9 : 0) - k.glow.opacity) * 0.15;
          k.mat.emissiveIntensity = Math.min(1, -k.y / 0.2) * 0.35;
        }
        renderer.render(scene, camera);
      };

      // Render only while the section is on screen.
      const vis = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        renderer.setAnimationLoop(onScreen ? frame : null);
      });
      vis.observe(el);
      el.dataset.webgl = "on";

      teardown = () => {
        vis.disconnect();
        ro.disconnect();
        renderer.setAnimationLoop(null);
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerdown", onDown);
        el.removeEventListener("pointerleave", onLeave);
        window.removeEventListener("keydown", onKey);
        scene.traverse((o) => {
          const m = o as InstanceType<typeof THREE.Mesh>;
          m.geometry?.dispose();
          const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
          mats.forEach((mat) => {
            (mat as InstanceType<typeof THREE.MeshBasicMaterial>).map?.dispose();
            mat.dispose();
          });
        });
        scene.environment?.dispose();
        pmrem.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    };

    // Load three.js only when the section is about to be seen.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        start();
      },
      { rootMargin: "600px 0px" },
    );
    near.observe(el);

    return () => {
      disposed = true;
      near.disconnect();
      teardown();
    };
  }, [rows]);

  const row = rows[current.row];
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
        <div>
          <h2 className="wide max-w-[14ch] text-4xl sm:text-5xl xl:text-6xl">Every layer of the stack</h2>
          <p className="mt-5 max-w-[34rem] text-pretty text-lg leading-relaxed text-on-stage/75">
            Interface, API, data, cloud and the Linux box underneath. I have shipped work at each one.
          </p>
        </div>
        <p aria-hidden="true" className="min-w-[16rem] sm:text-right">
          <span
            className="poster block text-[clamp(3.5rem,9vw,8rem)] transition-colors duration-200"
            style={{ color: current.color === STAGE ? ACCENT : current.color }}
          >
            {current.name}
          </span>
          <span className="mt-3 block text-on-stage/65">
            {row.label} · {row.role}
          </span>
        </p>
      </div>

      <div
        ref={stage}
        className="stack-board mt-8 aspect-[4/3] w-full cursor-pointer touch-pan-y sm:aspect-[16/10] lg:aspect-auto lg:h-[min(70vh,660px)]"
      />

      {/* The same content for screen readers and for browsers without WebGL. */}
      <ul className="stack-fallback mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => (
          <li key={r.label}>
            <h3 className="text-lg font-semibold">{r.label}</h3>
            <p className="mt-1 text-on-stage/70">{r.tools.map((t) => t.name).join(", ")}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
