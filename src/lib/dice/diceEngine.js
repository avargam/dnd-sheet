// Motor de dados 3D (CSS 3D + fisica simple). Origen: prototipo aprobado 'Dados A'.
// Portado tal cual; ver diceEngine.d.ts para los tipos.
const PHI = (1 + Math.sqrt(5)) / 2;
const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
};
const DICE_TYPES = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'];
const SIDES = { d4: 4, d6: 6, d8: 8, d10: 10, d12: 12, d20: 20 };
const DIE_LOOK = {
  d4: { bg: '#8E2F1F', bg2: '#5E1D12', tx: '#FFE9C2', R: 38 },
  d6: { bg: '#EFE3C4', bg2: '#CDBB8E', tx: '#23201A', R: 34 },
  d8: { bg: '#3C6B52', bg2: '#244434', tx: '#F3EBCB', R: 38 },
  d10: { bg: '#6A4A8A', bg2: '#432C5E', tx: '#F4E8FF', R: 38 },
  d12: { bg: '#B4601C', bg2: '#7A3E0C', tx: '#FFF1D6', R: 39 },
  d20: { bg: '#2F4D94', bg2: '#1C2F5E', tx: '#F3D98B', R: 41 },
  d10t: { bg: '#2F6F7C', bg2: '#1B4650', tx: '#E8F6F4', R: 38 }
};

function solidGeom(kind) {
  let verts = [], faces = [];
  if (kind === 'd4') {
    verts = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    faces = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]];
  } else if (kind === 'd6') {
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) verts.push([x, y, z]);
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) faces.push(verts.map((v, i) => v[ax] === sg ? i : -1).filter((i) => i >= 0));
  } else if (kind === 'd8') {
    verts = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (const sx of [0, 1]) for (const sy of [2, 3]) for (const sz of [4, 5]) faces.push([sx, sy, sz]);
  } else if (kind === 'd20') {
    for (const a of [-1, 1]) for (const b of [-PHI, PHI]) { verts.push([0, a, b]); verts.push([a, b, 0]); verts.push([b, 0, a]); }
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
      const d1 = V.len(V.sub(verts[i], verts[j])), d2 = V.len(V.sub(verts[j], verts[k])), d3 = V.len(V.sub(verts[i], verts[k]));
      if (Math.abs(d1 - 2) < 1e-6 && Math.abs(d2 - 2) < 1e-6 && Math.abs(d3 - 2) < 1e-6) faces.push([i, j, k]);
    }
  } else if (kind === 'd12') {
    const q = 1 / PHI;
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) verts.push([x, y, z]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { verts.push([0, a * q, b * PHI]); verts.push([a * q, b * PHI, 0]); verts.push([a * PHI, 0, b * q]); }
    const normals = [];
    for (const a of [-1, 1]) for (const b of [-1, 1]) { normals.push([a, 0, b * PHI]); normals.push([a * PHI, b, 0]); normals.push([0, a * PHI, b]); }
    for (const n of normals) {
      const nn = V.norm(n); let best = -9;
      verts.forEach((v) => { best = Math.max(best, V.dot(nn, v)); });
      faces.push(verts.map((v, i) => V.dot(nn, v) > best - 1e-6 ? i : -1).filter((i) => i >= 0));
    }
  } else if (kind === 'd10') {
    const a = 0.1056;
    for (let k = 0; k < 10; k++) { const ang = Math.PI / 5 * k; verts.push([Math.cos(ang), Math.sin(ang), k % 2 === 0 ? a : -a]); }
    verts.push([0, 0, 1]); verts.push([0, 0, -1]);
    for (let i = 0; i < 5; i++) {
      faces.push([10, 2 * i, 2 * i + 1, (2 * i + 2) % 10]);
      faces.push([11, 2 * i + 1, (2 * i + 2) % 10, (2 * i + 3) % 10]);
    }
  }
  return { verts, faces };
}

function buildDie(kind, key, labelFn) {
  const look = DIE_LOOK[key] || DIE_LOOK[kind];
  const g = solidGeom(kind);
  let rmax = 0; g.verts.forEach((v) => { rmax = Math.max(rmax, V.len(v)); });
  const s = look.R / rmax;
  const verts = g.verts.map((v) => V.mul(v, s));
  const F = g.faces.map((idx) => {
    let pts = idx.map((i) => verts[i]);
    const c = V.mul(pts.reduce((a, b) => V.add(a, b), [0, 0, 0]), 1 / pts.length);
    let n = V.norm(V.cross(V.sub(pts[1], pts[0]), V.sub(pts[2], pts[0])));
    if (V.dot(n, c) < 0) n = V.mul(n, -1);
    const e1 = V.norm(V.sub(pts[0], c)), e2 = V.cross(n, e1);
    pts = pts.map((p) => ({ p, a: Math.atan2(V.dot(V.sub(p, c), e2), V.dot(V.sub(p, c), e1)) })).sort((x, y) => x.a - y.a).map((o) => o.p);
    return { pts, c, n };
  });
  // numeracion: caras opuestas suman sides+1
  const sides = F.length === 4 ? 4 : F.length;
  const num = new Array(F.length).fill(0);
  if (sides === 4) { F.forEach((f, i) => { num[i] = i + 1; }); }
  else {
    let k = 1;
    for (let i = 0; i < F.length; i++) {
      if (num[i]) continue;
      let j = -1, best = 2;
      for (let m = 0; m < F.length; m++) { if (m === i || num[m]) continue; const d = V.dot(F[i].n, F[m].n); if (d < best) { best = d; j = m; } }
      num[i] = k; num[j] = sides + 1 - k; k++;
    }
  }
  let rest = 1e9;
  const faces = F.map((f, i) => {
    rest = Math.min(rest, V.dot(f.c, f.n));
    const v = V.norm(V.sub(f.c, f.pts[0]));
    const u = V.cross(v, f.n);
    const xy = f.pts.map((p) => { const d = V.sub(p, f.c); return [V.dot(d, u), V.dot(d, v)]; });
    let S = 0; xy.forEach((q) => { S = Math.max(S, Math.abs(q[0]), Math.abs(q[1])); });
    S = S * 2;
    const poly = (k) => 'polygon(' + xy.map((q) => (50 + 100 * q[0] * k / S).toFixed(2) + '% ' + (50 + 100 * q[1] * k / S).toFixed(2) + '%').join(',') + ')';
    // distancia del centro al borde mas cercano (para el tamano del numero)
    let inr = 1e9;
    for (let a = 0; a < xy.length; a++) {
      const p = xy[a], q = xy[(a + 1) % xy.length]; const ex = q[0] - p[0], ey = q[1] - p[1];
      inr = Math.min(inr, Math.abs(ex * p[1] - ey * p[0]) / Math.hypot(ex, ey));
    }
    const m = [u[0], u[1], u[2], 0, v[0], v[1], v[2], 0, f.n[0], f.n[1], f.n[2], 0, f.c[0], f.c[1], f.c[2], 1];
    const t = labelFn(num[i]);
    const fs = Math.max(9, Math.min(26, inr * (t.length > 1 ? 1.1 : 1.45)));
    return {
      n: f.n, val: num[i],
      o: 'position:absolute;left:' + (-S / 2).toFixed(2) + 'px;top:' + (-S / 2).toFixed(2) + 'px;width:' + S.toFixed(2) + 'px;height:' + S.toFixed(2) + 'px;backface-visibility:hidden;background:#B8862B;clip-path:' + poly(1) + ';transform:matrix3d(' + m.map((x) => +x.toFixed(4)).join(',') + ');',
      i: 'position:absolute;left:0;top:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;clip-path:' + poly(0.9) + ';background:radial-gradient(circle at 38% 30%,' + look.bg + ',' + look.bg2 + ');',
      ns: 'font-family:Cinzel,Georgia,serif;font-weight:700;font-size:' + fs.toFixed(1) + 'px;color:' + look.tx + ';line-height:1;transform:translateY(' + (kind === 'd4' || kind === 'd8' || kind === 'd20' ? (inr * 0.12).toFixed(1) : '0') + 'px)',
      t
    };
  });
  return { faces, rest, R: look.R };
}

// cuaterniones [w,x,y,z]
const Q = {
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]],
  norm: (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; },
  axis: (ax, ang) => { const s = Math.sin(ang / 2); const n = V.norm(ax); return [Math.cos(ang / 2), n[0] * s, n[1] * s, n[2] * s]; },
  slerp: (a, b, t) => {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    let bb = b; if (d < 0) { d = -d; bb = [-b[0], -b[1], -b[2], -b[3]]; }
    if (d > 0.9995) return Q.norm(a.map((x, i) => x + (bb[i] - x) * t));
    const th = Math.acos(d), s = Math.sin(th), w1 = Math.sin((1 - t) * th) / s, w2 = Math.sin(t * th) / s;
    return a.map((x, i) => x * w1 + bb[i] * w2);
  },
  fromTo: (a, b) => {
    const d = V.dot(a, b);
    if (d < -0.99999) { const ax = Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; return Q.axis(V.cross(a, ax), Math.PI); }
    const c = V.cross(a, b); return Q.norm([1 + d, c[0], c[1], c[2]]);
  },
  mat: (q) => {
    const [w, x, y, z] = q;
    const r00 = 1 - 2 * (y * y + z * z), r01 = 2 * (x * y - z * w), r02 = 2 * (x * z + y * w);
    const r10 = 2 * (x * y + z * w), r11 = 1 - 2 * (x * x + z * z), r12 = 2 * (y * z - x * w);
    const r20 = 2 * (x * z - y * w), r21 = 2 * (y * z + x * w), r22 = 1 - 2 * (x * x + y * y);
    return [r00, r10, r20, 0, r01, r11, r21, 0, r02, r12, r22, 0, 0, 0, 0, 1].map((n) => +n.toFixed(4));
  }
};
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const rnd = (a, b) => a + Math.random() * (b - a);

// Motor de la bandeja: crea dados, los lanza y los deja asentados con el resultado elegido
class DiceSim {
  constructor() { this.dice = []; this.t = 0; this.cache = {}; this.B = 150; }
  geom(key) {
    if (this.cache[key]) return this.cache[key];
    let kind = key, label = (n) => String(n);
    if (key === 'd10t') { kind = 'd10'; label = (n) => String((n % 10) * 10).padStart(2, '0'); }
    if (key === 'd10u') { kind = 'd10'; label = (n) => String(n % 10); }
    const lookKey = key === 'd10u' ? 'd10' : key;
    this.cache[key] = buildDie(kind, lookKey, label);
    return this.cache[key];
  }
  expand(counts) {
    const list = [];
    DICE_TYPES.forEach((t) => {
      for (let i = 0; i < (counts[t] || 0); i++) {
        if (t === 'd100') { list.push({ type: 'd100', key: 'd10t' }); list.push({ type: 'd100', key: 'd10u' }); }
        else list.push({ type: t, key: t });
      }
    });
    return list;
  }
  value(d, face) {
    if (d.key === 'd10t') return (face.val % 10) * 10;
    if (d.key === 'd10u') return face.val % 10;
    return face.val;
  }
  spawn(counts, throwIt) {
    this.dice = this.expand(counts).map((e, i) => {
      const g = this.geom(e.key);
      const d = { type: e.type, key: e.key, faces: g.faces, rest: g.rest, R: g.R, id: i };
      const face = g.faces[Math.floor(Math.random() * g.faces.length)];
      d.face = face;
      const yaw = Math.random() * Math.PI * 2;
      d.qt = Q.norm(Q.mul(Q.axis([0, 0, 1], yaw), Q.fromTo(face.n, [0, 0, 1])));
      d.q = d.qt; d.qr = d.qt; d.w = [0, 0, 0]; d.vx = d.vy = d.vz = 0;
      const ang = i * 2.399 + 0.6, r = 46 * Math.sqrt(i + 0.35);
      d.x = Math.cos(ang) * r; d.y = Math.sin(ang) * r * 0.9; d.z = d.rest;
      if (throwIt) {
        d.x = rnd(-90, 90); d.y = this.B - 30; d.z = rnd(90, 170);
        d.vx = rnd(-180, 180); d.vy = -rnd(300, 520); d.vz = rnd(260, 520);
        const ax = V.norm([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]);
        const sp = rnd(16, 28); d.w = [ax[0] * sp, ax[1] * sp, ax[2] * sp];
        d.q = Q.norm([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]); d.qr = d.q;
      }
      return d;
    });
    this.t = 0;
    if (!throwIt) this.separate();
  }
  separate() {
    for (let it = 0; it < 24; it++) {
      for (let i = 0; i < this.dice.length; i++) for (let j = i + 1; j < this.dice.length; j++) {
        const a = this.dice[i], b = this.dice[j];
        let dx = b.x - a.x, dy = b.y - a.y; let dist = Math.hypot(dx, dy) || 0.01;
        const min = (a.R + b.R) * 1.0;
        if (dist < min) { const ov = (min - dist) / 2; dx /= dist; dy /= dist; a.x -= dx * ov; a.y -= dy * ov; b.x += dx * ov; b.y += dy * ov; }
      }
      const lim = this.B - 30;
      this.dice.forEach((d) => { d.x = Math.max(-lim, Math.min(lim, d.x)); d.y = Math.max(-lim, Math.min(lim, d.y)); });
    }
  }
  step(dt) {
    this.t += dt; const t = this.t;
    for (const d of this.dice) {
      d.vz -= 3200 * dt; d.z += d.vz * dt;
      if (d.z < d.rest) {
        d.z = d.rest;
        if (d.vz < -70) { d.vz = -d.vz * 0.42; d.vx *= 0.82; d.vy *= 0.82; d.w = d.w.map((k) => k * 0.68); } else d.vz = 0;
      }
      const onFloor = d.z <= d.rest + 0.6;
      if (onFloor) { const f = Math.exp(-2.4 * dt); d.vx *= f; d.vy *= f; }
      if (t > 0.9) { const f = Math.exp(-5 * dt); d.vx *= f; d.vy *= f; d.w = d.w.map((k) => k * Math.exp(-3 * dt)); }
      d.x += d.vx * dt; d.y += d.vy * dt;
      const lim = this.B - d.R * 0.85;
      if (d.x < -lim) { d.x = -lim; d.vx = Math.abs(d.vx) * 0.5; }
      if (d.x > lim) { d.x = lim; d.vx = -Math.abs(d.vx) * 0.5; }
      if (d.y < -lim) { d.y = -lim; d.vy = Math.abs(d.vy) * 0.5; }
      if (d.y > lim) { d.y = lim; d.vy = -Math.abs(d.vy) * 0.5; }
      const dq = Q.mul([0, d.w[0], d.w[1], d.w[2]], d.q);
      d.q = Q.norm(d.q.map((x, i) => x + 0.5 * dt * dq[i]));
      if (!onFloor) d.w = d.w.map((k) => k * Math.exp(-0.15 * dt)); else d.w = d.w.map((k) => k * Math.exp(-1.2 * dt));
      if (t > 1.15) d.z += (d.rest - d.z) * Math.min(1, 12 * dt);
    }
    for (let i = 0; i < this.dice.length; i++) for (let j = i + 1; j < this.dice.length; j++) {
      const a = this.dice[i], b = this.dice[j];
      let dx = b.x - a.x, dy = b.y - a.y; const dist = Math.hypot(dx, dy) || 0.01;
      const min = (a.R + b.R) * 0.9;
      if (dist < min && Math.abs(a.z - b.z) < (a.R + b.R) * 0.7) {
        dx /= dist; dy /= dist; const ov = (min - dist) / 2;
        a.x -= dx * ov; a.y -= dy * ov; b.x += dx * ov; b.y += dy * ov;
        const rv = (a.vx - b.vx) * dx + (a.vy - b.vy) * dy;
        if (rv > 0) { const imp = rv * 0.85; a.vx -= dx * imp; a.vy -= dy * imp; b.vx += dx * imp; b.vy += dy * imp; }
        a.w = a.w.map((k, n) => k + rnd(-3, 3)); b.w = b.w.map((k) => k + rnd(-3, 3));
      }
    }
    const s = smooth((t - 0.75) / 1.0);
    for (const d of this.dice) d.qr = Q.slerp(d.q, d.qt, s);
    return t >= 1.9;
  }
  finish() {
    for (const d of this.dice) { d.q = d.qt; d.qr = d.qt; d.z = d.rest; d.vx = d.vy = d.vz = 0; d.w = [0, 0, 0]; }
    this.separate();
  }
  views() {
    return this.dice.map((d) => {
      const m = Q.mat(d.qr);
      const sh = d.R * 2.1 * (1 + Math.max(0, d.z - d.rest) / 260);
      const a = Math.max(0.08, 0.42 - Math.max(0, d.z - d.rest) / 380);
      return {
        id: d.id, faces: d.faces,
        style: 'position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d;transform:translate3d(' + d.x.toFixed(1) + 'px,' + d.y.toFixed(1) + 'px,' + d.z.toFixed(1) + 'px) matrix3d(' + m.join(',') + ');',
        shadow: 'position:absolute;left:50%;top:50%;width:' + sh.toFixed(1) + 'px;height:' + sh.toFixed(1) + 'px;margin:' + (-sh / 2).toFixed(1) + 'px 0 0 ' + (-sh / 2).toFixed(1) + 'px;border-radius:50%;background:radial-gradient(closest-side,rgba(35,32,26,' + a.toFixed(2) + '),rgba(35,32,26,0));transform:translate3d(' + (d.x + 4).toFixed(1) + 'px,' + (d.y + 5).toFixed(1) + 'px,0.5px);'
      };
    });
  }
  results() {
    return this.dice.map((d) => ({ type: d.type, key: d.key, v: this.value(d, d.face) }));
  }
}

function summarize(res, mod, mode) {
  // res: [{type,key,v}]. Devuelve {total, parts:[{label,text}], ...}
  const parts = []; let total = 0;
  const byType = {};
  DICE_TYPES.forEach((t) => { byType[t] = res.filter((r) => r.type === t); });
  DICE_TYPES.forEach((t) => {
    const arr = byType[t]; if (!arr.length) return;
    if (t === 'd100') {
      const tens = arr.find((r) => r.key === 'd10t'), un = arr.find((r) => r.key === 'd10u');
      // pares tens+unidades
      const ts = arr.filter((r) => r.key === 'd10t'), us = arr.filter((r) => r.key === 'd10u');
      const vals = ts.map((x, i) => { const v = x.v + us[i].v; return v === 0 ? 100 : v; });
      vals.forEach((v) => { total += v; });
      parts.push({ label: vals.length > 1 ? vals.length + 'd100' : 'd100', text: vals.join(' + ') });
      return;
    }
    let vals = arr.map((r) => r.v);
    if (t === 'd20' && mode && vals.length >= 2 && (mode === 'adv' || mode === 'dis')) {
      const keep = mode === 'adv' ? Math.max.apply(null, vals) : Math.min.apply(null, vals);
      total += keep;
      parts.push({ label: mode === 'adv' ? 'd20 ventaja' : 'd20 desventaja', text: vals.map((v) => (v === keep ? v : '(' + v + ')')).join(' · ') + ' → ' + keep });
      return;
    }
    vals.forEach((v) => { total += v; });
    parts.push({ label: vals.length > 1 ? vals.length + t : t, text: vals.join(' + ') });
  });
  total += mod;
  return { total, parts };
}

export { DiceSim, summarize, DICE_TYPES, DIE_LOOK };
