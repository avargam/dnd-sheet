/**
 * Motor de dados 3D: física de cuerpos rígidos (cannon-es) y dibujo en CSS 3D.
 *
 * Cada tirada se simula entera antes de mostrarse: los dados chocan entre sí, con el suelo y con las
 * paredes de la bandeja hasta quedar quietos. El resultado sigue estando predeterminado (se elige al
 * azar antes de lanzar): al terminar, cada dado se gira con una simetría de su propio sólido para que
 * quede arriba la cara elegida. Como el sólido es idéntico a sí mismo tras esa rotación, la trayectoria
 * que se ve es exactamente la simulada.
 *
 * Ejes: x a la derecha, y hacia quien mira, z hacia arriba (fuera del tablero). Unidades de dibujo: px.
 */
import * as CANNON from "cannon-es";

export type DieType = "d4" | "d6" | "d8" | "d10" | "d12" | "d20" | "d100";
type Kind = Exclude<DieType, "d100">;
type Key = Kind | "d10t" | "d10u";
type Vec = [number, number, number];
type Quat = [number, number, number, number]; // [w, x, y, z]

export const DICE_TYPES: DieType[] = ["d4", "d6", "d8", "d10", "d12", "d20", "d100"];
export const DIE_LOOK: Record<string, { bg: string; bg2: string; tx: string; R: number }> = {
  d4: { bg: "#8E2F1F", bg2: "#5E1D12", tx: "#FFE9C2", R: 38 },
  d6: { bg: "#EFE3C4", bg2: "#CDBB8E", tx: "#23201A", R: 34 },
  d8: { bg: "#3C6B52", bg2: "#244434", tx: "#F3EBCB", R: 38 },
  d10: { bg: "#6A4A8A", bg2: "#432C5E", tx: "#F4E8FF", R: 38 },
  d12: { bg: "#B4601C", bg2: "#7A3E0C", tx: "#FFF1D6", R: 39 },
  d20: { bg: "#2F4D94", bg2: "#1C2F5E", tx: "#F3D98B", R: 41 },
  d10t: { bg: "#2F6F7C", bg2: "#1B4650", tx: "#E8F6F4", R: 38 },
};

export interface DieLabelView { t: string; style: string }
export interface DieFaceView { o: string; i: string; labels: DieLabelView[] }
export interface DieView { id: number; faces: DieFaceView[]; style: string; shadow: string }
export interface RollResult { type: DieType; key: string; v: number }
export interface RollSummary { total: number; parts: { label: string; text: string }[] }

// ——— Vectores y cuaterniones ———
const V = {
  sub: (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a: Vec) => Math.hypot(a[0], a[1], a[2]),
  norm: (a: Vec): Vec => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
const Q = {
  mul: (a: Quat, b: Quat): Quat => [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
  ],
  norm: (q: Quat): Quat => { const l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; },
  axis: (ax: Vec, ang: number): Quat => { const s = Math.sin(ang / 2), n = V.norm(ax); return [Math.cos(ang / 2), n[0] * s, n[1] * s, n[2] * s]; },
  fromTo: (a: Vec, b: Vec): Quat => {
    const d = V.dot(a, b);
    if (d < -0.99999) { const ax: Vec = Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; return Q.axis(V.cross(a, ax), Math.PI); }
    const c = V.cross(a, b);
    return Q.norm([1 + d, c[0], c[1], c[2]]);
  },
  rotate: (q: Quat, v: Vec): Vec => {
    const [w, x, y, z] = q;
    const t = V.mul(V.cross([x, y, z], v), 2);
    return V.add(V.add(v, V.mul(t, w)), V.cross([x, y, z], t));
  },
  mat: (q: Quat) => {
    const [w, x, y, z] = q;
    return [
      1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
      2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
      2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0,
      0, 0, 0, 1,
    ].map((n) => +n.toFixed(4));
  },
};
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

// ——— Geometría de los sólidos ———
const PHI = (1 + Math.sqrt(5)) / 2;
function solidGeom(kind: Kind): { verts: Vec[]; faces: number[][] } {
  const verts: Vec[] = [];
  const faces: number[][] = [];
  if (kind === "d4") {
    verts.push([1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]);
    faces.push([0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]);
  } else if (kind === "d6") {
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) verts.push([x, y, z]);
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) faces.push(verts.map((v, i) => (v[ax] === sg ? i : -1)).filter((i) => i >= 0));
  } else if (kind === "d8") {
    verts.push([1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]);
    for (const sx of [0, 1]) for (const sy of [2, 3]) for (const sz of [4, 5]) faces.push([sx, sy, sz]);
  } else if (kind === "d20") {
    for (const a of [-1, 1]) for (const b of [-PHI, PHI]) verts.push([0, a, b], [a, b, 0], [b, 0, a]);
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
      const e = (p: number, q: number) => Math.abs(V.len(V.sub(verts[p], verts[q])) - 2) < 1e-6;
      if (e(i, j) && e(j, k) && e(i, k)) faces.push([i, j, k]);
    }
  } else if (kind === "d12") {
    const q = 1 / PHI;
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) verts.push([x, y, z]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) verts.push([0, a * q, b * PHI], [a * q, b * PHI, 0], [a * PHI, 0, b * q]);
    const normals: Vec[] = [];
    for (const a of [-1, 1]) for (const b of [-1, 1]) normals.push([a, 0, b * PHI], [a * PHI, b, 0], [0, a * PHI, b]);
    for (const n of normals) {
      const nn = V.norm(n);
      const best = Math.max(...verts.map((v) => V.dot(nn, v)));
      faces.push(verts.map((v, i) => (V.dot(nn, v) > best - 1e-6 ? i : -1)).filter((i) => i >= 0));
    }
  } else if (kind === "d10") {
    // Trapezoedro pentagonal: la altura `a` del anillo hace que cada cara (cometa) sea plana.
    const a = 0.1056;
    for (let k = 0; k < 10; k++) { const ang = (Math.PI / 5) * k; verts.push([Math.cos(ang), Math.sin(ang), k % 2 === 0 ? a : -a]); }
    verts.push([0, 0, 1], [0, 0, -1]);
    for (let i = 0; i < 5; i++) {
      faces.push([10, 2 * i, 2 * i + 1, (2 * i + 2) % 10]);
      faces.push([11, 2 * i + 1, (2 * i + 2) % 10, (2 * i + 3) % 10]);
    }
  }
  return { verts, faces };
}

/** Sólido listo para simular y dibujar: vértices en px, caras en orden antihorario visto desde fuera. */
interface Solid {
  kind: Kind;
  verts: Vec[];
  faces: { idx: number[]; c: Vec; n: Vec; val: number }[];
  /** Valor de cada vértice (solo d4, que se lee por el vértice de arriba). */
  vertVal?: number[];
  rest: number; // distancia del centro a una cara (altura al reposar)
  R: number;
}

function buildSolid(kind: Kind, R: number): Solid {
  const g = solidGeom(kind);
  const rmax = Math.max(...g.verts.map(V.len));
  const verts = g.verts.map((v) => V.mul(v, R / rmax));
  const faces = g.faces.map((idx0) => {
    const pts = idx0.map((i) => verts[i]);
    const c = V.mul(pts.reduce(V.add, [0, 0, 0] as Vec), 1 / pts.length);
    let n = V.norm(V.cross(V.sub(pts[1], pts[0]), V.sub(pts[2], pts[0])));
    if (V.dot(n, c) < 0) n = V.mul(n, -1);
    const e1 = V.norm(V.sub(pts[0], c)), e2 = V.cross(n, e1);
    const ang = (i: number) => { const d = V.sub(verts[i], c); return Math.atan2(V.dot(d, e2), V.dot(d, e1)); };
    return { idx: [...idx0].sort((x, y) => ang(x) - ang(y)), c, n, val: 0 };
  });
  // Numeración clásica: caras opuestas suman lados + 1.
  if (kind !== "d4") {
    const sides = faces.length;
    let k = 1;
    for (let i = 0; i < sides; i++) {
      if (faces[i].val) continue;
      let j = -1, best = 2;
      for (let m = 0; m < sides; m++) {
        if (m === i || faces[m].val) continue;
        const d = V.dot(faces[i].n, faces[m].n);
        if (d < best) { best = d; j = m; }
      }
      faces[i].val = k; faces[j].val = sides + 1 - k; k++;
    }
  }
  const rest = Math.min(...faces.map((f) => V.dot(f.c, f.n)));
  return { kind, verts, faces, vertVal: kind === "d4" ? verts.map((_, i) => i + 1) : undefined, rest, R };
}

/** Caras en CSS (polígonos recortados + números). En el d4 cada cara lleva los números de sus tres vértices. */
function faceViews(s: Solid, look: (typeof DIE_LOOK)[string], label: (n: number) => string): DieFaceView[] {
  return s.faces.map((f) => {
    const pts = f.idx.map((i) => s.verts[i]);
    const v = V.norm(V.sub(f.c, pts[0]));
    const u = V.cross(v, f.n);
    const xy = pts.map((p) => { const d = V.sub(p, f.c); return [V.dot(d, u), V.dot(d, v)]; });
    const S = 2 * Math.max(...xy.flat().map(Math.abs));
    const pct = (q: number[], k: number) => `${(50 + (100 * q[0] * k) / S).toFixed(2)}% ${(50 + (100 * q[1] * k) / S).toFixed(2)}%`;
    const poly = (k: number) => `polygon(${xy.map((q) => pct(q, k)).join(",")})`;
    let inr = 1e9; // distancia del centro al borde más cercano (tamaño del número)
    for (let a = 0; a < xy.length; a++) {
      const p = xy[a], q = xy[(a + 1) % xy.length], ex = q[0] - p[0], ey = q[1] - p[1];
      inr = Math.min(inr, Math.abs(ex * p[1] - ey * p[0]) / Math.hypot(ex, ey));
    }
    const m = [u[0], u[1], u[2], 0, v[0], v[1], v[2], 0, f.n[0], f.n[1], f.n[2], 0, f.c[0], f.c[1], f.c[2], 1];
    const font = (size: number) => `font-family:Alegreya,Georgia,serif;font-variant-numeric:lining-nums;font-weight:700;font-size:${size.toFixed(1)}px;color:${look.tx};line-height:1;position:absolute;left:50%;top:50%;`;

    let labels: DieLabelView[];
    if (s.vertVal) {
      labels = f.idx.map((vi, a) => {
        const [qx, qy] = xy[a];
        const rot = Math.atan2(qx, -qy);
        return { t: label(s.vertVal![vi]), style: font(inr * 0.85) + `transform:translate(-50%,-50%) translate(${(qx * 0.56).toFixed(1)}px,${(qy * 0.56).toFixed(1)}px) rotate(${rot.toFixed(3)}rad)` };
      });
    } else {
      const t = label(f.val);
      const size = Math.max(9, Math.min(26, inr * (t.length > 1 ? 1.1 : 1.45)));
      const dy = s.kind === "d8" || s.kind === "d20" ? inr * 0.12 : 0;
      // 6 y 9 se subrayan para distinguirlos
      const under = t === "6" || t === "9" ? "text-decoration:underline;text-underline-offset:2px;" : "";
      labels = [{ t, style: font(size) + under + `transform:translate(-50%,-50%) translateY(${dy.toFixed(1)}px)` }];
    }
    return {
      o: `position:absolute;left:${(-S / 2).toFixed(2)}px;top:${(-S / 2).toFixed(2)}px;width:${S.toFixed(2)}px;height:${S.toFixed(2)}px;backface-visibility:hidden;background:#B8862B;clip-path:${poly(1)};transform:matrix3d(${m.map((x) => +x.toFixed(4)).join(",")});`,
      i: `position:absolute;left:0;top:0;width:100%;height:100%;clip-path:${poly(0.9)};background:radial-gradient(circle at 38% 30%,${look.bg},${look.bg2});`,
      labels,
    };
  });
}

/**
 * Rotación del sólido sobre sí mismo que lleva la dirección `from` a `to` (ambas del cuerpo: una cara o un vértice).
 * Devuelve null si no hay ninguna (no debería pasar en dados regulares ni en el d10).
 */
export function symmetryRotation(verts: Vec[], from: Vec, to: Vec): Quat | null {
  const eps = 1e-3 * Math.max(...verts.map(V.len));
  const isVertex = (p: Vec) => verts.some((w) => V.len(V.sub(w, p)) < eps);
  const r0 = Q.fromTo(V.norm(from), V.norm(to));
  const axis = V.norm(to);
  // Un vértice de referencia que no esté sobre el eje
  const ref = verts.map((p) => Q.rotate(r0, p)).find((p) => V.len(V.cross(p, axis)) > eps * 10)!;
  const perp = (p: Vec) => V.sub(p, V.mul(axis, V.dot(p, axis)));
  for (const target of verts) {
    if (Math.abs(V.dot(target, axis) - V.dot(ref, axis)) > eps) continue;
    const a = perp(ref), b = perp(target);
    const ang = Math.atan2(V.dot(V.cross(a, b), axis), V.dot(a, b));
    const q = Q.norm(Q.mul(Q.axis(axis, ang), r0));
    if (verts.every((p) => isVertex(Q.rotate(q, p)))) return q;
  }
  return null;
}

// ——— Simulación ———
const UNIT = 10; // px por unidad de física
const TRAY = 150; // medio lado interior de la bandeja, px
const FPS = 60;
const MAX_TIME = 6;
/** Fotogramas con los que se mira si un dado se desplazó (un sexto de segundo). */
const SETTLE_WINDOW = 10;
/**
 * Gravedad en px/s². A esta escala (un d20 mide ~80 px) la real serían ~30 000: se usa menos para que la
 * tirada se pueda seguir con la vista sin parecer flotar. Las velocidades del lanzamiento escalan con √g.
 */
const GRAVITY = 6000;
const THROW = Math.sqrt(GRAVITY / 980);

interface Die {
  id: number;
  type: DieType;
  key: Key;
  solid: Solid;
  faces: DieFaceView[];
  /** Fotogramas grabados: posición (px) y orientación. */
  frames: { p: Vec; q: Quat }[];
  /** Rotación de simetría que se aplica al dibujar para que salga el resultado elegido. */
  fix: Quat;
  value: number;
}

export class DiceSim {
  private dice: Die[] = [];
  private t = 0;
  private duration = 0;
  private cache: Record<string, { solid: Solid; faces: DieFaceView[] }> = {};

  private geom(key: Key) {
    if (!this.cache[key]) {
      const kind: Kind = key === "d10t" || key === "d10u" ? "d10" : key;
      const label = key === "d10t" ? (n: number) => String((n % 10) * 10).padStart(2, "0") : key === "d10u" || key === "d10" ? (n: number) => String(n % 10) : (n: number) => String(n);
      const look = DIE_LOOK[key === "d10u" ? "d10" : key];
      const solid = buildSolid(kind, look.R);
      this.cache[key] = { solid, faces: faceViews(solid, look, label) };
    }
    return this.cache[key];
  }

  private expand(counts: Partial<Record<DieType, number>>) {
    const list: { type: DieType; key: Key }[] = [];
    for (const t of DICE_TYPES)
      for (let i = 0; i < (counts[t] ?? 0); i++) {
        if (t === "d100") list.push({ type: t, key: "d10t" }, { type: t, key: "d10u" });
        else list.push({ type: t, key: t });
      }
    return list;
  }

  /** Coloca los dados (en reposo, o en el aire si `throwIt`) y, al lanzar, simula la tirada completa. */
  spawn(counts: Partial<Record<DieType, number>>, throwIt: boolean) {
    this.dice = this.expand(counts).map((e, i) => {
      const { solid, faces } = this.geom(e.key);
      return { id: i, type: e.type, key: e.key, solid, faces, frames: [], fix: [1, 0, 0, 0], value: 0 };
    });
    this.t = 0;
    if (throwIt) this.simulate();
    else this.layout();
  }

  /** Dados quietos en espiral, apoyados sobre una cara, con un resultado al azar arriba. */
  private layout() {
    const placed: { x: number; y: number; R: number }[] = [];
    for (const d of this.dice) {
      const { solid } = d;
      const i = d.id;
      const ang = i * 2.399 + 0.6, r = 46 * Math.sqrt(i + 0.35);
      let x = Math.cos(ang) * r, y = Math.sin(ang) * r * 0.9;
      for (let it = 0; it < 30; it++) for (const o of placed) {
        const dx = x - o.x, dy = y - o.y, dist = Math.hypot(dx, dy) || 0.01, min = o.R + solid.R * 0.95;
        if (dist < min) { x += (dx / dist) * (min - dist); y += (dy / dist) * (min - dist); }
      }
      const lim = TRAY - solid.R;
      x = Math.max(-lim, Math.min(lim, x)); y = Math.max(-lim, Math.min(lim, y));
      placed.push({ x, y, R: solid.R });
      const face = pick(solid.faces);
      // El d4 se apoya sobre una cara (normal hacia abajo); los demás muestran la cara de arriba.
      const down = solid.kind === "d4";
      const q = Q.norm(Q.mul(Q.axis([0, 0, 1], rnd(0, Math.PI * 2)), Q.fromTo(face.n, down ? [0, 0, -1] : [0, 0, 1])));
      d.frames = [{ p: [x, y, solid.rest], q }];
      d.value = this.readValue(d, q);
    }
    this.duration = 0;
  }

  /** Valor que muestra el dado con orientación `q`: la cara más alta (o el vértice más alto en el d4). */
  private readValue(d: Die, q: Quat) {
    const up = (v: Vec) => Q.rotate(q, v)[2];
    const raw = d.solid.vertVal
      ? d.solid.vertVal[d.solid.verts.reduce((b, v, i) => (up(v) > up(d.solid.verts[b]) ? i : b), 0)]
      : d.solid.faces.reduce((b, f) => (up(f.n) > up(b.n) ? f : b)).val;
    // d10: la cara «0» vale 10. En el d100, decenas (00–90) y unidades (0–9); 00 + 0 = 100 se resuelve al sumar.
    return d.key === "d10t" ? (raw % 10) * 10 : d.key === "d10u" ? raw % 10 : d.key === "d10" ? raw % 10 || 10 : raw;
  }

  /** ¿Cuánto apunta hacia arriba la cara (o vértice) de arriba? 1 = plano; menos = el dado quedó montado. */
  private flatness(d: Die, q: Quat) {
    if (d.solid.vertVal) return Math.max(...d.solid.faces.map((f) => -Q.rotate(q, f.n)[2]));
    return Math.max(...d.solid.faces.map((f) => Q.rotate(q, f.n)[2]));
  }

  private simulate() {
    // Si algún dado quedó muy montado sobre otro se repite una vez; apoyos leves se aceptan (pasa con dados reales).
    if (!this.runPhysics()) this.runPhysics();
    // Resultado predeterminado: se elige al azar y se aplica girando cada dado con una simetría de su sólido.
    for (const d of this.dice) {
      const last = d.frames[d.frames.length - 1].q;
      const { solid } = d;
      if (solid.vertVal) {
        const landed = solid.verts.reduce((b, v) => (Q.rotate(last, v)[2] > Q.rotate(last, b)[2] ? v : b));
        const target = pick(solid.verts);
        d.fix = symmetryRotation(solid.verts, target, landed) ?? [1, 0, 0, 0];
      } else {
        const landed = solid.faces.reduce((b, f) => (Q.rotate(last, f.n)[2] > Q.rotate(last, b.n)[2] ? f : b));
        const target = pick(solid.faces);
        d.fix = symmetryRotation(solid.verts, target.n, landed.n) ?? [1, 0, 0, 0];
      }
      d.value = this.readValue(d, Q.mul(last, d.fix));
    }
  }

  /** Simula una tirada y graba los fotogramas. Devuelve false si algún dado no quedó plano. */
  private runPhysics(): boolean {
    const world = new CANNON.World({ gravity: new CANNON.Vec3(0, 0, -GRAVITY / UNIT) });
    world.allowSleep = true;
    (world.solver as CANNON.GSSolver).iterations = 8;
    world.broadphase = new CANNON.SAPBroadphase(world);
    const felt = new CANNON.Material("felt"), wood = new CANNON.Material("wood"), resin = new CANNON.Material("resin");
    world.addContactMaterial(new CANNON.ContactMaterial(resin, felt, { friction: 0.42, restitution: 0.32 }));
    world.addContactMaterial(new CANNON.ContactMaterial(resin, wood, { friction: 0.2, restitution: 0.55 }));
    world.addContactMaterial(new CANNON.ContactMaterial(resin, resin, { friction: 0.25, restitution: 0.45 }));

    const plane = (mat: CANNON.Material, pos: Vec, normal: Vec) => {
      const b = new CANNON.Body({ mass: 0, material: mat, shape: new CANNON.Plane() });
      b.position.set(pos[0] / UNIT, pos[1] / UNIT, pos[2] / UNIT);
      b.quaternion.setFromVectors(new CANNON.Vec3(0, 0, 1), new CANNON.Vec3(...normal));
      world.addBody(b);
    };
    plane(felt, [0, 0, 0], [0, 0, 1]);
    plane(wood, [-TRAY, 0, 0], [1, 0, 0]);
    plane(wood, [TRAY, 0, 0], [-1, 0, 0]);
    plane(wood, [0, -TRAY, 0], [0, 1, 0]);
    plane(wood, [0, TRAY, 0], [0, -1, 0]);
    plane(wood, [0, 0, 420], [0, 0, -1]); // techo invisible: nada sale de la bandeja

    const n = this.dice.length;
    const bodies = this.dice.map((d, i) => {
      const s = d.solid;
      const shape = new CANNON.ConvexPolyhedron({
        vertices: s.verts.map((v) => new CANNON.Vec3(v[0] / UNIT, v[1] / UNIT, v[2] / UNIT)),
        faces: s.faces.map((f) => f.idx),
      });
      const body = new CANNON.Body({ mass: 1, material: resin, shape, linearDamping: 0.1, angularDamping: 0.18, sleepSpeedLimit: 0.8 * THROW, sleepTimeLimit: 0.15 });
      // Salen de una cuadrícula sobre la mitad cercana, con alturas alternas para que ninguno nazca dentro de otro
      // (vecinos a ≥ 100 px), y se lanzan hacia un punto cerca del centro: chocan entre sí y se reparten.
      const cols = Math.min(n, 4), col = i % 4, row = Math.floor(i / 4);
      const x = (col - (cols - 1) / 2) * 72 + rnd(-6, 6), y = TRAY - 45 - row * 75, z = 110 + ((col + row) % 2) * 95;
      body.position.set(x / UNIT, y / UNIT, z / UNIT);
      body.quaternion.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
      const aim = V.norm([rnd(-50, 50) - x, rnd(-70, 10) - y, 0]), speed = rnd(220, 360) * THROW;
      body.velocity.set((aim[0] * speed) / UNIT, (aim[1] * speed) / UNIT, (rnd(-40, 80) * THROW) / UNIT);
      body.angularVelocity.set(rnd(-24, 24) * THROW, rnd(-24, 24) * THROW, rnd(-14, 14) * THROW);
      world.addBody(body);
      return body;
    });

    for (const d of this.dice) d.frames = [];
    const record = () => bodies.forEach((b, i) => this.dice[i].frames.push({
      p: [b.position.x * UNIT, b.position.y * UNIT, b.position.z * UNIT],
      q: [b.quaternion.w, b.quaternion.x, b.quaternion.y, b.quaternion.z],
    }));
    record();
    // Termina cuando todos llevan unos fotogramas casi quietos (lo que queda sería un temblor imperceptible).
    let frame = 0, calm = 0;
    while (frame < MAX_TIME * FPS) {
      // Pasado 1,5 s se va subiendo la amortiguación: corta el temblor de dados apilados (cannon no tiene roce de rodadura).
      if (frame > 1.5 * FPS) {
        const k = Math.min(0.95, 0.18 + (frame / FPS - 1.5) * 0.6);
        bodies.forEach((b) => { b.linearDamping = Math.max(0.1, k); b.angularDamping = k; });
      }
      world.step(1 / 120, 1 / FPS, 4);
      frame++;
      record();
      const still = bodies.every((b, i) => b.sleepState === CANNON.Body.SLEEPING
        || (b.velocity.length() < 0.8 * THROW && b.angularVelocity.length() < 0.9 * THROW)
        || this.barelyMoved(this.dice[i]));
      calm = still ? calm + 1 : 0;
      if (frame > 20 && calm >= 6) break;
    }
    this.duration = frame / FPS;
    return this.dice.every((d) => this.flatness(d, d.frames[d.frames.length - 1].q) > 0.9);
  }

  /**
   * ¿El dado casi no se movió en el último sexto de segundo? Un dado apoyado sobre otro tiembla: su velocidad
   * instantánea tiene picos, pero no se desplaza. Sin esto la tirada podía alargarse hasta MAX_TIME.
   */
  private barelyMoved(d: Die) {
    const f = d.frames;
    if (f.length <= SETTLE_WINDOW) return false;
    const a = f[f.length - 1], b = f[f.length - 1 - SETTLE_WINDOW];
    const moved = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]);
    const dot = Math.abs(a.q[0] * b.q[0] + a.q[1] * b.q[1] + a.q[2] * b.q[2] + a.q[3] * b.q[3]);
    const turned = 2 * Math.acos(Math.min(1, dot));
    return moved < 2 && turned < 0.06;
  }

  /** Avanza la reproducción `dt` segundos. Devuelve true al terminar. */
  step(dt: number) {
    this.t = Math.min(this.duration, this.t + dt);
    return this.t >= this.duration;
  }

  finish() { this.t = this.duration; }

  /** Segundos que dura la tirada simulada (para pruebas y para ajustar la animación). */
  get length() { return this.duration; }

  private pose(d: Die) {
    const f = this.t * FPS, i = Math.min(d.frames.length - 1, Math.floor(f)), j = Math.min(d.frames.length - 1, i + 1), k = f - Math.floor(f);
    const a = d.frames[i], b = d.frames[j];
    const p = V.add(V.mul(a.p, 1 - k), V.mul(b.p, k));
    let qb = b.q;
    if (a.q[0] * qb[0] + a.q[1] * qb[1] + a.q[2] * qb[2] + a.q[3] * qb[3] < 0) qb = qb.map((x) => -x) as Quat;
    const q = Q.norm(a.q.map((x, n) => x * (1 - k) + qb[n] * k) as Quat);
    return { p, q: Q.mul(q, d.fix) };
  }

  views(): DieView[] {
    return this.dice.map((d) => {
      const { p, q } = this.pose(d);
      const h = Math.max(0, p[2] - d.solid.rest);
      const sh = d.solid.R * 2.1 * (1 + h / 260);
      const a = Math.max(0.08, 0.42 - h / 380);
      return {
        id: d.id,
        faces: d.faces,
        style: `position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d;transform:translate3d(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px,${p[2].toFixed(1)}px) matrix3d(${Q.mat(q).join(",")});`,
        shadow: `position:absolute;left:50%;top:50%;width:${sh.toFixed(1)}px;height:${sh.toFixed(1)}px;margin:${(-sh / 2).toFixed(1)}px 0 0 ${(-sh / 2).toFixed(1)}px;border-radius:50%;background:radial-gradient(closest-side,rgba(35,32,26,${a.toFixed(2)}),rgba(35,32,26,0));transform:translate3d(${(p[0] + 4 + h * 0.15).toFixed(1)}px,${(p[1] + 5 + h * 0.2).toFixed(1)}px,0.5px);`,
      };
    });
  }

  results(): RollResult[] {
    return this.dice.map((d) => ({ type: d.type, key: d.key, v: d.value }));
  }
}

/** Suma y desglose; con ventaja/desventaja se queda con el mayor/menor d20. */
export function summarize(res: RollResult[], mod: number, mode?: "adv" | "dis" | "" | null): RollSummary {
  const parts: RollSummary["parts"] = [];
  let total = 0;
  for (const t of DICE_TYPES) {
    const arr = res.filter((r) => r.type === t);
    if (!arr.length) continue;
    if (t === "d100") {
      const ts = arr.filter((r) => r.key === "d10t"), us = arr.filter((r) => r.key === "d10u");
      const vals = ts.map((x, i) => { const v = x.v + (us[i].v % 10); return v === 0 ? 100 : v; });
      vals.forEach((v) => { total += v; });
      parts.push({ label: vals.length > 1 ? `${vals.length}d100` : "d100", text: vals.join(" + ") });
      continue;
    }
    const vals = arr.map((r) => r.v);
    if (t === "d20" && mode && vals.length >= 2) {
      const keep = mode === "adv" ? Math.max(...vals) : Math.min(...vals);
      total += keep;
      parts.push({ label: mode === "adv" ? "d20 ventaja" : "d20 desventaja", text: `${vals.map((v) => (v === keep ? String(v) : `(${v})`)).join(" · ")} → ${keep}` });
      continue;
    }
    vals.forEach((v) => { total += v; });
    parts.push({ label: vals.length > 1 ? `${vals.length}${t}` : t, text: vals.join(" + ") });
  }
  return { total: total + mod, parts };
}
