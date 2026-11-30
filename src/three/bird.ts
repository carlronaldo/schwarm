import * as THREE from 'three';
import { lookOf, seedOf, type Look, type Species } from '../data/species';

// Baut aus dem Steckbrief einer Art (Körperbau + Gefiederfarben) eine 3D-Figur
// im Stil einer weichen Sammelfigur. Kein Modell wird geladen – alles entsteht
// aus Kugeln, Kegeln und Kurven und wird per Vertex-Farben „befiedert“.

export type Anim = 'attack' | 'hit' | 'faint' | 'enter' | 'cheer' | 'hop';

export interface BirdRig {
  root: THREE.Group;
  species: Species;
  update(time: number, dt: number): void;
  play(anim: Anim): void;
  /** Feste Haltung für Einzelbilder: Flügelstellung, auf Wunsch im Flug (ohne Beine und Stange). */
  pose(flap: number, flying: boolean): void;
  dispose(): void;
}

const Z = new THREE.Vector3(0, 0, 1);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Pal {
  back: THREE.Color; belly: THREE.Color; breast: THREE.Color; crown: THREE.Color; face: THREE.Color;
  throat: THREE.Color; nape: THREE.Color; neck: THREE.Color; wing: THREE.Color; wingTip: THREE.Color;
  tail: THREE.Color; beak: THREE.Color; legs: THREE.Color; crest: THREE.Color;
  mask?: THREE.Color; front?: THREE.Color; wingBar?: THREE.Color; iris?: THREE.Color; cere?: THREE.Color; spots?: THREE.Color;
}

function palette(sp: Species): Pal {
  const c = sp.c;
  const col = (hex: string) => new THREE.Color(hex);
  const opt = (hex?: string) => (hex ? col(hex) : undefined);
  const back = col(c.back);
  const belly = col(c.belly);
  const breast = c.breast ? col(c.breast) : belly.clone();
  const crown = c.crown ? col(c.crown) : back.clone();
  const face = c.face ? col(c.face) : crown.clone();
  const wing = c.wing ? col(c.wing) : back.clone();
  const wingTip = c.wingTip ? col(c.wingTip) : wing.clone().multiplyScalar(0.62);
  return {
    back, belly, breast, crown, face, wing, wingTip,
    throat: c.throat ? col(c.throat) : breast.clone(),
    nape: c.nape ? col(c.nape) : crown.clone(),
    neck: c.neck ? col(c.neck) : face.clone(),
    tail: c.tail ? col(c.tail) : wing.clone().multiplyScalar(0.8),
    crest: c.crest ? col(c.crest) : crown.clone(),
    beak: col(c.beak), legs: col(c.legs),
    mask: opt(c.mask), front: opt(c.front), wingBar: opt(c.wingBar), iris: opt(c.iris), cere: opt(c.cere), spots: opt(c.spots),
  };
}

/** Färbt eine Einheitskugel abhängig von der Richtung jedes Punktes. */
function paint(geo: THREE.BufferGeometry, fn: (n: THREE.Vector3, c: THREE.Color) => void) {
  const pos = geo.getAttribute('position');
  const arr = new Float32Array(pos.count * 3);
  const n = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    n.fromBufferAttribute(pos, i).normalize();
    fn(n, c);
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
}

function tailGeometry(L: Look): THREE.BufferGeometry {
  const len = L.tailL * 0.95;
  const w1 = L.tailW * 0.5;
  const w0 = Math.min(0.17, w1 + 0.03);
  const s = new THREE.Shape();
  s.moveTo(-w0, 0);
  if (L.tailStyle === 'fork') {
    s.lineTo(-w1, len);
    s.lineTo(-w1 * 0.45, len * 0.9);
    s.lineTo(0, len * 0.5);
    s.lineTo(w1 * 0.45, len * 0.9);
    s.lineTo(w1, len);
  } else {
    s.lineTo(-w1, len * 0.8);
    s.quadraticCurveTo(-w1 * 0.9, len, 0, len);
    s.quadraticCurveTo(w1 * 0.9, len, w1, len * 0.8);
  }
  s.lineTo(w0, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 10,
  });
  g.translate(0, 0, -0.025);
  g.rotateX(-Math.PI / 2); // Länge zeigt nach hinten (−z)
  return g;
}

function beakGeometry(look: Look): THREE.BufferGeometry {
  const L = { ...look, beakL: look.beakL * 1.15, beakT: look.beakT * 1.12 };
  let g: THREE.BufferGeometry;
  if (L.beakFlat < 0.75) {
    g = new THREE.SphereGeometry(1, 20, 14);
    g.scale(L.beakT * 1.15, L.beakT * L.beakFlat * 1.3, L.beakL * 0.62);
    g.translate(0, 0, L.beakL * 0.42);
  } else {
    g = new THREE.ConeGeometry(L.beakT, L.beakL, 20, 10);
    g.rotateX(Math.PI / 2); // Spitze nach vorn (+z)
    g.translate(0, 0, L.beakL / 2);
  }
  if (L.beakBend) {
    const pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const t = clamp01(pos.getZ(i) / L.beakL);
      pos.setY(i, pos.getY(i) - L.beakBend * L.beakT * 1.1 * t * t);
    }
    g.computeVertexNormals();
  }
  return g;
}

const easeOutBack = (p: number) => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);

export function buildBird(sp: Species): BirdRig {
  const L = lookOf(sp);
  const P = palette(sp);
  const rand = rng(seedOf(sp));
  const trash: { dispose(): void }[] = [];
  const flashMats: THREE.MeshPhysicalMaterial[] = [];

  const feather = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.7, metalness: 0, sheen: 0.35, sheenRoughness: 0.55, sheenColor: new THREE.Color(0xffffff),
  });
  trash.push(feather);
  flashMats.push(feather);
  const solid = (color: THREE.Color, gloss = 0) => {
    const m = new THREE.MeshPhysicalMaterial({
      color, roughness: gloss ? 0.28 : 0.7, clearcoat: gloss, clearcoatRoughness: 0.2,
      sheen: gloss ? 0 : 0.3, sheenRoughness: 0.55, sheenColor: new THREE.Color(0xffffff),
    });
    trash.push(m);
    flashMats.push(m);
    return m;
  };
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    if (!trash.includes(geo)) trash.push(geo);
    return m;
  };

  // ── Lage des Rumpfs ──
  const cosP = Math.cos(L.pitch);
  const sinP = Math.sin(L.pitch);
  const lowest = Math.hypot(L.bodyH * cosP, L.bodyL * sinP);
  const bodyY = L.legL + lowest * 0.9;
  const toWorld = (y: number, z: number) => new THREE.Vector3(0, bodyY + y * cosP + z * sinP, -y * sinP + z * cosP);

  const bird = new THREE.Group();
  const groundParts: THREE.Object3D[] = [];

  // ── Rumpf ──
  const body = new THREE.Group();
  body.position.y = bodyY;
  body.rotation.x = -L.pitch;
  bird.add(body);
  const bodyGeo = new THREE.SphereGeometry(1, 48, 32);
  paint(bodyGeo, (n, c) => {
    c.copy(P.back).lerp(P.belly, smooth(0.28, -0.22, n.y));
    c.lerp(P.breast, smooth(0.05, 0.5, n.z) * smooth(0.55, 0.05, n.y));
  });
  const bodyMesh = mesh(bodyGeo, feather);
  bodyMesh.scale.set(L.bodyW, L.bodyH, L.bodyL);
  body.add(bodyMesh);

  if (P.spots) {
    const spotGeo = new THREE.SphereGeometry(1, 8, 6);
    const spotMat = solid(P.spots);
    for (let i = 0; i < 18; i++) {
      const dir = new THREE.Vector3((rand() * 2 - 1) * 0.8, -0.6 + rand() * 0.8, 0.25 + rand() * 0.75).normalize();
      const dot = mesh(spotGeo, spotMat, false);
      dot.position.set(dir.x * L.bodyW, dir.y * L.bodyH, dir.z * L.bodyL).multiplyScalar(0.985);
      dot.scale.setScalar(0.03 + rand() * 0.022);
      body.add(dot);
    }
  }

  // ── Flügel ──
  const wingGeo = new THREE.SphereGeometry(1, 28, 18);
  paint(wingGeo, (n, c) => {
    c.copy(P.wing);
    if (P.wingBar) c.lerp(P.wingBar, smooth(0.02, 0.12, n.z) * (1 - smooth(0.34, 0.46, n.z)));
    c.lerp(P.wingTip, smooth(-0.25, -0.75, n.z));
  });
  const wl = 0.8 * L.bodyL * L.wing;
  const wh = 0.5 * L.bodyH * Math.sqrt(L.wing);
  const wt = 0.15 * L.bodyW;
  const wings: { pivot: THREE.Group; side: number }[] = [];
  for (const side of [1, -1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * L.bodyW * 0.8, L.bodyH * 0.34, L.bodyL * 0.3);
    const w = mesh(wingGeo, feather);
    w.scale.set(wt, wh, wl);
    w.position.set(side * L.bodyW * 0.08, -wh * 0.62, -wl * 0.62);
    w.rotation.set(-0.12, side * 0.18, side * 0.06);
    pivot.add(w);
    body.add(pivot);
    wings.push({ pivot, side });
  }

  // ── Schwanz ──
  const tail = new THREE.Group();
  tail.position.set(0, L.bodyH * 0.05, -L.bodyL * 0.8);
  tail.rotation.x = L.tailAngle;
  tail.add(mesh(tailGeometry(L), solid(P.tail)));
  body.add(tail);

  // ── Kopf ──
  const anchor = toWorld(L.bodyH * 0.45, L.bodyL * 0.62);
  const headPos = anchor.clone();
  if (L.neck > 0.05) {
    headPos.add(new THREE.Vector3(0, Math.cos(L.neckLean), Math.sin(L.neckLean)).multiplyScalar(L.neck + L.head * 0.4));
    const a = anchor.clone().add(new THREE.Vector3(0, -L.neckT * 0.7, -L.neckT * 0.4));
    const k = L.neckCurve * L.neck;
    const p1 = a.clone().lerp(headPos, 0.33).add(new THREE.Vector3(0, 0, k));
    const p2 = a.clone().lerp(headPos, 0.72).add(new THREE.Vector3(0, 0, -k * 0.9));
    const curve = new THREE.CatmullRomCurve3([a, p1, p2, headPos.clone()]);
    bird.add(mesh(new THREE.TubeGeometry(curve, 28, L.neckT, 14, false), solid(P.neck)));
  } else {
    headPos.add(new THREE.Vector3(0, L.head * 0.5, L.head * 0.3));
  }

  const head = new THREE.Group();
  head.position.copy(headPos);
  bird.add(head);
  const headGeo = new THREE.SphereGeometry(1, 72, 54);
  paint(headGeo, (n, c) => {
    c.copy(P.face);
    c.lerp(P.throat, smooth(-0.2, -0.45, n.y) * smooth(-0.35, 0.1, n.z));
    if (P.mask) {
      const band = 1 - smooth(0.11, 0.23, Math.abs(n.y - 0.17));
      c.lerp(P.mask, band * smooth(0.05, 0.3, Math.abs(n.x)) * smooth(-0.75, -0.4, n.z));
    }
    c.lerp(P.crown, smooth(0.32, 0.46, n.y));
    c.lerp(P.nape, smooth(-0.25, -0.6, n.z) * smooth(-0.55, -0.15, n.y));
    if (P.front) c.lerp(P.front, smooth(0.72, 0.84, n.z));
  });
  const headMesh = mesh(headGeo, feather);
  headMesh.scale.setScalar(L.head);
  head.add(headMesh);

  // Schnabel
  const beakY = -0.1 * L.head;
  const beak = mesh(beakGeometry(L), solid(P.beak, 0.7));
  beak.position.set(0, beakY, L.head * 0.84);
  head.add(beak);
  if (P.cere) {
    const cere = mesh(new THREE.SphereGeometry(1, 14, 10), solid(P.cere, 0.5));
    cere.scale.set(L.beakT * 0.85, L.beakT * 0.6, L.beakT * 0.6);
    cere.position.set(0, beakY + L.beakT * 0.5, L.head * 0.9);
    head.add(cere);
  }

  // Augen
  const eyes: THREE.Group[] = [];
  const el = 0.2;
  const er = L.eye * L.head;
  const eyeGeo = new THREE.SphereGeometry(1, 20, 14);
  const dark = solid(new THREE.Color('#0b0b0d'), 1);
  const irisMat = P.iris ? solid(P.iris, 1) : dark;
  const glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  trash.push(glint);
  for (const side of [1, -1]) {
    const dir = new THREE.Vector3(side * Math.sin(L.eyeYaw) * Math.cos(el), Math.sin(el), Math.cos(L.eyeYaw) * Math.cos(el));
    const eye = new THREE.Group();
    eye.position.copy(dir).multiplyScalar(L.head * 0.93);
    eye.quaternion.setFromUnitVectors(Z, dir);
    const ball = mesh(eyeGeo, irisMat, false);
    ball.scale.set(er, er, er * 0.55);
    eye.add(ball);
    if (P.iris) {
      const pupil = mesh(eyeGeo, dark, false);
      pupil.scale.set(er * 0.58, er * 0.58, er * 0.3);
      pupil.position.z = er * 0.34;
      eye.add(pupil);
    }
    const g = mesh(eyeGeo, glint, false);
    g.scale.setScalar(er * 0.2);
    g.position.set(er * 0.28, er * 0.34, er * 0.5);
    eye.add(g);
    head.add(eye);
    eyes.push(eye);
  }

  // Haube / Federohren
  if (L.crest !== 'none') {
    const crestMat = solid(P.crest);
    const cone = (r: number, h: number) => {
      const g = new THREE.ConeGeometry(r, h, 12, 1);
      g.translate(0, h / 2, 0);
      return g;
    };
    const H = L.head;
    const len = L.crestL * H;
    if (L.crest === 'tuft') {
      const m = mesh(cone(0.17 * H, len * 2), crestMat);
      m.position.set(0, H * 0.78, -H * 0.3);
      m.rotation.x = -0.55;
      m.scale.z = 0.7;
      head.add(m);
    } else if (L.crest === 'swept') {
      [-0.16, 0, 0.16].forEach((x, i) => {
        const m = mesh(cone(0.15 * H, len * (i === 1 ? 2 : 1.6)), crestMat);
        m.position.set(x * H, H * 0.62, -H * 0.55);
        m.rotation.set(-1.15, 0, -x * 1.2);
        head.add(m);
      });
    } else if (L.crest === 'fan') {
      for (let i = 0; i < 7; i++) {
        const a = 0.55 - (i / 6) * 1.5;
        const m = mesh(cone(0.11 * H, len * (1.7 + Math.sin((i / 6) * Math.PI) * 0.7)), crestMat);
        m.position.set(0, Math.cos(a) * H * 0.85, Math.sin(a) * H * 0.85);
        m.rotation.x = a;
        m.scale.x = 0.55;
        head.add(m);
      }
    } else {
      for (const side of [1, -1]) {
        const m = mesh(cone(0.2 * H, len * 1.6), crestMat);
        m.position.set(side * H * 0.5, H * 0.7, -H * 0.05);
        m.rotation.z = -side * 0.4;
        m.scale.z = 0.6;
        head.add(m);
      }
    }
  }

  // ── Beine und Füße ──
  const legMat = solid(P.legs, 0.25);
  const hipY = bodyY - lowest * 0.55;
  const legGeo = new THREE.CylinderGeometry(L.legT, L.legT, hipY, 10);
  legGeo.translate(0, hipY / 2, 0);
  const toeLen = 0.2 + L.legT * 1.4;
  const toeGeo = new THREE.CapsuleGeometry(L.legT * 0.85, toeLen, 4, 8);
  toeGeo.rotateX(Math.PI / 2);
  toeGeo.translate(0, 0, toeLen / 2);
  const webGeo = new THREE.SphereGeometry(1, 12, 8);
  for (const side of [1, -1]) {
    const leg = new THREE.Group();
    leg.position.set(side * L.bodyW * 0.42, 0, 0);
    leg.add(mesh(legGeo, legMat));
    for (const a of [-0.5, 0, 0.5, Math.PI]) {
      const toe = mesh(toeGeo, legMat);
      toe.position.y = L.legT * 0.85;
      toe.rotation.y = a;
      if (a === Math.PI) toe.scale.z = 0.55;
      leg.add(toe);
    }
    if (L.web) {
      const web = mesh(webGeo, legMat);
      web.scale.set(toeLen * 0.62, L.legT * 0.5, toeLen * 0.6);
      web.position.set(0, L.legT * 0.6, toeLen * 0.62);
      leg.add(web);
    }
    bird.add(leg);
    groundParts.push(leg);
  }

  // ── Sitzstange, falls der Schwanz sonst im Boden stecken würde ──
  const model = new THREE.Group();
  model.add(bird);
  const tailBase = toWorld(L.bodyH * 0.05, -L.bodyL * 0.8);
  const tailTipY = tailBase.y + L.tailL * 0.95 * Math.sin(L.tailAngle - L.pitch);
  if (tailTipY < 0.05) {
    const lift = 0.1 - tailTipY;
    bird.position.y = lift;
    const wood = solid(new THREE.Color('#9a7250'));
    const woodLight = solid(new THREE.Color('#d9b88f'));
    const r = 0.1;
    const span = L.bodyW * 2.9;
    const bar = mesh(new THREE.CylinderGeometry(r, r, span, 16), wood);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = lift - r;
    model.add(bar);
    groundParts.push(bar);
    for (const side of [1, -1]) {
      const cap = mesh(new THREE.CylinderGeometry(r * 0.82, r * 0.82, 0.02, 16), woodLight);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(side * (span / 2 + 0.005), lift - r, 0);
      model.add(cap);
      groundParts.push(cap);
    }
    const pole = mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.95, lift - r, 14), wood);
    pole.position.y = (lift - r) / 2;
    model.add(pole);
    groundParts.push(pole);
    const foot = mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.06, 28), wood);
    foot.position.y = 0.03;
    model.add(foot);
    groundParts.push(foot);
  }

  // ── Auf einheitliche Größe bringen: Füße auf y = 0, Figur etwa 2 Einheiten groß ──
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const k = 2 / Math.max(size.y, size.z * 0.85, size.x * 1.25);
  model.scale.setScalar(k);
  model.position.set(-center.x * k, -box.min.y * k, -center.z * k);

  const anim = new THREE.Group();
  anim.add(model);
  const root = new THREE.Group();
  root.add(anim);

  // ── Bewegung ──
  const DUR: Record<Anim, number> = { attack: 0.55, hit: 0.45, faint: 0.8, enter: 0.65, cheer: 1.3, hop: 0.42 };
  const phase = rand() * 10;
  const headY = head.position.y;
  let act: { name: Anim; t: number } | null = null;
  let fainted = false;
  let blinkIn = 1 + rand() * 3;
  let blink = 0;
  let hopIn = 3 + rand() * 5;

  function update(time: number, dt: number) {
    const breath = Math.sin(time * 2.2 + phase);
    body.scale.setScalar(1 + breath * 0.012);
    head.position.y = headY + breath * 0.012;
    head.rotation.y = Math.sin(time * 0.8 + phase) * 0.24 + Math.sin(time * 2.3 + phase * 2) * 0.05;
    head.rotation.z = Math.sin(time * 0.6 + phase * 1.7) * 0.1;
    tail.rotation.x = L.tailAngle + Math.sin(time * 2.8 + phase) * 0.05;

    blinkIn -= dt;
    if (blinkIn < 0) {
      blink = 0.13;
      blinkIn = 2.2 + rand() * 3.5;
    }
    blink -= dt;
    const lid = fainted ? 0.12 : blink > 0 ? 0.12 : 1;
    for (const e of eyes) e.scale.y = lid;

    if (!act && !fainted) {
      hopIn -= dt;
      if (hopIn < 0) {
        act = { name: 'hop', t: 0 };
        hopIn = 4 + rand() * 6;
      }
    }

    let flap = Math.max(0, Math.sin(time * 1.3 + phase) - 0.96) * 6;
    let flash = 0;
    if (!fainted) {
      anim.position.set(0, 0, 0);
      anim.rotation.set(0, 0, 0);
      anim.scale.setScalar(1);
    }
    if (act) {
      act.t += dt;
      const p = Math.min(1, act.t / DUR[act.name]);
      const arc = Math.sin(p * Math.PI);
      switch (act.name) {
        case 'attack':
          anim.position.set(0, arc * 0.3, arc * 1.1);
          anim.rotation.x = arc * 0.3;
          flap = Math.abs(Math.sin(p * Math.PI * 3)) * 1.2;
          break;
        case 'hit':
          anim.position.x = Math.sin(p * 40) * 0.09 * (1 - p);
          anim.rotation.z = Math.sin(p * 32) * 0.1 * (1 - p);
          flash = 1 - p;
          break;
        case 'faint': {
          const e = p * p;
          anim.rotation.z = e * 1.4;
          anim.position.y = -e * 0.05;
          anim.scale.setScalar(1 - e * 0.3);
          fainted = true;
          break;
        }
        case 'enter':
          anim.scale.setScalar(Math.max(0.001, easeOutBack(p)));
          anim.position.y = (1 - p) * (1 - p) * 1.4;
          flap = (1 - p) * Math.abs(Math.sin(p * 16)) * 1.2;
          break;
        case 'cheer':
          anim.position.y = Math.abs(Math.sin(p * Math.PI * 3)) * 0.32;
          flap = Math.abs(Math.sin(p * Math.PI * 6)) * 1.25;
          break;
        case 'hop':
          anim.position.y = arc * 0.14;
          flap = arc * 0.5;
          break;
      }
      if (p >= 1) act = null;
    }
    for (const w of wings) w.pivot.rotation.z = w.side * flap;
    for (const m of flashMats) m.emissive.setRGB(flash * 0.85, flash * 0.12, flash * 0.1);
  }

  return {
    root,
    species: sp,
    update,
    play(name) {
      if (name !== 'faint') fainted = false;
      act = { name, t: 0 };
    },
    pose(flap, flying) {
      act = null;
      update(0.4, 0);
      for (const g of groundParts) g.visible = !flying;
      anim.rotation.x = flying ? 0.3 : 0;
      for (const w of wings) {
        w.pivot.rotation.z = w.side * flap;
        w.pivot.scale.setScalar(flying ? 1.25 : 1);
      }
    },
    dispose() {
      trash.forEach((d) => d.dispose());
    },
  };
}
