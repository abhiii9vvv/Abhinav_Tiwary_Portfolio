import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

/**
 * The set for the scroll film: a cutaway five-storey building modelled in code.
 * Static parts are merged into a handful of meshes with vertex colours, repeated
 * parts are instanced, and shadows are drawn once, so it stays cheap to render.
 *
 * Units: a floor is 10 wide (x), 6 deep (z) and 4 tall (y). The front (+z) and
 * right (+x) sides are open. Floor 0 is Operations, floor 4 is the studio.
 */

const ACCENT = 0xff5a1f;
const PAPER = 0xe9eef7;
const NAVY = 0x1b3470;
const DEEP = 0x101f49;
const STEEL = 0x8c9bbd;
const WOOD = 0xc98f5e;
const GREEN = 0x3f8f5f;
const SKIN = 0xb97a56;
const HAIR = 0x17151a;

const FH = 4;
const TOP = FH * 5;
/** Walking surface of floor i. */
const B = (i: number) => i * FH + 0.15;

export type Film = {
  /** 0..1 through the film; `cut` jumps between shots instead of gliding. */
  setProgress(p: number, cut: boolean): void;
  setNight(night: boolean, instant?: boolean): void;
  /** Extra camera angle from dragging and from the pointer, in radians. */
  setLook(yaw: number, pitch: number): void;
  /** `side`: captions sit beside the building rather than under it. */
  resize(w: number, h: number, side: boolean): void;
  tick(dt: number, still: boolean): void;
  /** Which floor (0..4) is under this point, or -1. */
  pick(x: number, y: number): number;
  setPixelRatio(r: number): void;
  dispose(): void;
};

type MatKey = "matte" | "gloss" | "metal" | "glow";
type V3 = [number, number, number];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const damp = (a: number, b: number, rate: number, dt: number) => lerp(a, b, 1 - Math.exp(-rate * dt));

/** Seeded, so the set looks the same on every visit. */
function randomizer(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Collects static geometry per material, then merges each pile into one mesh. */
class Batch {
  private piles: Record<MatKey, THREE.BufferGeometry[]> = { matte: [], gloss: [], metal: [], glow: [] };
  private origin = new THREE.Matrix4();

  at(x: number, y: number, z: number, ry = 0, s = 1) {
    this.origin.compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)),
      new THREE.Vector3(s, s, s),
    );
    return this;
  }

  add(source: THREE.BufferGeometry, color: number, pos: V3, mat: MatKey = "matte", rot: V3 = [0, 0, 0]) {
    const g = source.index ? source.toNonIndexed() : source.clone();
    source.dispose();
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...pos),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
        new THREE.Vector3(1, 1, 1),
      ),
    );
    g.applyMatrix4(this.origin);
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    this.piles[mat].push(g);
    return this;
  }

  box(size: V3, pos: V3, color: number, mat: MatKey = "matte", r = 0.04, rot?: V3) {
    const radius = Math.min(r, Math.min(...size) / 2.01);
    const g = r > 0 ? new RoundedBoxGeometry(...size, 2, radius) : new THREE.BoxGeometry(...size);
    return this.add(g, color, pos, mat, rot);
  }
  cyl(r1: number, r2: number, h: number, pos: V3, color: number, mat: MatKey = "matte", rot?: V3) {
    return this.add(new THREE.CylinderGeometry(r1, r2, h, 28), color, pos, mat, rot);
  }
  ball(r: number, pos: V3, color: number, mat: MatKey = "matte", squash = 1) {
    return this.add(new THREE.SphereGeometry(r, 24, 16).scale(1, squash, 1), color, pos, mat);
  }
  pill(r: number, len: number, pos: V3, color: number, mat: MatKey = "matte", rot?: V3) {
    return this.add(new THREE.CapsuleGeometry(r, len, 6, 16), color, pos, mat, rot);
  }

  build(mats: Record<MatKey, THREE.Material>, parent: THREE.Object3D) {
    for (const key of Object.keys(this.piles) as MatKey[]) {
      const pile = this.piles[key];
      if (!pile.length) continue;
      const mesh = new THREE.Mesh(mergeGeometries(pile), mats[key]);
      pile.forEach((g) => g.dispose());
      mesh.castShadow = mesh.receiveShadow = key !== "glow";
      parent.add(mesh);
    }
  }
}

/** A polyline with rounded corners, for the pneumatic tube. */
function pipePath(points: V3[], radius: number) {
  const v = points.map((p) => new THREE.Vector3(...p));
  const path = new THREE.CurvePath<THREE.Vector3>();
  let from = v[0];
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i].clone().add(v[i - 1].clone().sub(v[i]).setLength(radius));
    const b = v[i].clone().add(v[i + 1].clone().sub(v[i]).setLength(radius));
    path.add(new THREE.LineCurve3(from, a));
    path.add(new THREE.QuadraticBezierCurve3(a, v[i], b));
    from = b;
  }
  path.add(new THREE.LineCurve3(from, v[v.length - 1]));
  return path;
}

type Shot = { t: V3; yaw: number; pitch: number; w: number; h: number; mobile: { t: V3; w: number } };
const deg = Math.PI / 180;
const SHOTS: Shot[] = [
  { t: [0, 10.4, 0], yaw: 38, pitch: 7, w: 15, h: 25.5, mobile: { t: [0, 9, 0], w: 18.5 } },
  { t: [-0.5, B(4) + 1.5, -0.6], yaw: 34, pitch: 13, w: 13, h: 5.6, mobile: { t: [-1.6, B(4) + 1.5, -0.6], w: 7 } },
  { t: [-0.4, B(3) + 1.55, -0.8], yaw: 17, pitch: 9, w: 12.6, h: 5.4, mobile: { t: [0, B(3) + 1.5, -0.8], w: 7 } },
  { t: [0, B(2) + 1.45, -0.6], yaw: 26, pitch: 11, w: 12.8, h: 5.4, mobile: { t: [0, B(2) + 1.5, -0.6], w: 7.6 } },
  { t: [0, B(1) + 1.5, -0.6], yaw: 38, pitch: 12, w: 13, h: 5.6, mobile: { t: [0.2, B(1) + 1.5, -0.6], w: 7.4 } },
  { t: [0, B(0) + 1.5, -0.6], yaw: 22, pitch: 9, w: 12.4, h: 5.4, mobile: { t: [0, B(0) + 1.5, -0.6], w: 7.2 } },
  { t: [0, 10.8, 0], yaw: 48, pitch: 12, w: 16, h: 28, mobile: { t: [0, 9.2, 0], w: 19 } },
];

export function createFilm(canvas: HTMLCanvasElement, opts: { light: boolean; signFont: string; night: boolean }): Film {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: opts.light, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 260);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  room.dispose();
  scene.environment = env.texture;
  const fog = new THREE.Fog(0xffffff, 60, 140);
  scene.fog = fog;
  scene.background = new THREE.Color();

  const mats: Record<MatKey, THREE.Material> = {
    matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }),
    gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.05 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.75 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
  const textures: THREE.Texture[] = [];
  const rnd = randomizer(7);

  // ── Lights ────────────────────────────────────────────────────────────
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6c7ba6, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.position.set(16, 34, 26);
  sun.target.position.set(0, 9, 0);
  sun.castShadow = true;
  const shadowSize = opts.light ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 19, bottom: -19, near: 1, far: 90 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  scene.add(hemi, sun, sun.target);

  const roomTint = [0xbfd6ff, 0xffd9b8, 0xffc7ad, 0xd5e4ff, 0xffd2a1];
  const roomLights = roomTint.map((c, i) => {
    const l = new THREE.PointLight(c, 0, 8.5, 1.5);
    l.position.set(0.6, B(i) + 3, 0.7);
    scene.add(l);
    return l;
  });
  const lampMats = roomTint.map((c, i) => {
    const m = new THREE.MeshBasicMaterial({ color: c });
    for (const x of [-2.4, 2.4]) {
      const lamp = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.07, 0.24, 2, 0.03), m);
      lamp.position.set(x, B(i) + 3.6, 0.5);
      scene.add(lamp);
    }
    return { m, base: new THREE.Color(c) };
  });

  // ── Building shell ────────────────────────────────────────────────────
  const s = new Batch();
  const wallTone = [0x243f80, 0xdfe6f3, 0x2a4688, 0xcfd9ec, 0xe6ebf5];
  const floorTone = [0x31487f, 0xb8c5de, 0x9fb0d2, 0x4a5f93, WOOD];
  for (let i = 0; i < 5; i++) {
    const y = i * FH;
    s.box([10.5, 0.3, 6.5], [0, y, 0], PAPER, "matte", 0.06);
    s.box([9.8, 0.02, 5.9], [0.1, y + 0.16, 0.05], floorTone[i], "matte", 0);
    s.box([10.4, FH - 0.3, 0.2], [0, y + FH / 2, -3.1], wallTone[i], "matte", 0);
    s.box([0.2, FH - 0.3, 6.2], [-5.1, y + FH / 2, 0], wallTone[i], "matte", 0);
    s.box([0.22, FH - 0.3, 0.22], [5.05, y + FH / 2, -3.05], PAPER, "matte", 0.03);
    s.box([0.22, FH - 0.3, 0.22], [5.05, y + FH / 2, 3.05], PAPER, "matte", 0.03);
    s.box([9.8, 0.14, 0.05], [0, y + 0.24, -2.97], i % 2 ? STEEL : NAVY, "matte", 0);
    s.box([10.54, 0.07, 0.05], [0, y - 0.04, 3.26], ACCENT, "gloss", 0);
  }
  for (let x = -4.7; x < 5; x += 0.42) s.box([0.025, 0.02, 5.9], [x, B(4) + 0.012, 0.05], 0xa8733f, "matte", 0);

  // ── Characters ────────────────────────────────────────────────────────
  // Built facing +z, seated; the head and forearms move, so they stay separate.
  type Person = { head: THREE.Group; arms: THREE.Group[]; phase: number };
  const people: Person[] = [];
  const person = (x: number, y: number, z: number, ry: number, jacket: number, glasses: boolean) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    scene.add(g);
    const b = new Batch();
    // Office chair
    b.cyl(0.05, 0.05, 0.42, [0, 0.24, 0], STEEL, "metal");
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      b.box([0.34, 0.05, 0.07], [Math.cos(a) * 0.17, 0.06, Math.sin(a) * 0.17], DEEP, "gloss", 0.02, [0, -a, 0]);
    }
    b.box([0.66, 0.12, 0.62], [0, 0.5, 0], DEEP, "matte", 0.06);
    b.box([0.6, 0.78, 0.1], [0, 1.02, -0.33], DEEP, "matte", 0.05, [-0.1, 0, 0]);
    // Legs
    for (const k of [-1, 1]) {
      b.pill(0.105, 0.36, [k * 0.14, 0.66, 0.22], 0x24304f, "matte", [Math.PI / 2, 0, 0]);
      b.pill(0.09, 0.38, [k * 0.14, 0.36, 0.48], 0x24304f);
      b.box([0.15, 0.1, 0.28], [k * 0.14, 0.06, 0.54], PAPER, "gloss", 0.05);
    }
    b.pill(0.235, 0.36, [0, 1.0, -0.06], jacket, "matte", [0.06, 0, 0]);
    b.box([0.13, 0.4, 0.05], [0, 1.08, 0.165], PAPER, "matte", 0.02, [0.06, 0, 0]);
    b.cyl(0.075, 0.08, 0.14, [0, 1.42, -0.02], SKIN);
    b.build(mats, g);

    const head = new THREE.Group();
    head.position.set(0, 1.66, 0);
    const h = new Batch();
    h.box([0.38, 0.42, 0.38], [0, 0, 0], SKIN, "matte", 0.15);
    h.box([0.43, 0.2, 0.43], [0, 0.17, -0.025], HAIR, "matte", 0.09);
    h.box([0.42, 0.32, 0.16], [0, 0.05, -0.15], HAIR, "matte", 0.07);
    h.box([0.3, 0.12, 0.14], [0.05, 0.22, 0.14], HAIR, "matte", 0.06, [0, 0, 0.18]);
    h.ball(0.035, [0, -0.02, 0.2], SKIN);
    for (const k of [-1, 1]) {
      h.ball(0.022, [k * 0.085, 0.03, 0.185], HAIR, "gloss");
      h.ball(0.04, [k * 0.195, 0, 0], SKIN);
      if (glasses) h.add(new THREE.TorusGeometry(0.062, 0.011, 8, 24), HAIR, [k * 0.085, 0.03, 0.205], "gloss");
    }
    if (glasses) h.box([0.05, 0.012, 0.012], [0, 0.035, 0.21], HAIR, "gloss", 0);
    h.build(mats, head);
    g.add(head);

    const arms = [-1, 1].map((k) => {
      const arm = new THREE.Group();
      arm.position.set(k * 0.28, 1.2, 0);
      const a = new Batch();
      a.pill(0.082, 0.24, [0, -0.13, 0.05], jacket, "matte", [-0.4, 0, 0]);
      a.pill(0.07, 0.26, [-k * 0.05, -0.24, 0.29], jacket, "matte", [Math.PI / 2 - 0.08, 0, 0]);
      a.ball(0.075, [-k * 0.06, -0.23, 0.49], SKIN);
      a.build(mats, arm);
      g.add(arm);
      return arm;
    });
    people.push({ head, arms, phase: x * 3 + y });
  };

  // ── Screens ───────────────────────────────────────────────────────────
  const loader = new THREE.TextureLoader();
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const own = <T extends THREE.Texture>(t: T) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = anisotropy;
    textures.push(t);
    return t;
  };
  const panel = (map: THREE.Texture, w: number, h: number, pos: V3, rot: V3 = [0, 0, 0], level = 0.95) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map, color: new THREE.Color(level, level, level), transparent: true }),
    );
    m.position.set(...pos);
    m.rotation.set(...rot);
    scene.add(m);
    return m;
  };
  const drawn = (w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d")!);
    return own(new THREE.CanvasTexture(c));
  };
  const desktopShot = own(loader.load("/screenshots/lifeherba.webp"));
  const phoneShot = own(loader.load("/screenshots/lifeherba-mobile.webp"));

  const plant = (x: number, y: number, z: number, size = 1) => {
    s.at(x, y, z, 0, size);
    s.cyl(0.24, 0.18, 0.4, [0, 0.2, 0], PAPER, "gloss");
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4;
      const lean = 0.25 + (k % 3) * 0.24;
      s.add(
        new THREE.SphereGeometry(0.13, 12, 8).scale(1, 3.1, 0.35),
        k % 2 ? GREEN : 0x2f7a55,
        [Math.sin(a) * lean * 0.55, 0.78 + (k % 3) * 0.08, Math.cos(a) * lean * 0.55],
        "matte",
        [Math.cos(a) * lean, a, -Math.sin(a) * lean * 0.6],
      );
    }
    s.at(0, 0, 0);
  };

  // ── Floor 5: the studio ───────────────────────────────────────────────
  {
    const y = B(4);
    s.box([4.1, 0.03, 3.1], [-1.4, y + 0.025, 0.5], NAVY, "matte", 0.01);
    s.box([3.8, 0.035, 2.8], [-1.4, y + 0.026, 0.5], 0x26468f, "matte", 0.01);
    // Desk on the left wall
    s.box([1.25, 0.09, 3], [-4.25, y + 0.98, 0.35], PAPER, "gloss", 0.03);
    for (const z of [-1, 1.7]) s.box([1.05, 0.94, 0.08], [-4.25, y + 0.48, z], WOOD, "matte", 0.02);
    // Monitor, facing +x
    s.box([0.08, 1.02, 1.6], [-4.72, y + 1.85, 0.2], DEEP, "gloss", 0.03);
    s.box([0.07, 0.4, 0.14], [-4.74, y + 1.2, 0.2], STEEL, "metal", 0.02);
    s.box([0.36, 0.03, 0.6], [-4.66, y + 1.04, 0.2], STEEL, "metal", 0.01);
    panel(desktopShot, 1.5, 0.94, [-4.675, y + 1.85, 0.2], [0, Math.PI / 2, 0]);
    s.box([0.3, 0.03, 0.86], [-4.05, y + 1.045, 0.2], 0x2b3a66, "gloss", 0.01);
    s.box([0.16, 0.04, 0.11], [-4.05, y + 1.05, 0.82], PAPER, "gloss", 0.02);
    s.cyl(0.08, 0.07, 0.18, [-4.2, y + 1.12, 1.4], ACCENT, "gloss");
    // Desk lamp
    s.cyl(0.13, 0.15, 0.04, [-4.5, y + 1.05, -0.85], ACCENT, "gloss");
    s.cyl(0.018, 0.018, 0.62, [-4.42, y + 1.34, -0.85], ACCENT, "gloss", [0, 0, -0.28]);
    s.cyl(0.05, 0.15, 0.2, [-4.24, y + 1.62, -0.85], ACCENT, "gloss", [0, 0, 0.5]);
    person(-2.98, y, 0.2, -Math.PI / 2, 0x20222c, true);
    // The app on the wall screen, and on a phone beside it
    s.box([3.75, 2.4, 0.1], [0.05, y + 2.08, -2.92], DEEP, "gloss", 0.05);
    panel(desktopShot, 3.6, 2.25, [0.05, y + 2.08, -2.862]);
    s.box([1.06, 2.2, 0.1], [2.82, y + 2.08, -2.9], DEEP, "gloss", 0.05);
    panel(phoneShot, 0.96, 2.08, [2.82, y + 2.08, -2.842]);
    // Shelf of books
    s.box([1.7, 0.07, 0.4], [-3.5, y + 2.55, -2.8], WOOD, "matte", 0.02);
    const spines = [ACCENT, NAVY, PAPER, 0x3c66c4, 0xffc24d, DEEP, GREEN];
    for (let k = 0; k < 10; k++) {
      const hgt = 0.4 + rnd() * 0.16;
      s.box([0.09 + rnd() * 0.04, hgt, 0.27], [-4.2 + k * 0.135, y + 2.59 + hgt / 2, -2.8], spines[k % 7], "matte", 0.01);
    }
    s.ball(0.13, [-2.85, y + 2.72, -2.8], ACCENT, "gloss");
    // Sofa and table
    s.box([2.3, 0.34, 0.95], [2.7, y + 0.34, 0.1], 0x3458ac, "matte", 0.12);
    s.box([2.3, 0.72, 0.26], [2.7, y + 0.68, -0.38], 0x3458ac, "matte", 0.12);
    for (const x of [1.55, 3.85]) s.box([0.26, 0.56, 0.95], [x, y + 0.45, 0.1], 0x3458ac, "matte", 0.12);
    s.box([0.46, 0.42, 0.16], [2.1, y + 0.72, -0.12], ACCENT, "matte", 0.07, [-0.25, 0.1, 0.12]);
    s.box([1.3, 0.06, 0.65], [2.7, y + 0.42, 1.55], WOOD, "gloss", 0.02);
    for (const x of [2.2, 3.2]) s.box([0.06, 0.4, 0.5], [x, y + 0.2, 1.55], DEEP, "metal", 0.01);
    s.box([0.5, 0.03, 0.34], [2.6, y + 0.465, 1.5], PAPER, "matte", 0.01, [0, 0.25, 0]);
    plant(-1.95, y, -2.45, 1.15);
    plant(4.45, y, 1.9, 1.1);
  }

  // ── Floor 4: the API, exactly 288 slots ───────────────────────────────
  const slots = new THREE.InstancedMesh(
    new RoundedBoxGeometry(0.27, 0.17, 0.1, 1, 0.025),
    new THREE.MeshStandardMaterial({ roughness: 0.4 }),
    288,
  );
  const hot = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.035), new THREE.MeshBasicMaterial(), 288);
  const slotAt = (k: number): V3 => [-4.4 + (k % 24) * 0.335, B(3) + 0.98 + Math.floor(k / 24) * 0.218, -2.92];
  {
    const y = B(3);
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    s.box([8.2, 2.8, 0.08], [-0.55, y + 2.18, -2.97], DEEP, "matte", 0.04);
    for (let k = 0; k < 288; k++) {
      const [x, sy, z] = slotAt(k);
      slots.setMatrixAt(k, m.makeTranslation(x, sy, z));
      slots.setColorAt(k, c.setHex([0x35549f, 0x2c4990, 0x3f61b3][Math.floor(rnd() * 3)]));
      hot.setMatrixAt(k, m.makeTranslation(x, sy, z + 0.054));
      hot.setColorAt(k, c.setHex(0x8fb4ff));
    }
    slots.receiveShadow = true;
    scene.add(slots, hot);
    // Conveyor with the webhook gate
    s.box([7.6, 0.16, 0.95], [-0.3, y + 0.62, 0.7], DEEP, "gloss", 0.07);
    s.box([7.7, 0.1, 0.08], [-0.3, y + 0.68, 1.21], ACCENT, "gloss", 0.03);
    for (const x of [-3.6, -1.2, 1.2, 3]) s.box([0.12, 0.56, 0.7], [x, y + 0.28, 0.7], STEEL, "metal", 0.02);
    for (const z of [0.02, 1.4]) s.box([0.5, 1.5, 0.18], [0, y + 0.76, z], PAPER, "gloss", 0.06);
    s.box([0.5, 0.32, 1.56], [0, y + 1.62, 0.71], PAPER, "gloss", 0.08);
    s.box([0.02, 0.05, 1.1], [0.26, y + 1.62, 0.71], 0x59f0a0, "glow", 0);
    s.box([0.3, 0.05, 0.02], [0, y + 1.62, 1.5], 0x59f0a0, "glow", 0);
    // Card terminal
    s.box([0.7, 0.95, 0.55], [3.75, y + 0.47, 1.9], NAVY, "matte", 0.05);
    s.box([0.46, 0.1, 0.62], [3.75, y + 1.02, 1.9], DEEP, "gloss", 0.04, [0.35, 0, 0]);
    s.box([0.34, 0.012, 0.2], [3.75, y + 1.13, 1.77], 0x8ff3ff, "glow", 0, [0.35, 0, 0]);
    s.box([0.3, 0.015, 0.44], [3.75, y + 1.02, 2.26], ACCENT, "gloss", 0.005, [0.35, 0, 0]);
    plant(-4.45, y, 2.2, 1.05);
  }
  const parcels = new THREE.InstancedMesh(new RoundedBoxGeometry(0.34, 0.26, 0.34, 2, 0.04), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 6);
  parcels.frustumCulled = false;
  for (let k = 0; k < 6; k++) parcels.setColorAt(k, new THREE.Color([PAPER, 0xffc24d, 0x6f97ee][k % 3]));
  scene.add(parcels);

  // ── Floor 3: the call ─────────────────────────────────────────────────
  const arcs: THREE.InstancedMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.045, 10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(ACCENT).multiplyScalar(1.7) }),
    36,
  );
  arcs.frustumCulled = false;
  scene.add(arcs);
  {
    const y = B(2);
    const caller = (bg: string, coat: string, hair: string, long: boolean, stethoscope: boolean) =>
      drawn(512, 640, (g) => {
        g.fillStyle = bg;
        g.fillRect(0, 0, 512, 640);
        g.fillStyle = "rgba(255,255,255,.13)";
        g.beginPath();
        g.arc(256, 300, 235, 0, 7);
        g.fill();
        if (long) {
          g.fillStyle = hair;
          g.beginPath();
          g.roundRect(142, 150, 228, 330, 110);
          g.fill();
        }
        g.fillStyle = coat;
        g.beginPath();
        g.roundRect(80, 440, 352, 300, 120);
        g.fill();
        g.fillStyle = "#b97a56";
        g.beginPath();
        g.roundRect(218, 380, 76, 100, 34);
        g.fill();
        g.beginPath();
        g.ellipse(256, 292, 88, 112, 0, 0, 7);
        g.fill();
        g.fillStyle = hair;
        g.beginPath();
        g.ellipse(256, 222, 98, 66, 0, Math.PI, 0);
        g.quadraticCurveTo(256, 268, 158, 222);
        g.fill();
        g.fillStyle = "#17151a";
        for (const x of [222, 290]) {
          g.beginPath();
          g.arc(x, 292, 8, 0, 7);
          g.fill();
        }
        g.strokeStyle = "#6e3b26";
        g.lineWidth = 6;
        g.lineCap = "round";
        g.beginPath();
        g.arc(256, 326, 26, 0.35, Math.PI - 0.35);
        g.stroke();
        if (stethoscope) {
          g.strokeStyle = "#1b3470";
          g.lineWidth = 12;
          g.beginPath();
          g.moveTo(196, 450);
          g.quadraticCurveTo(206, 580, 256, 580);
          g.quadraticCurveTo(306, 580, 316, 450);
          g.stroke();
        }
        g.fillStyle = "#59f0a0";
        g.beginPath();
        g.arc(464, 48, 14, 0, 7);
        g.fill();
      });
    const booth = (x: number, ry: number, tint: number, map: THREE.Texture) => {
      s.at(x, y, -0.9, ry);
      s.cyl(0.95, 1.02, 0.14, [0, 0.07, 0], tint, "gloss");
      s.box([1.96, 2.42, 0.14], [0, 1.72, 0], DEEP, "gloss", 0.09);
      s.box([0.5, 0.4, 0.2], [0, 0.34, 0], STEEL, "metal", 0.03);
      s.cyl(0.035, 0.035, 0.03, [0, 2.86, 0.07], 0x8ff3ff, "glow", [Math.PI / 2, 0, 0]);
      s.at(0, 0, 0);
      const off = new THREE.Vector3(0, 1.72, 0.078).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      panel(map, 1.8, 2.25, [x + off.x, y + off.y, -0.9 + off.z], [0, ry, 0], 0.88);
    };
    booth(-2.95, 0.5, 0x3458ac, caller("#e8a04c", "#2c5fb8", "#17151a", true, false));
    booth(2.95, 0.02, ACCENT, caller("#2f7a68", "#f4f7fc", "#2a2320", false, true));
    // Redis: a stack of red trays between the two callers
    s.cyl(0.78, 0.86, 0.16, [0, y + 0.08, -0.9], PAPER, "gloss");
    for (let k = 0; k < 3; k++) {
      s.box([1.02, 0.2, 1.02], [0, y + 1.05 + k * 0.27, -0.9], 0xd8372a, "gloss", 0.07, [0, 0.6, 0]);
      s.box([0.2, 0.05, 1.03], [0, y + 1.05 + k * 0.27, -0.9], 0xffd9d2, "glow", 0, [0, 0.6, 0]);
    }
    s.cyl(0.1, 0.1, 0.6, [0, y + 0.45, -0.9], STEEL, "metal");
    // Acoustic panels on the back wall
    for (let k = 0; k < 13; k++) {
      const hgt = 0.7 + Math.abs(Math.sin(k * 0.9)) * 1.9;
      s.box([0.42, hgt, 0.1], [-4.2 + k * 0.7, y + 1.9, -2.94], k % 12 === 0 ? ACCENT : 0x46669f, "matte", 0.04);
    }
    s.cyl(0.34, 0.34, 0.32, [-1.5, y + 0.17, 1.95], 0xffc24d, "matte");
    s.cyl(0.34, 0.34, 0.32, [1.6, y + 0.17, 2.1], 0x6f97ee, "matte");
    plant(4.45, y, 2.2, 1);
  }

  // ── Floor 2: racks, containers, database ──────────────────────────────
  const ledCount = 5 * 11 * 6;
  const leds = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.045, 0.035), new THREE.MeshBasicMaterial(), ledCount);
  {
    const y = B(1);
    const m = new THREE.Matrix4();
    let n = 0;
    for (let r = 0; r < 5; r++) {
      const x = -1.5 + r * 1.06;
      s.box([0.98, 2.95, 0.95], [x, y + 1.48, -2.4], DEEP, "gloss", 0.03);
      for (let u = 0; u < 11; u++) {
        const uy = y + 0.28 + u * 0.245;
        s.box([0.84, 0.19, 0.04], [x, uy, -1.92], u % 5 === 3 ? 0x33508f : 0x22376c, "metal", 0.01);
        s.box([0.3, 0.02, 0.02], [x + 0.2, uy, -1.895], 0x101a3a, "matte", 0);
        for (let k = 0; k < 6; k++) leds.setMatrixAt(n++, m.makeTranslation(x - 0.35 + k * 0.065, uy, -1.892));
      }
    }
    // Overhead cable tray
    s.box([5.6, 0.06, 0.5], [0.6, y + 3.18, -2.4], STEEL, "metal", 0.01);
    ["", "", ""].forEach((_, k) => s.cyl(0.035, 0.035, 5.5, [0.6, y + 3.25, -2.53 + k * 0.12], [ACCENT, 0x6f97ee, 0xffc24d][k], "gloss", [0, 0, Math.PI / 2]));
    // Docker: a small stack of shipping containers
    const crate = (x: number, cy: number, z: number, color: number) => {
      s.box([1.75, 0.76, 0.8], [x, cy, z], color, "matte", 0.02);
      for (let k = 0; k < 9; k++) s.box([0.07, 0.62, 0.03], [x - 0.74 + k * 0.185, cy, z + 0.405], color, "gloss", 0.005);
      for (const e of [-0.86, 0.86]) s.box([0.05, 0.78, 0.83], [x + e, cy, z], 0xdbe6ff, "matte", 0.01);
      for (const e of [-0.2, 0.2]) s.cyl(0.015, 0.015, 0.66, [x + 0.895, cy, z + e], STEEL, "metal");
    };
    crate(-3.75, y + 0.4, -2.2, 0x2496ed);
    crate(-3.75, y + 0.4, -1.3, 0x1c7ac4);
    crate(-3.7, y + 1.18, -1.8, ACCENT);
    crate(-3.8, y + 1.96, -1.95, 0x2496ed);
    // Database drums
    for (const [x, z, hgt] of [[2.35, 0.85, 3], [3.75, 0.5, 4]] as const) {
      for (let k = 0; k < hgt; k++) {
        s.cyl(0.58, 0.58, 0.36, [x, y + 0.22 + k * 0.43, z], 0x6f97ee, "gloss");
        s.cyl(0.55, 0.55, 0.08, [x, y + 0.43 + k * 0.43, z], k === hgt - 1 ? PAPER : 0xa9ecff, k === hgt - 1 ? "gloss" : "glow");
      }
    }
    for (let k = 0; k < 6; k++) s.box([0.34, 0.012, 0.09], [-4.4 + k * 0.62, y + 0.022, 2.55], 0xffc24d, "matte", 0, [0, 0.7, 0]);
    scene.add(leds);
  }

  // ── Floor 1: operations ───────────────────────────────────────────────
  // One canvas holds the whole monitoring wall; it is redrawn a few times a second.
  const wallCanvas = document.createElement("canvas");
  wallCanvas.width = 1536;
  wallCanvas.height = 640;
  const wallG = wallCanvas.getContext("2d")!;
  const wallTex = own(new THREE.CanvasTexture(wallCanvas));
  const paintWall = (t: number) => {
    const g = wallG;
    g.fillStyle = "#081229";
    g.fillRect(0, 0, 1536, 640);
    for (let k = 0; k < 6; k++) {
      const x = (k % 3) * 512;
      const y = Math.floor(k / 3) * 320;
      g.save();
      g.beginPath();
      g.rect(x + 8, y + 8, 496, 304);
      g.clip();
      g.fillStyle = "#0e1c40";
      g.fillRect(x + 8, y + 8, 496, 304);
      g.strokeStyle = "rgba(143,180,255,.14)";
      g.lineWidth = 2;
      for (let q = 1; q < 5; q++) {
        g.beginPath();
        g.moveTo(x, y + q * 62);
        g.lineTo(x + 512, y + q * 62);
        g.stroke();
      }
      const color = ["#8ff3ff", "#59f0a0", "#ff7a45", "#ffc24d", "#8fb4ff", "#59f0a0"][k];
      if (k === 1 || k === 3) {
        g.fillStyle = color;
        for (let q = 0; q < 14; q++) {
          const v = 60 + 95 * (1 + Math.sin(q * 0.9 + k + t * 0.7)) * (0.7 + 0.3 * Math.sin(q * 2.3));
          g.fillRect(x + 38 + q * 32, y + 284 - v, 20, v);
        }
      } else if (k === 4) {
        for (let r = 0; r < 6; r++)
          for (let q = 0; q < 11; q++) {
            g.fillStyle = Math.sin(r * 12.9 + q * 4.1 + Math.floor(t * 0.6)) > 0.94 ? "#ff7a45" : "#2f8f68";
            g.fillRect(x + 36 + q * 41, y + 36 + r * 42, 30, 30);
          }
      } else {
        g.beginPath();
        for (let q = 0; q <= 60; q++) {
          const a = q * 0.22 + t * (0.8 + k * 0.1) + k * 2;
          const v = 160 + Math.sin(a) * 46 + Math.sin(a * 2.7) * 24 + Math.sin(a * 0.4) * 30;
          g.lineTo(x + q * 8.6, y + v);
        }
        g.strokeStyle = color;
        g.lineWidth = 7;
        g.stroke();
        g.lineTo(x + 516, y + 330);
        g.lineTo(x, y + 330);
        g.globalAlpha = 0.16;
        g.fillStyle = color;
        g.fill();
      }
      g.restore();
    }
    wallTex.needsUpdate = true;
  };
  paintWall(0);
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 20), new THREE.MeshBasicMaterial({ color: ACCENT }));
  {
    const y = B(0);
    s.box([6.5, 2.75, 0.12], [-0.4, y + 2.02, -2.92], 0x0b1738, "gloss", 0.05);
    panel(wallTex, 6.3, 2.62, [-0.4, y + 2.02, -2.852]);
    // Long desk; the operator sits with their back to the camera
    s.box([5.6, 0.1, 1.05], [-0.4, y + 0.98, -0.95], PAPER, "gloss", 0.04);
    s.box([5.4, 0.9, 0.08], [-0.4, y + 0.48, -1.35], NAVY, "matte", 0.02);
    for (const x of [-3.05, 2.25]) s.box([0.08, 0.93, 0.95], [x, y + 0.47, -0.95], WOOD, "matte", 0.02);
    for (const x of [-1.95, 1.25]) {
      s.box([1.06, 0.66, 0.05], [x, y + 1.52, -1.2], DEEP, "gloss", 0.02);
      s.box([0.96, 0.56, 0.01], [x, y + 1.52, -1.17], 0x5f86d8, "glow", 0);
      for (let k = 0; k < 4; k++) s.box([0.62 - (k % 3) * 0.16, 0.035, 0.012], [x - 0.12 - (k % 3) * 0.08, y + 1.68 - k * 0.1, -1.162], 0xe9f1ff, "glow", 0);
      s.box([0.1, 0.2, 0.05], [x, y + 1.12, -1.22], STEEL, "metal", 0.01);
      s.box([0.7, 0.03, 0.24], [x, y + 1.045, -0.72], 0x2b3a66, "gloss", 0.01);
    }
    person(-1.95, y, 0.12, Math.PI, ACCENT, false);
    person(1.25, y, 0.12, Math.PI - 0.12, 0x20222c, true);
    s.cyl(0.07, 0.06, 0.16, [-0.4, y + 1.11, -0.8], ACCENT, "gloss");
    // Beacon post, cabinet and cooler
    s.box([0.9, 1.9, 0.7], [4.2, y + 0.95, -2.5], 0x3a5699, "gloss", 0.04);
    for (let k = 0; k < 4; k++) s.box([0.7, 0.32, 0.03], [4.2, y + 0.35 + k * 0.42, -2.14], 0x4c6bb3, "matte", 0.02);
    beacon.position.set(4.2, y + 2, -2.5);
    scene.add(beacon);
    s.box([0.5, 0.95, 0.5], [-4.55, y + 0.48, -1.9], PAPER, "gloss", 0.06);
    s.cyl(0.2, 0.2, 0.45, [-4.55, y + 1.18, -1.9], 0x9fd4ff, "gloss");
    s.box([1.9, 0.36, 0.7], [3.4, y + 0.3, 1.9], 0x3458ac, "matte", 0.12);
    plant(-4.4, y, 1.9, 1.15);
  }

  // ── Roof ──────────────────────────────────────────────────────────────
  const signFrame: V3 = [0, TOP + 1.75, 1.2];
  {
    s.box([10.5, 0.3, 6.5], [0, TOP, 0], PAPER, "matte", 0.06);
    for (const [w, d, x, z] of [[10.5, 0.18, 0, -3.16], [10.5, 0.18, 0, 3.16], [0.18, 6.5, -5.16, 0], [0.18, 6.5, 5.16, 0]] as const)
      s.box([w, 0.45, d], [x, TOP + 0.35, z], PAPER, "matte", 0.04);
    s.box([10.54, 0.07, 0.05], [0, TOP - 0.04, 3.26], ACCENT, "gloss", 0);
    for (const x of [-3.6, -1.2, 1.2, 3.6]) {
      s.box([0.1, 1.6, 0.1], [x, TOP + 0.85, 1.05], DEEP, "metal", 0.01);
      s.box([0.08, 1.7, 0.08], [x, TOP + 0.85, 0.55], DEEP, "metal", 0.01, [0.6, 0, 0]);
    }
    s.box([8.8, 0.08, 0.08], [0, TOP + 1.15, 1.08], DEEP, "metal", 0.01);
    s.box([8.8, 0.08, 0.08], [0, TOP + 2.35, 1.08], DEEP, "metal", 0.01);
    // Water tank
    for (const x of [-3.9, -2.9]) for (const z of [-2.2, -1.2]) s.box([0.08, 0.9, 0.08], [x, TOP + 0.6, z], STEEL, "metal", 0.01);
    s.cyl(0.8, 0.8, 1.25, [-3.4, TOP + 1.7, -1.7], DEEP, "gloss");
    for (const k of [0, 1, 2]) s.cyl(0.83, 0.83, 0.05, [-3.4, TOP + 1.3 + k * 0.4, -1.7], NAVY, "gloss");
    s.cyl(0.24, 0.8, 0.24, [-3.4, TOP + 2.44, -1.7], DEEP, "gloss");
    // Cooling units and dish
    for (const x of [-0.6, 0.9]) {
      s.box([1.15, 0.75, 0.9], [x, TOP + 0.55, -1.9], PAPER, "matte", 0.05);
      s.cyl(0.34, 0.34, 0.04, [x, TOP + 0.94, -1.9], DEEP, "gloss");
    }
    s.cyl(0.05, 0.06, 1, [3.6, TOP + 0.6, -1.8], STEEL, "metal");
    s.add(new THREE.SphereGeometry(0.85, 28, 12, 0, Math.PI * 2, 0, 0.95), PAPER, [3.6, TOP + 0.75, -1.8], "gloss", [-0.75 + Math.PI, 0.3, 0]);
    s.cyl(0.02, 0.02, 0.7, [3.72, TOP + 1.35, -1.5], ACCENT, "gloss", [0.75, 0.3, 0]);
  }
  const signTex = drawn(2048, 320, (g) => {
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#fff";
    let px = 260;
    do g.font = `${(px -= 4)}px ${opts.signFont}`;
    while (g.measureText("ABHINAV TIWARY").width > 1980 && px > 40);
    g.fillText("ABHINAV TIWARY", 1024, 172);
  });
  const sign = panel(signTex, 9, 9 * (320 / 2048), signFrame);
  const signMat = sign.material as THREE.MeshBasicMaterial;
  signMat.side = THREE.DoubleSide;

  // ── Street ────────────────────────────────────────────────────────────
  {
    s.box([400, 0.2, 400], [0, -0.45, 0], 0x8fa0c4, "matte", 0);
    s.box([19, 0.3, 14], [0, -0.3, 0.4], 0xc6d1e6, "matte", 0.06);
    s.box([220, 0.03, 5], [0, -0.34, 11.2], 0x43547f, "matte", 0);
    for (let k = -14; k < 15; k++) s.box([1.5, 0.02, 0.13], [k * 3.4, -0.32, 11.2], PAPER, "matte", 0);
    const tree = (x: number, z: number, k: number) => {
      s.at(x, -0.15, z, k, 0.9 + rnd() * 0.45);
      s.cyl(0.1, 0.14, 1.4, [0, 0.7, 0], 0x7b5a45);
      s.add(new THREE.IcosahedronGeometry(0.95, 2), GREEN, [0, 2, 0]);
      s.add(new THREE.IcosahedronGeometry(0.66, 2), 0x4fa06e, [0.55, 1.75, 0.35]);
      s.add(new THREE.IcosahedronGeometry(0.6, 2), 0x2f7a55, [-0.5, 1.7, -0.25]);
      s.at(0, 0, 0);
    };
    [[-7.6, 4.6], [-8, 0], [-7.4, -4.6], [7.8, -4.4], [11.5, 0], [-13, 6.6], [13.5, 6], [16, -3]].forEach(([x, z], k) => tree(x, z, k));
    for (const x of [-10.5, 15]) {
      s.cyl(0.05, 0.08, 4.4, [x, 2, 7.4], DEEP, "metal");
      s.box([0.1, 0.08, 1.3], [x, 4.2, 7.9], DEEP, "metal", 0.02);
      s.box([0.2, 0.05, 0.6], [x, 4.14, 8.3], 0xffe2ad, "glow", 0.01);
    }
    s.box([1.9, 0.1, 0.55], [-3.2, 0.35, 5.7], WOOD, "matte", 0.03);
    s.box([1.9, 0.42, 0.08], [-3.2, 0.68, 5.44], WOOD, "matte", 0.03, [-0.15, 0, 0]);
    for (const x of [-3.95, -2.45]) s.box([0.08, 0.5, 0.5], [x, 0.08, 5.65], DEEP, "metal", 0.01);
  }

  // Skyline: instanced blocks, with lit windows that only show at night.
  const windowMat = new THREE.MeshBasicMaterial({ color: 0xffcf8a, transparent: true });
  {
    const spots: { x: number; z: number; w: number; h: number; d: number }[] = [];
    for (let k = 0; k < 90; k++) {
      const x = (rnd() - 0.5) * 170;
      const z = -20 - rnd() * 75;
      if (z > -34 && (Math.abs(x) < 9 || x > 12)) continue;
      spots.push({ x, z, w: 4 + rnd() * 6, h: 4 + rnd() ** 2 * 26, d: 4 + rnd() * 5 });
    }
    const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.95 }), spots.length);
    const lit: THREE.Matrix4[] = [];
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    spots.forEach((b, k) => {
      m.makeScale(b.w, b.h, b.d).setPosition(b.x, b.h / 2 - 0.4, b.z);
      blocks.setMatrixAt(k, m);
      blocks.setColorAt(k, c.setHex([0x9fb0d2, 0xb4c2de, 0x8698c0][k % 3]));
      for (let wy = 1.4; wy < b.h - 1; wy += 1.5)
        for (let wx = -b.w / 2 + 0.8; wx < b.w / 2 - 0.4; wx += 1.15)
          if (rnd() < 0.34) lit.push(new THREE.Matrix4().makeTranslation(b.x + wx, wy, b.z + b.d / 2 + 0.03));
    });
    const windows = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 0.62), windowMat, lit.length);
    lit.forEach((w, k) => windows.setMatrixAt(k, w));
    scene.add(blocks, windows);
  }

  // An auto-rickshaw working the road.
  const auto = new THREE.Group();
  {
    const a = new Batch();
    a.box([2.1, 0.5, 1.1], [0, 0.55, 0], 0x2f8a4f, "gloss", 0.14);
    a.box([0.5, 0.72, 0.8], [0.98, 0.72, 0], 0x2f8a4f, "gloss", 0.2);
    a.box([1.95, 0.16, 1.16], [-0.1, 1.72, 0], 0xffc62e, "gloss", 0.08);
    a.box([0.3, 0.95, 1.12], [-0.95, 1.25, 0], 0xffc62e, "gloss", 0.08);
    for (const z of [-0.5, 0.5]) {
      a.box([0.06, 0.8, 0.06], [0.7, 1.35, z], DEEP, "metal", 0.01, [0, 0, 0.12]);
      a.cyl(0.24, 0.24, 0.14, [-0.65, 0.24, z], HAIR, "matte", [Math.PI / 2, 0, 0]);
    }
    a.cyl(0.24, 0.24, 0.14, [0.95, 0.24, 0], HAIR, "matte", [Math.PI / 2, 0, 0]);
    a.box([0.04, 0.5, 0.86], [0.84, 1.32, 0], 0xbfe0ff, "gloss", 0.01, [0, 0, 0.12]);
    a.box([0.5, 0.4, 0.95], [-0.5, 0.95, 0], DEEP, "matte", 0.08);
    a.cyl(0.1, 0.1, 0.05, [1.24, 0.8, 0], 0xfff0c8, "glow", [0, 0, Math.PI / 2]);
    a.build(mats, auto);
    auto.traverse((o) => (o.castShadow = false));
    auto.position.set(-30, -0.33, 10.1);
    scene.add(auto);
  }

  // ── The pneumatic tube and the booking inside it ──────────────────────
  const z4 = 0.7;
  const route: V3[] = [
    [0.05, B(4) + 0.7, -2.62],
    [4.45, B(4) + 0.7, -2.62],
    [4.45, B(3) + 0.98, -2.62],
    [4.45, B(3) + 0.98, z4],
    [-4.6, B(3) + 0.98, z4],
    [-4.6, B(2) + 0.62, z4],
    [0, B(2) + 0.62, z4],
    [4.55, B(2) + 0.62, z4],
    [4.55, B(1) + 2.35, z4],
    [4.55, B(1) + 2.35, -1.4],
    [-2.3, B(1) + 2.35, -1.4],
    [-2.3, B(1) + 0.5, -1.4],
    [-2.3, B(1) + 0.5, 0.6],
    [-4.7, B(1) + 0.5, 0.6],
    [-4.7, B(0) + 3.45, 0.6],
    [-0.4, B(0) + 3.45, 0.6],
    [-0.4, B(0) + 3.45, -2.7],
  ];
  const pipe = pipePath(route, 0.42);
  const PIPE_SEG = opts.light ? 420 : 760;
  const glass = new THREE.Mesh(
    new THREE.TubeGeometry(pipe as unknown as THREE.Curve<THREE.Vector3>, PIPE_SEG, 0.15, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xcfe2ff, transparent: true, opacity: 0.3, roughness: 0.08, clearcoat: 1, depthWrite: false }),
  );
  glass.renderOrder = 2;
  const wireGeo = new THREE.TubeGeometry(pipe as unknown as THREE.Curve<THREE.Vector3>, PIPE_SEG, 0.05, 8);
  const wireMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(ACCENT).multiplyScalar(1.35) });
  const wire = new THREE.Mesh(wireGeo, wireMat);
  const packet = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.115, 0.24, 6, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.62, 0.34).multiplyScalar(2.4) }),
  );
  const packetLight = new THREE.PointLight(ACCENT, 5, 4.5, 1.8);
  packet.add(packetLight);
  scene.add(glass, wire, packet);
  // Steel collars where the tube passes a slab
  for (const [x, i, z] of [[4.45, 4, -2.62], [-4.6, 3, z4], [4.55, 2, z4], [-4.7, 1, 0.6]] as const)
    for (const dy of [0.18, -0.18]) s.cyl(0.25, 0.25, 0.07, [x, i * FH + dy, z], ACCENT, "gloss");

  // Distance along the tube at which the booking waits in each shot.
  const distanceTo = (x: number, y: number, z: number) => {
    let best = 0;
    let bestD = Infinity;
    const p = new THREE.Vector3();
    for (let k = 0; k <= 1600; k++) {
      pipe.getPointAt(k / 1600, p);
      const d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2;
      if (d < bestD) {
        bestD = d;
        best = k / 1600;
      }
    }
    return best;
  };
  const stops = [0, 0.012, distanceTo(0, B(3) + 0.98, z4), distanceTo(0, B(2) + 0.62, z4), distanceTo(1, B(1) + 2.35, -1.4), 1, 1];

  s.build(mats, scene);

  // ── Post ──────────────────────────────────────────────────────────────
  let composer: EffectComposer | null = null;
  let bloom: UnrealBloomPass | null = null;
  let target: THREE.WebGLRenderTarget | null = null;
  let output: OutputPass | null = null;
  if (!opts.light) {
    target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, target);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.4, 0.55, 1);
    output = new OutputPass();
    composer.addPass(bloom);
    composer.addPass(output);
  }

  // ── State ─────────────────────────────────────────────────────────────
  let width = 1;
  let height = 1;
  let goal = 0; // in shots, 0..6
  let pos = 0;
  let cutting = false;
  let nightTo = opts.night ? 1 : 0;
  let night = nightTo;
  let yaw = 0;
  let pitch = 0;
  let yawTo = 0;
  let pitchTo = 0;
  let time = 0;
  let wallNext = 0;
  let ledNext = 0;
  const lit = [0, 0, 0, 0, 0];
  const sky = [new THREE.Color(0xdfe7f4), new THREE.Color(0x0a1430)];
  const sunTint = [new THREE.Color(0xfff3e0), new THREE.Color(0x8fb0ff)];
  const signTint = [new THREE.Color(ACCENT), new THREE.Color(ACCENT).multiplyScalar(2)];
  const color = new THREE.Color();
  const look = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3();
  const boxes = Array.from({ length: 5 }, (_, i) => new THREE.Box3(new THREE.Vector3(-5.2, i * FH, -3.2), new THREE.Vector3(5.2, (i + 1) * FH, 3.2)));
  const ray = new THREE.Raycaster();
  const hitAt = new THREE.Vector3();

  let beside = true;
  const wideScreen = () => beside;
  const distance = (shot: Shot) => {
    const half = Math.tan((camera.fov * deg) / 2);
    const aspect = width / height;
    const wide = wideScreen();
    const w = wide ? shot.w : shot.mobile.w;
    return Math.max(w / (2 * half * aspect * (wide ? 0.66 : 1)), shot.h / (2 * half * (wide ? 0.88 : 0.62)));
  };

  // The shadow map is drawn once: nothing that casts one moves far.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const applyNight = () => {
    const n = night;
    (scene.background as THREE.Color).lerpColors(sky[0], sky[1], n);
    fog.color.copy(scene.background as THREE.Color);
    hemi.intensity = lerp(1.15, 0.3, n);
    sun.intensity = lerp(2.5, 0.5, n);
    sun.color.lerpColors(sunTint[0], sunTint[1], n);
    scene.environmentIntensity = lerp(0.42, 0.13, n);
    windowMat.opacity = n * 0.9;
    signMat.color.lerpColors(signTint[0], signTint[1], n);
    if (bloom) bloom.strength = lerp(0.12, 0.42, n);
  };
  applyNight();

  return {
    setProgress(p, cut) {
      goal = clamp(p, 0, 1) * (SHOTS.length - 1);
      cutting = cut;
    },
    setNight(on, instant) {
      nightTo = on ? 1 : 0;
      if (instant) night = nightTo;
      applyNight();
    },
    setLook(y, p) {
      yawTo = y;
      pitchTo = p;
    },
    resize(w, h, side) {
      beside = side;
      width = w;
      height = h;
      renderer.setSize(w, h, false);
      composer?.setSize(w, h);
      camera.aspect = w / h;
      // Desktop: captions on the left, building on the right. Phones: captions below.
      if (wideScreen()) camera.setViewOffset(w, h, -w * 0.16, 0, w, h);
      else camera.setViewOffset(w, h, 0, h * 0.13, w, h);
      camera.updateProjectionMatrix();
    },
    setPixelRatio(r) {
      renderer.setPixelRatio(r);
      composer?.setPixelRatio(r);
    },
    tick(dt, still) {
      if (!still) time += dt;
      const t = time;
      pos = cutting ? Math.round(goal) : damp(pos, goal, 7, dt);
      if (Math.abs(night - nightTo) > 0.001) {
        night = still ? nightTo : damp(night, nightTo, 3, dt);
        applyNight();
      }

      // Camera: hold on each shot, then glide to the next.
      const a = Math.min(Math.floor(pos), SHOTS.length - 2);
      const f = clamp((pos - a - 0.2) / 0.6, 0, 1);
      const e = f * f * f * (f * (f * 6 - 15) + 10);
      const from = SHOTS[a];
      const to = SHOTS[a + 1];
      const wide = wideScreen();
      const ta = wide ? from.t : from.mobile.t;
      const tb = wide ? to.t : to.mobile.t;
      look.set(lerp(ta[0], tb[0], e), lerp(ta[1], tb[1], e), lerp(ta[2], tb[2], e));
      const dist = Math.exp(lerp(Math.log(distance(from)), Math.log(distance(to)), e));
      yaw = still ? yawTo : damp(yaw, yawTo, 6, dt);
      pitch = still ? pitchTo : damp(pitch, pitchTo, 6, dt);
      const drift = still ? 0 : Math.sin(t * 0.22) * 1.2 + (pos - a - 0.5) * 3;
      const yw = (lerp(from.yaw, to.yaw, e) + drift) * deg + yaw;
      const pt = clamp(lerp(from.pitch, to.pitch, e) * deg + pitch, 0.02, 1.1);
      camera.position.set(
        look.x + Math.sin(yw) * Math.cos(pt) * dist,
        Math.max(0.4, look.y + Math.sin(pt) * dist),
        look.z + Math.cos(yw) * Math.cos(pt) * dist,
      );
      camera.lookAt(look);
      fog.near = dist + 14;
      fog.far = dist + 105;

      // The booking.
      const u = lerp(stops[a], stops[a + 1], e);
      pipe.getPointAt(clamp(u, 0, 1), packet.position);
      pipe.getTangentAt(clamp(u, 0.0005, 0.9995), tangent);
      packet.quaternion.setFromUnitVectors(up, tangent.normalize());
      packet.scale.setScalar(still ? 1 : 1 + Math.sin(t * 5) * 0.06);
      wireGeo.setDrawRange(0, Math.floor(u * PIPE_SEG) * 8 * 6);

      // Rooms light up as it reaches them, and all of them in the last shot.
      for (let i = 0; i < 5; i++) {
        const shot = 5 - i;
        const reached = clamp((pos - shot + 0.62) * 3, 0, 1);
        const here = clamp(1.25 - Math.abs(pos - shot), 0, 1);
        const intro = clamp(1 - pos * 1.6, 0, 1);
        const want = Math.max(0.12, reached * (0.62 + 0.38 * here), intro * (i === 4 ? 0.9 : 0.45), pos > 5.4 ? 0.85 : 0);
        lit[i] = still ? want : damp(lit[i], want, 6, dt);
        roomLights[i].intensity = lit[i] * lerp(13, 30, night);
        lampMats[i].m.color.copy(lampMats[i].base).multiplyScalar(0.25 + lit[i] * lerp(0.9, 1.5, night));
      }

      for (const p of people) {
        p.head.rotation.set(Math.sin(t * 0.9 + p.phase) * 0.05 + 0.05, Math.sin(t * 0.5 + p.phase) * 0.16, 0);
        p.arms.forEach((arm, k) => (arm.rotation.x = Math.sin(t * 9 + p.phase + k * 2.1) * 0.035 * (Math.sin(t * 0.8 + p.phase) > -0.4 ? 1 : 0)));
      }

      // Slots: a quiet shimmer, with the one that took the booking held in vermilion.
      const near = (shot: number) => Math.abs(pos - shot) < 1.1 || pos < 0.8 || pos > 5.2;
      if (near(2) && t >= ledNext - 0.05) {
        const chosen = clamp((pos - 1.55) * 4, 0, 1);
        for (let k = 0; k < 288; k++) {
          const v = 0.2 + 0.8 * Math.max(0, Math.sin(k * 12.9898 + t * (0.6 + (k % 7) * 0.17))) ** 6;
          if (k === 158) color.setHex(ACCENT).multiplyScalar(0.4 + chosen * 2.2);
          else color.setHex(0x8fb4ff).multiplyScalar(v);
          hot.setColorAt(k, color);
        }
        hot.instanceColor!.needsUpdate = true;
        slots.setColorAt(158, color.setHex(0x35549f).lerp(new THREE.Color(ACCENT), chosen));
        slots.instanceColor!.needsUpdate = true;
        const [sx, sy, sz] = slotAt(158);
        slots.setMatrixAt(158, matrix.makeTranslation(sx, sy, sz + chosen * 0.12));
        hot.setMatrixAt(158, matrix.makeTranslation(sx, sy, sz + 0.054 + chosen * 0.12));
        slots.instanceMatrix.needsUpdate = hot.instanceMatrix.needsUpdate = true;
      }
      if (near(4) && t >= ledNext) {
        for (let k = 0; k < ledCount; k++) {
          const on = Math.sin(k * 78.233 + Math.floor(t * (2 + (k % 5))) * 3.7) > -0.1;
          color.setHex(k % 13 === 0 ? 0xffb14d : k % 6 < 2 ? 0x59f0a0 : 0x7fc4ff).multiplyScalar(on ? 1.5 : 0.12);
          leds.setColorAt(k, color);
        }
        leds.instanceColor!.needsUpdate = true;
      }
      if (t >= ledNext) ledNext = t + 0.09;
      for (let k = 0; k < 6; k++) {
        const x = 3.2 - ((t * 0.55 + k * 1.2) % 7.2);
        parcels.setMatrixAt(k, matrix.makeTranslation(x, B(3) + 0.83, 1.02));
      }
      parcels.instanceMatrix.needsUpdate = true;

      // The two halves of the call, meeting over Redis.
      const live = clamp((pos - 2.5) * 3, 0, 1);
      for (let k = 0; k < 36; k++) {
        const dir = k % 2 ? 1 : -1;
        const q = (Math.floor(k / 2) / 18 + t * 0.16) % 1;
        const x = dir * lerp(-1.95, 1.95, q);
        const y = B(2) + 2.25 + Math.sin(q * Math.PI) * 0.75 + dir * 0.09;
        const size = live * Math.sin(q * Math.PI) * 1.1 + 0.001;
        arcs.setMatrixAt(k, matrix.makeScale(size, size, size).setPosition(x, y, -0.75));
      }
      arcs.instanceMatrix.needsUpdate = true;

      if (near(5) && t >= wallNext) {
        paintWall(t);
        wallNext = t + 0.12;
      }
      (beacon.material as THREE.MeshBasicMaterial).color.setHex(ACCENT).multiplyScalar(0.5 + (still ? 0.8 : Math.max(0, Math.sin(t * 2.4)) * 1.6));
      auto.position.x = -34 + ((t * 3.4 + 24) % 72);
      auto.position.y = -0.33 + Math.abs(Math.sin(t * 9)) * 0.025;

      if (composer) composer.render(dt);
      else renderer.render(scene, camera);
    },
    pick(x, y) {
      ray.setFromCamera(new THREE.Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
      let best = -1;
      let bestD = Infinity;
      boxes.forEach((b, i) => {
        const hit = ray.ray.intersectBox(b, hitAt);
        if (!hit) return;
        const d = hit.distanceTo(camera.position);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      return best;
    },
    dispose() {
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
        if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
      });
      textures.forEach((x) => x.dispose());
      sun.shadow.map?.dispose();
      bloom?.dispose();
      output?.dispose();
      composer?.dispose();
      target?.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
