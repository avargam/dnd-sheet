// Divide cada floritura (scripts/flourishes/source/<clase>.svg, 390×784) en piezas que Parchment.tsx apila para que
// la enredadera llegue de arriba abajo en páginas de cualquier alto (docs/PLAN-UI.md, fase 3):
//
//   src/assets/flourishes/<clase>/{top,mid,bottom}-{left,right}.svg          oro (y crema)
//   src/assets/flourishes/<clase>/{top,mid,bottom}-{left,right}-accent.svg   lo que iba en lapislázuli: Parchment lo
//                                                                            usa de máscara y lo pinta con --accent
//   src/assets/flourishes/pieces.json                                        altos de cada pieza
//
// Cada mitad (izquierda x 0–195, derecha x 195–390) tiene una tapa superior, un tramo medio que se repite y una tapa
// inferior. El tramo se corta donde el tallo vuelve a la misma x con la misma pendiente, así la unión no se ve; los
// motivos que cruzan el corte del tramo se quitan. Las tapas conservan enteros los motivos que asoman sobre el tramo
// (por eso se pintan M unidades más largas y se solapan con él).
//
// En el original, cada lado tiene un tallo largo y, en la otra punta, una esquina corta, con un hueco entre ambos.
// La tapa de ese extremo se queda solo con la esquina (lo que toca el borde sin huecos de más de GAP unidades): si
// arrastrara el hueco, en la app la enredadera quedaría cortada; así el tramo que se repite llena ese alto. Para que
// el tallo de la esquina siga en el del tramo, la tapa lleva un conector: una curva del mismo trazo que sale del
// extremo del tallo de la esquina con su dirección y llega al tallo del tramo con la suya.
//
// De paso: quita los puntos azules sueltos de las esquinas y simplifica las polilíneas (menos peso).
//
//   node scripts/flourishes/split.mjs
import { chromium } from "playwright";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "../..");
const SRC = join(ROOT, "scripts/flourishes/source");
const OUT = join(ROOT, "src/assets/flourishes");
const W = 390, H = 784, HALF = W / 2;
/** Solape (en unidades del SVG) entre una tapa y el tramo: lo que un motivo de la tapa puede asomar. */
const M = 14;
const BLUE = "#27407A", CREAM = "#FFF8E6", GOLD = "#A97A1F";

/** Dónde puede ir el tramo en cada lado: dentro del tallo y lejos de las esquinas. */
const TILE_RANGE = { left: [440, 735], right: [70, 420] };
const TILE_H = [140, 300];
/** Hueco vertical (en unidades) que separa la esquina del resto del lado. */
const GAP = 25;

/**
 * Clases cuyo original no lleva nada en lapislázuli (solo los puntos de las esquinas, que se quitan): sin esto, su
 * floritura no tendría acento y no tomaría el color del personaje. Cada una pasa al acento un motivo propio, que se
 * reconoce por un trozo de su marcado (las hojas <path>/<circle>/<ellipse> que lo contienen se pintan en azul).
 */
const ACCENT_MOTIFS = {
  barbaro: ['d="M0 0C2-2 5-5 9-7C7-3 4-1 0 0Z"', 'd="M0-7V7M0-3L5-7M0 1L5-3"'], // espinas y runas
  clerigo: ['d="M0-6C1-1.5 1.5-1 6 0C1.5 1 1 1.5 0 6C-1 1.5-1.5 1-6 0C-1.5-1-1-1.5 0-6Z"'], // estrellas
  explorador: ['<ellipse cx="6" cy="0" rx="5" ry="3.6"'], // bayas
  monje: ['d="M0 0C0-7 9-7 9 0C9 6 2 6 2 1"'], // espirales
  paladin: ['d="M0-6C1-1.5 1.5-1 6 0C1.5 1 1 1.5 0 6C-1 1.5-1.5 1-6 0C-1.5-1-1-1.5 0-6Z"'], // estrellas
  picaro: ['<circle cx="3" cy="0" r="3.2"', 'd="M6.2 0H20M16 0V4M19 0V3"'], // llaves
};

/** Pinta en lapislázuli las hojas de los motivos de ACCENT_MOTIFS[id]. */
const accentMotifs = (id, svg) => (ACCENT_MOTIFS[id] ?? []).reduce(
  (s, mark) => s.replace(/<(path|circle|ellipse)\b[^>]*?\/>/g, (leaf) => (leaf.includes(mark) ? leaf.replaceAll(GOLD, BLUE) : leaf)),
  svg,
);

// ——— Limpieza ———

const CORNER_DOT = /<circle cx="12" cy="12" r="2\.4" fill="#27407A"\/>/g;

/** Ramer–Douglas–Peucker sobre una polilínea. */
function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  let max = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / len;
    if (d > max) { max = d; at = i; }
  }
  return max <= eps ? [a, b] : [...rdp(pts.slice(0, at + 1), eps).slice(0, -1), ...rdp(pts.slice(at), eps)];
}

const POLY = /^M[-\d. ]+(?:L[-\d. ]+)+$/;
const parsePoly = (d) => d.slice(1).split("L").map((p) => p.trim().split(/\s+/).map(Number));
const fmt = (n) => String(Math.round(n * 10) / 10);
const polyD = (runs) => runs.map((r) => "M" + r.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join(" L")).join(" ");

const simplify = (svg) => svg
  .replace(/ d="([^"]+)"/g, (m, d) => (POLY.test(d) ? ` d="${polyD([rdp(parsePoly(d), 0.3)])}"` : m))
  .replace(/ (opacity|fill-opacity)="1"/g, "") // valores por defecto
  .replace(/ transform="translate\(0 0\)"/g, "");

// ——— Elementos de primer nivel ———

function topLevel(body) {
  const out = [];
  let depth = 0, start = 0;
  for (const m of body.matchAll(/<(\/?)([a-z]+)[^>]*?(\/?)>/g)) {
    const [, close, , self] = m;
    if (close) { depth--; if (depth === 0) out.push(body.slice(start, m.index + m[0].length)); continue; }
    if (depth === 0) start = m.index;
    if (self) { if (depth === 0) out.push(m[0]); } else depth++;
  }
  return out;
}

/** Caja de cada elemento en coordenadas del SVG (la calcula el navegador, con sus transformaciones). */
async function boxes(page, body) {
  await page.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" fill="none">${body}</svg></body>`);
  return page.evaluate(() => [...document.querySelector("svg").children].map((el) => {
    const b = el.getBBox(), m = el.getCTM();
    const pts = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]]
      .map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { x0: Math.min(...xs) - 1, x1: Math.max(...xs) + 1, y0: Math.min(...ys) - 1, y1: Math.max(...ys) + 1 };
  }));
}

// ——— Corte del tramo ———

function xAt(stem, y) {
  for (let i = 1; i < stem.length; i++) {
    const [x0, y0] = stem[i - 1], [x1, y1] = stem[i];
    if ((y - y0) * (y - y1) <= 0 && y0 !== y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
  }
  return NaN;
}
const slopeAt = (stem, y) => (xAt(stem, y + 3) - xAt(stem, y - 3)) / 6;

function chooseCut(stem, motifs, [lo, hi]) {
  let best = null;
  for (let h = TILE_H[0]; h <= TILE_H[1]; h += 0.5) {
    for (let a = lo; a + h <= hi; a += 0.5) {
      const b = a + h;
      const dx = Math.abs(xAt(stem, a) - xAt(stem, b));
      const ds = Math.abs(slopeAt(stem, a) - slopeAt(stem, b));
      if (!(dx < 0.4 && ds < 0.15)) continue;
      const crossing = motifs.filter((e) => (e.y0 < a && e.y1 > a) || (e.y0 < b && e.y1 > b)).length;
      const inside = motifs.filter((e) => e.y0 >= a && e.y1 <= b).length;
      // Pocas pérdidas en los cortes, unión limpia y, a igualdad, un tramo largo con variedad de motivos.
      const cost = crossing * 2 + dx * 4 + ds * 8 - Math.min(inside, 12) * 0.15 - h / 400;
      if (!best || cost < best.cost) best = { a, b, h, cost, crossing, inside };
    }
  }
  if (!best) throw new Error("No hay un corte limpio para el tramo");
  return best;
}

/**
 * Dónde acaba el bloque de dibujo que toca el borde: la tapa superior (desde 0 hacia `limit`) o la inferior (desde H
 * hacia `limit`). Une los altos de los elementos (recortados a la franja) mientras no haya un hueco de más de GAP.
 */
function cornerEnd(els, limit, fromTop) {
  const spans = els
    .map((e) => (fromTop ? [Math.max(e.y0, 0), Math.min(e.y1, limit)] : [H - Math.min(e.y1, H), H - Math.max(e.y0, limit)]))
    .filter(([a, b]) => b > a)
    .sort((p, q) => p[0] - q[0]);
  let end = 0;
  for (const [a, b] of spans) {
    if (a > end + GAP) break;
    end = Math.max(end, b);
  }
  const reach = fromTop ? limit : H - limit;
  return fromTop ? Math.min(end, reach) : H - Math.min(end, reach);
}

/**
 * Curva que une el extremo del tallo de la esquina (la polilínea más larga de la tapa, junto al borde) con el tallo
 * del tramo a la altura `ty` de la tapa, que en la app cae a `ty - cut + a` del tramo. "" si no hay tallo de esquina.
 */
function joint(els, side, cut, ty, stem, a) {
  const near = (x) => (side === "left" ? x < 40 : x > W - 40);
  // Polilíneas sin transformar (sueltas o dentro de un <g> sin transform) que bajan junto al borde.
  const corner = els
    .filter((e) => !e.stem && e.y1 <= cut + 2 && !/^<g[^>]*transform=/.test(e.markup))
    .flatMap((e) => [...e.markup.matchAll(/<path d="(M[-\d. ]+(?:L[-\d. ]+)+)"[^>]*\/>/g)])
    .filter((m) => !/transform=/.test(m[0]))
    .map((m) => ({ tag: m[0], pts: parsePoly(m[1]) }))
    .map((c) => ({ ...c, ys: c.pts.map((p) => p[1]), xs: c.pts.map((p) => p[0]) }))
    .filter((c) => Math.max(...c.ys) - Math.min(...c.ys) > 60 && c.xs.every(near))
    .sort((p, q) => Math.max(...q.ys) - Math.max(...p.ys))[0];
  if (!corner) return "";
  const { pts } = corner;
  const atEnd = pts[pts.length - 1][1] >= pts[0][1];
  const end = atEnd ? pts[pts.length - 1] : pts[0];
  const prev = atEnd ? pts[Math.max(0, pts.length - 5)] : pts[Math.min(pts.length - 1, 4)];
  const ymid = ty - cut + a;
  const [tx, s] = [xAt(stem, ymid), slopeAt(stem, ymid)];
  const k = (ty - end[1]) / 3;
  if (!(k > 2) || Number.isNaN(tx)) return "";
  const len = Math.hypot(end[0] - prev[0], end[1] - prev[1]) || 1;
  const c1 = [end[0] + ((end[0] - prev[0]) / len) * k, end[1] + ((end[1] - prev[1]) / len) * k];
  const c2 = [tx - s * k, ty - k];
  const d = `M${fmt(end[0])} ${fmt(end[1])} C${[c1, c2, [tx, ty]].map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join(" ")}`;
  // Llega al borde superior del tramo (donde `round` no lo ha escalado aún) y entra un poco en él, así no queda un corte.
  return corner.tag.replace(/ d="[^"]+"/, ` d="${d} L${fmt(tx + s * 2)} ${fmt(ty + 2)}"`);
}

/** Recorta una polilínea a la franja y0–y1 (puede quedar en varios trozos). */
function clipPoly(pts, y0, y1) {
  const runs = [];
  let run = [];
  const inside = ([, y]) => y >= y0 && y <= y1;
  const cross = (p, q, y) => [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), y];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (i > 0) {
      const q = pts[i - 1];
      for (const y of [y0, y1]) if ((q[1] - y) * (p[1] - y) < 0) run.push(cross(q, p, y));
      if (!inside(p) && run.length) { runs.push(run); run = []; }
    }
    if (inside(p)) run.push(p);
  }
  if (run.length) runs.push(run);
  return runs.filter((r) => r.length > 1);
}

// ——— Colores: oro, acento (máscara) y crema ———

const LEAF = /<(path|circle|ellipse)\b[^>]*?\/>/g;
const paint = (v) => (v === BLUE ? "accent" : v === CREAM ? "cream" : v && v !== "none" ? "gold" : null);

/** Deja en cada hoja solo las pinturas de los tipos pedidos (y quita las hojas que quedan sin nada). */
function only(markup, kinds, recolor) {
  const out = markup.replace(LEAF, (leaf) => {
    let visible = false;
    const next = leaf.replace(/ (fill|stroke)="([^"]+)"/g, (m, attr, v) => {
      const k = paint(v);
      if (!k) return m;
      if (!kinds.includes(k)) return ` ${attr}="none"`;
      visible = true;
      return recolor ? ` ${attr}="${recolor}"` : m;
    });
    return visible ? next : "";
  });
  let prev;
  let s = out;
  do { prev = s; s = s.replace(/<g\b[^>]*><\/g>/g, ""); } while (s !== prev);
  return s;
}

/**
 * `stretch`: el tramo se estira en alto (`background-repeat: round`). Sin preserveAspectRatio="none" el SVG se
 * centraría en su baldosa sin estirarse y dejaría una franja vacía arriba y abajo: un corte entre tramo y tramo.
 */
const svgDoc = ([x, y, w, h], body, stretch = false) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${fmt(x)} ${fmt(y)} ${fmt(w)} ${fmt(h)}" width="${fmt(w)}" height="${fmt(h)}"${stretch ? ' preserveAspectRatio="none"' : ""} fill="none">${body}</svg>\n`;

function accentDoc(box, markup, stretch) {
  const accent = only(markup, ["accent"]);
  const cream = only(markup, ["cream"], "#000");
  if (!cream) return svgDoc(box, accent, stretch);
  // Lo que en el original va en crema sobre el azul tapa el acento: se recorta de la máscara.
  const [x, y, w, h] = box.map(fmt);
  return svgDoc(box, `<defs><mask id="crema" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>${cream}</mask></defs><g mask="url(#crema)">${accent}</g>`, stretch);
}

// ——— Principal ———

const browser = await chromium.launch();
const page = await browser.newPage();
const manifest = { overlap: M, classes: {} };
try {
  for (const file of readdirSync(SRC).filter((f) => f.endsWith(".svg")).sort()) {
    const id = file.replace(/\.svg$/, "");
    const raw = accentMotifs(id, readFileSync(join(SRC, file), "utf8"));
    const body = simplify(raw.slice(raw.indexOf(">") + 1, raw.lastIndexOf("</svg>")).replace(CORNER_DOT, ""));
    const els = topLevel(body);
    const bb = await boxes(page, els.join(""));
    const items = els.map((markup, i) => {
      const d = markup.match(/^<path d="([^"]+)"/)?.[1];
      const stem = d && POLY.test(d) && !/transform=/.test(markup) && bb[i].y1 - bb[i].y0 > 150 ? parsePoly(d) : null;
      return { markup, stem, ...bb[i], cy: (bb[i].y0 + bb[i].y1) / 2 };
    });

    const dir = join(OUT, id);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    manifest.classes[id] = {};

    for (const side of ["left", "right"]) {
      const [x0, x1] = side === "left" ? [0, HALF] : [HALF, W];
      const onSide = items.filter((e) => e.x1 > x0 && e.x0 < x1);
      const stems = onSide.filter((e) => e.stem);
      const stem = stems.find((e) => (side === "left" ? e.x1 < 60 : e.x0 > W - 60));
      if (!stem) throw new Error(`${id}: sin tallo a la ${side}`);
      const ordered = [...stem.stem].sort((p, q) => p[1] - q[1]);
      const motifs = onSide.filter((e) => !e.stem);
      const cut = chooseCut(ordered, motifs, TILE_RANGE[side]);
      const { a, b, h } = cut;
      // Las tapas terminan donde acaba su esquina (si hay hueco antes del tramo) y el tramo cubre el resto.
      const ta = cornerEnd(onSide, a, true), tb = cornerEnd(onSide, b, false);

      /** Contenido de una franja: los tallos recortados y los motivos que elige `keep`. */
      const band = (y0, y1, keep) => onSide.map((e) => {
        if (e.stem) {
          const runs = clipPoly(e.stem, y0, y1);
          return runs.length ? e.markup.replace(/ d="[^"]+"/, ` d="${polyD(runs)}"`) : "";
        }
        return keep(e) ? e.markup : "";
      }).join("");

      const pieces = {
        top: { box: [x0, 0, HALF, ta + M], markup: band(-1, ta, (e) => e.cy < ta) + (ta < a ? joint(onSide, side, ta, ta, ordered, a) : "") },
        mid: { box: [x0, a, HALF, h], markup: band(a - 1, b + 1, (e) => e.y0 >= a && e.y1 <= b) },
        bottom: { box: [x0, tb - M, HALF, H - tb + M], markup: band(tb, H + 1, (e) => e.cy >= tb) },
      };
      for (const [name, p] of Object.entries(pieces)) {
        writeFileSync(join(dir, `${name}-${side}.svg`), svgDoc(p.box, only(p.markup, ["gold", "cream"]), name === "mid"));
        writeFileSync(join(dir, `${name}-${side}-accent.svg`), accentDoc(p.box, p.markup, name === "mid"));
      }
      manifest.classes[id][side] = { top: +fmt(ta + M), mid: +fmt(h), bottom: +fmt(H - tb + M) };
      console.log(`${id} ${side}: tapas 0–${fmt(ta)} y ${fmt(tb)}–${H}, tramo ${fmt(a)}–${fmt(b)} (${fmt(h)}), ${cut.inside} motivos dentro, ${cut.crossing} quitados en los cortes`);
    }
  }
} finally {
  await browser.close();
}
writeFileSync(join(OUT, "pieces.json"), JSON.stringify(manifest, null, 2) + "\n");
