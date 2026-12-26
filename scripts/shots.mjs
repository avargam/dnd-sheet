// Capturas de la interfaz para comparar antes y después de un cambio visual (docs/PLAN-UI.md, fase 0).
//
//   npm run shots -- antes                 todas las capturas en shots/antes/
//   npm run shots -- despues --only dados  solo los casos cuyo nombre contiene «dados»
//   npm run shots -- siena --accent siena  todos los personajes con ese color de acento (src/data/accents.ts)
//   npm run shots -- --compare antes despues   shots/comparar.html con ambas lado a lado
//
// Levanta su propio servidor de Vite, carga los personajes de ejemplo (src/data/sampleCharacters.ts: la app ya no
// los trae, empieza sin personajes) y fija el personaje y el idioma con localStorage (como lo dejaría la app)
// y desactiva animaciones y transiciones para que dos tandas del mismo código salgan iguales.
// Los dados se capturan sin lanzar: la bandeja vacía no depende del azar.
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const OUT = join(ROOT, "shots");

/** Teléfono pequeño (el caso más justo), teléfono de referencia y tablet vertical (DESIGN.md). */
const VIEWPORTS = { s: { width: 360, height: 740 }, m: { width: 390, height: 844 }, t: { width: 800, height: 1232 } };
/** Tres clases con paneles distintos: recursos (bárbaro), *slots* y conjuros (mago), enfoque (monje). */
const CLASSES = ["barbaro", "mago", "monje"];

const nav = (label) => (p) => p.locator("nav.nav button", { hasText: label }).click();
const tab = (label) => (p) => p.getByRole("tab", { name: label, exact: true }).click();
const seq = (...steps) => async (p) => { for (const s of steps) await s(p); };
/** Vista de fichas de Acciones (el selector de la cabecera). */
const fichas = (p) => p.getByRole("button", { name: "Fichas", exact: true }).click();

/**
 * Casos: pantalla y pasos para llegar. `tall`: la página entera (se agranda la ventana a su alto), para ver
 * las florituras en todo el largo. `classes`: con cada clase o solo la primera. `langs`: también en inglés.
 * `phoneOnly`: pestañas que en tablet no existen. `only`: la clase con la que se captura (si no es la primera).
 */
const CASES = [
  { name: "hoja-combate", steps: async () => {}, classes: true, tall: true },
  { name: "hoja-rasgos", steps: tab("Rasgos"), phoneOnly: true, classes: true, tall: true },
  { name: "hoja-clase", steps: tab("Clase"), phoneOnly: true, classes: true, tall: true, langs: true },
  { name: "acciones", steps: nav("Acciones"), classes: true, tall: true },
  { name: "acciones-fichas", steps: seq(nav("Acciones"), fichas), classes: true, tall: true },
  { name: "fichas-conjuro", steps: seq(nav("Acciones"), fichas, (p) => p.locator('[aria-label="Fichas de conjuros"] .mini-card').nth(3).click()), only: "mago" },
  { name: "fichas-accion", steps: seq(nav("Acciones"), fichas, (p) => p.locator('[aria-label="Fichas de acciones"] .mini-card').first().click()), only: "barbaro" },
  { name: "objetos", steps: nav("Objetos"), tall: true },
  { name: "reglas", steps: nav("Reglas"), langs: true },
  { name: "compendio-conjuros", steps: seq(nav("Reglas"), tab("Conjuros")), tall: true, langs: true },
  { name: "compendio-objetos", steps: seq(nav("Reglas"), tab("Objetos")), langs: true },
  { name: "compendio-clases", steps: seq(nav("Reglas"), tab("Clases")), langs: true },
  { name: "compendio-origenes", steps: seq(nav("Reglas"), tab("Orígenes")), langs: true },
  { name: "ficha-conjuro", steps: seq(nav("Reglas"), tab("Conjuros"), (p) => p.getByRole("button", { name: /^Bola de fuego/ }).first().click()) },
  { name: "regla-completa", steps: seq(nav("Reglas"), (p) => p.locator(".rule-head").first().click(), (p) => p.getByRole("button", { name: "Ver texto completo" }).first().click()), phoneOnly: true },
  { name: "dados", steps: nav("Dados") },
  { name: "personajes", steps: (p) => p.locator(".char-switch").click() },
  { name: "editor", steps: seq((p) => p.locator(".char-switch").click(), (p) => p.locator(".char-row .text-btn").first().click()), tall: true },
  { name: "descanso", steps: (p) => p.getByRole("button", { name: "Descanso corto" }).click() },
  { name: "subir-nivel", steps: (p) => p.locator(".level-badge").click(), only: "mago" },
  { name: "preparar", steps: seq(nav("Acciones"), (p) => p.locator(".prep-open").click()), only: "mago" },
];

const FREEZE = `*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }`;
const MAX_TALL = 8000; // alcanza para ver el centro del compendio sin imágenes de decenas de miles de píxeles

/** Expande la matriz de casos × tamaños × clases × idiomas a capturas con nombre de archivo. */
function plan(only) {
  const shots = [];
  for (const c of CASES) {
    for (const [vp, size] of Object.entries(VIEWPORTS)) {
      if (c.phoneOnly && vp === "t") continue;
      for (const cls of c.classes ? CLASSES : [c.only ?? CLASSES[0]]) {
        for (const lang of c.langs ? ["es", "en"] : ["es"]) {
          const file = [c.name, c.classes || c.only ? cls : null, lang === "en" ? "en" : null, vp].filter(Boolean).join("_") + ".png";
          if (!only || file.includes(only)) shots.push({ ...c, vp, size, cls, lang, file });
        }
      }
    }
  }
  return shots;
}

async function capture(label, only, accent) {
  const shots = plan(only);
  if (!shots.length) throw new Error(`Ningún caso coincide con «${only}»`);
  const dir = join(OUT, label);
  if (!only) await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });

  const server = await createServer({ root: ROOT, logLevel: "error", server: { port: 0, host: "127.0.0.1" } });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const { SAMPLE_CHARACTERS } = await server.ssrLoadModule("/src/data/sampleCharacters.ts");
  const samples = JSON.stringify(SAMPLE_CHARACTERS);
  const browser = await chromium.launch();
  try {
    for (const s of shots) {
      const ctx = await browser.newContext({ viewport: s.size, deviceScaleFactor: 2, reducedMotion: "reduce" });
      await ctx.addInitScript(([cls, lang, samples]) => {
        // Solo la primera vez: al recargar (--accent) se conservan los cambios.
        if (!localStorage.getItem("dnd-sheet:v1")) localStorage.setItem("dnd-sheet:v1", samples);
        localStorage.setItem("dnd-sheet:active", cls);
        localStorage.setItem("dnd-sheet:spell-lang", lang);
      }, [s.cls, s.lang, samples]);
      const p = await ctx.newPage();
      await p.goto(url);
      await p.addStyleTag({ content: FREEZE });
      await p.locator("nav.nav").waitFor();
      if (accent) {
        // La app ya guardó los personajes de ejemplo: se les pone el color y se recarga.
        await p.evaluate((a) => {
          const list = JSON.parse(localStorage.getItem("dnd-sheet:v1"));
          localStorage.setItem("dnd-sheet:v1", JSON.stringify(list.map((c) => ({ ...c, accent: a }))));
        }, accent);
        await p.reload();
        await p.addStyleTag({ content: FREEZE });
        await p.locator("nav.nav").waitFor();
      }
      await s.steps(p);
      await p.evaluate(() => document.fonts.ready);
      await p.waitForLoadState("networkidle");
      await p.waitForTimeout(300); // textos en inglés y escenas 3D que se cargan aparte
      if (s.tall) {
        const h = await p.evaluate(() => {
          const el = document.querySelector(".page-scroll");
          return el ? el.scrollHeight + (window.innerHeight - el.clientHeight) : 0;
        });
        if (h > s.size.height) await p.setViewportSize({ width: s.size.width, height: Math.min(h, MAX_TALL) });
        await p.waitForTimeout(200);
      }
      await p.screenshot({ path: join(dir, s.file) });
      await ctx.close();
      process.stdout.write(".");
    }
  } finally {
    await browser.close();
    await server.close();
  }
  console.log(`\n${shots.length} capturas en ${dir}`);
}

/** Página con las capturas de dos tandas lado a lado (las que solo están en una se marcan). */
async function compare(a, b) {
  const [fa, fb] = await Promise.all([a, b].map((l) => readdir(join(OUT, l)).catch(() => [])));
  const files = [...new Set([...fa, ...fb])].filter((f) => f.endsWith(".png")).sort();
  const cell = (l, f, list) => list.includes(f) ? `<a href="${l}/${f}"><img loading="lazy" src="${l}/${f}"></a>` : `<p class="missing">No está en «${l}»</p>`;
  const html = `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>${a} ↔ ${b}</title>
<style>body{font:14px system-ui;margin:16px;background:#eee}h2{font-size:14px;margin:24px 0 6px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}.pair img{width:100%;max-height:90vh;object-fit:contain;object-position:top;background:#fff;border:1px solid #ccc}
.missing{color:#a00}nav a{margin-right:10px}</style>
<h1>${a} ↔ ${b}</h1><nav>${files.map((f) => `<a href="#${f}">${f.replace(".png", "")}</a>`).join("")}</nav>
${files.map((f) => `<h2 id="${f}">${f}</h2><div class="pair">${cell(a, f, fa)}${cell(b, f, fb)}</div>`).join("\n")}</html>`;
  await writeFile(join(OUT, "comparar.html"), html);
  console.log(`${files.length} pares en ${join(OUT, "comparar.html")}`);
}

const args = process.argv.slice(2);
if (args[0] === "--compare") {
  if (args.length !== 3) throw new Error("Uso: --compare <tanda-a> <tanda-b>");
  await compare(args[1], args[2]);
} else {
  const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const label = args.find((x, i) => !x.startsWith("--") && !["--only", "--accent"].includes(args[i - 1]));
  if (!label) throw new Error("Uso: npm run shots -- <tanda> [--only <texto>] [--accent <color>]");
  await capture(label, option("--only"), option("--accent"));
}
