import * as THREE from "three";

/**
 * Tivi: a small chibi robot drawn in code. Big glossy head, dark face screen
 * with glowing eyes and a smile, blush, a round navy body, vermilion accents
 * from the portrait palette. Primitive geometry only, no model files.
 */

const PAPER = 0xf4f7fc;
const NAVY = 0x1c3672;
const SCREEN = 0x0a1430;
const ACCENT = 0xff5a1f;
const EYE = 0x8ff3ff;
const BLUSH = 0xff8a7a;

export type TiviInput = {
  /** Where the pointer is relative to Tivi, -1..1 on each axis (screen space, y down). */
  lookX: number;
  lookY: number;
  /** Tivi's own on-screen velocity, px per second. */
  moveX: number;
  moveY: number;
  /** Page scroll speed, px per second. */
  scroll: number;
  /** Talking: the mouth opens and closes. */
  talking: boolean;
};

export type TiviScene = {
  tick(dt: number, input: TiviInput): void;
  wave(): void;
  hop(): void;
  dispose(): void;
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const damp = (cur: number, to: number, rate: number, dt: number) => cur + (to - cur) * (1 - Math.exp(-rate * dt));

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,120,60,0.9)");
  grad.addColorStop(0.35, "rgba(255,90,31,0.35)");
  grad.addColorStop(1, "rgba(255,90,31,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createTiviScene(canvas: HTMLCanvasElement, still: boolean): TiviScene {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  camera.position.set(0, 0.35, 7.3);
  camera.lookAt(0, 0.18, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a3c70, 1.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(2.5, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(ACCENT, 2.4);
  rim.position.set(-4, 2, -3);
  scene.add(rim);
  const cool = new THREE.DirectionalLight(0xa8ccff, 1.4);
  cool.position.set(4, 0, -2);
  scene.add(cool);

  const paper = new THREE.MeshPhysicalMaterial({ color: PAPER, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.18 });
  const navy = new THREE.MeshPhysicalMaterial({ color: NAVY, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 });
  const screen = new THREE.MeshPhysicalMaterial({ color: SCREEN, roughness: 0.08, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 });
  const accent = new THREE.MeshStandardMaterial({ color: ACCENT, roughness: 0.35, emissive: ACCENT, emissiveIntensity: 0.3 });
  const glow = new THREE.MeshBasicMaterial({ color: ACCENT, toneMapped: false });
  const eyeMat = new THREE.MeshBasicMaterial({ color: EYE, toneMapped: false });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const blush = new THREE.MeshBasicMaterial({ color: BLUSH, transparent: true, opacity: 0.75, toneMapped: false });
  const glowTex = glowTexture();
  const pool = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

  const disposables: { dispose(): void }[] = [paper, navy, screen, accent, glow, eyeMat, white, blush, glowTex, pool];
  const geo = <T extends THREE.BufferGeometry>(g: T) => {
    disposables.push(g);
    return g;
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(geo(g), m);
  const sphere = geo(new THREE.SphereGeometry(1, 48, 32));

  // root (hover bob, hop) > body (lean, sway) > torso, arms, neck > head
  const root = new THREE.Group();
  scene.add(root);
  const body = new THREE.Group();
  root.add(body);

  const torso = new THREE.Mesh(sphere, navy);
  torso.scale.set(0.52, 0.46, 0.46);
  torso.position.y = -0.62;
  body.add(torso);
  const belly = new THREE.Mesh(sphere, paper);
  belly.scale.set(0.24, 0.2, 0.08);
  belly.position.set(0, -0.62, 0.42);
  body.add(belly);
  const heart = new THREE.Mesh(sphere, glow);
  heart.scale.setScalar(0.055);
  heart.position.set(0, -0.62, 0.5);
  body.add(heart);

  const arm = (side: 1 | -1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.46, -0.48, 0);
    const limb = mesh(new THREE.CapsuleGeometry(0.1, 0.16, 6, 16), navy);
    limb.position.y = -0.14;
    const hand = new THREE.Mesh(sphere, paper);
    hand.scale.setScalar(0.12);
    hand.position.y = -0.3;
    pivot.add(limb, hand);
    pivot.rotation.z = side * 0.35;
    body.add(pivot);
    return pivot;
  };
  const armL = arm(-1);
  const armR = arm(1);

  const neck = new THREE.Group();
  neck.position.y = -0.2;
  body.add(neck);
  const head = new THREE.Group();
  head.position.y = 0.66;
  neck.add(head);

  const skull = new THREE.Mesh(sphere, paper);
  skull.scale.set(0.95, 0.78, 0.85);
  head.add(skull);
  const face = new THREE.Mesh(sphere, screen);
  face.scale.set(0.72, 0.5, 0.32);
  face.position.z = 0.6;
  head.add(face);

  // Eyes: a group per eye so blinking scales the glow and its sparkle together.
  const eyes = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.27, 0.05, 0.9);
    const e = new THREE.Mesh(sphere, eyeMat);
    e.scale.set(0.14, 0.16, 0.05);
    const spark = new THREE.Mesh(sphere, white);
    spark.scale.setScalar(0.042);
    spark.position.set(0.045, 0.06, 0.04);
    g.add(e, spark);
    head.add(g);
    return g;
  });

  const smile = mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 24, Math.PI), eyeMat);
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.19, 0.9);
  head.add(smile);
  const mouth = new THREE.Mesh(sphere, eyeMat); // open mouth while talking
  mouth.scale.set(0.07, 0.001, 0.02);
  mouth.position.set(0, -0.21, 0.9);
  head.add(mouth);

  for (const s of [-1, 1]) {
    const cheek = mesh(new THREE.CircleGeometry(0.075, 24), blush);
    cheek.position.set(s * 0.47, -0.13, 0.84);
    cheek.rotation.y = s * 0.55;
    head.add(cheek);
    const ear = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 32), accent);
    ear.rotation.z = Math.PI / 2;
    ear.position.x = s * 0.93;
    head.add(ear);
  }
  const stalk = mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.28, 12), navy);
  stalk.position.y = 0.88;
  head.add(stalk);
  const bulb = new THREE.Mesh(sphere, glow);
  bulb.scale.setScalar(0.1);
  bulb.position.y = 1.06;
  head.add(bulb);

  // Soft glow under it, so it reads as hovering.
  const shadow = mesh(new THREE.PlaneGeometry(1.5, 1.5), pool);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.28;
  scene.add(shadow);

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  let t = 0;
  let lx = 0;
  let ly = 0;
  let lean = 0;
  let tip = 0;
  let energy = 0;
  let nextBlink = 1.2 + Math.random() * 2;
  let blink = 0;
  let waveT = -1;
  let hopT = -1;
  let talk = 0;

  return {
    tick(dt, input) {
      dt = Math.min(dt, 1 / 20);
      t += dt;

      // Gentle head tracking; everything eases, nothing snaps.
      lx = damp(lx, clamp(input.lookX, -1, 1), 4, dt);
      ly = damp(ly, clamp(input.lookY, -1, 1), 4, dt);
      neck.rotation.y = lx * 0.6;
      neck.rotation.x = ly * 0.3;
      neck.rotation.z = -lx * 0.1;
      body.rotation.y = lx * 0.22;

      lean = damp(lean, clamp(-input.moveX * 0.0009, -0.4, 0.4), 3.5, dt);
      tip = damp(tip, clamp(input.scroll * 0.00012 + input.moveY * 0.0005, -0.25, 0.25), 3.5, dt);
      body.rotation.z = lean;
      body.rotation.x = tip;

      const speed = Math.abs(input.scroll) * 0.4 + Math.hypot(input.moveX, input.moveY);
      energy = damp(energy, clamp(speed / 900, 0, 1), 3, dt);

      let y = still ? 0 : Math.sin(t * 1.6) * 0.07;
      if (hopT >= 0) {
        hopT += dt;
        const p = Math.min(1, hopT / 0.55);
        y += Math.sin(p * Math.PI) * 0.35;
        body.scale.set(1 + Math.sin(p * Math.PI * 2) * 0.04, 1 - Math.sin(p * Math.PI * 2) * 0.04, 1);
        if (p >= 1) {
          hopT = -1;
          body.scale.set(1, 1, 1);
        }
      }
      root.position.y = y;
      shadow.scale.setScalar(1 - y * 0.6 + energy * 0.2);
      pool.opacity = 0.55 - y * 0.5 + energy * 0.35;
      bulb.scale.setScalar(0.1 * (1 + Math.sin(t * 3.5) * 0.15));
      heart.scale.setScalar(0.055 * (1 + Math.max(0, Math.sin(t * 5)) * 0.35));

      // Idle arm sway; the right arm waves on request.
      armL.rotation.z = -0.35 - (still ? 0 : Math.sin(t * 1.6 + 0.8) * 0.08) - energy * 0.3;
      let happy = 0;
      if (waveT >= 0) {
        waveT += dt;
        const p = waveT / 1.5;
        const up = p < 0.18 ? p / 0.18 : p > 0.82 ? (1 - p) / 0.18 : 1;
        const e = up * up * (3 - 2 * up);
        armR.rotation.z = 0.35 + e * (2.2 + Math.sin(waveT * 12) * 0.3);
        happy = e;
        if (p >= 1) waveT = -1;
      } else {
        armR.rotation.z = 0.35 + (still ? 0 : Math.sin(t * 1.6) * 0.08) + energy * 0.3;
      }

      if (t > nextBlink) {
        blink = 0.13;
        nextBlink = t + 2.2 + Math.random() * 3;
      }
      blink = Math.max(0, blink - dt);
      const open = blink > 0 ? 0.1 : 1 - happy * 0.5;
      for (const e of eyes) e.scale.y = damp(e.scale.y, open, 28, dt);

      talk = damp(talk, input.talking ? 1 : 0, 8, dt);
      const jaw = talk * (0.5 + 0.5 * Math.abs(Math.sin(t * 13)));
      mouth.scale.y = 0.001 + jaw * 0.06;
      smile.visible = jaw < 0.2;

      renderer.render(scene, camera);
    },
    wave() {
      waveT = 0;
    },
    hop() {
      if (!still) hopT = 0;
    },
    dispose() {
      ro.disconnect();
      for (const d of disposables) d.dispose();
      renderer.dispose();
    },
  };
}
