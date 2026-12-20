import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Toda medida y todo color salen de tokens.css (docs/PLAN-UI.md, fase 1). Este test falla si global.css escribe
 * un tamaño de letra, un espacio o un radio en px, si un color aparece fuera de tokens.css, o si un componente
 * usa `style={{…}}` fuera de las excepciones justificadas (valores que se calculan en tiempo de ejecución).
 */
const SRC = join(import.meta.dirname, "..");
const read = (p: string) => readFileSync(join(SRC, p), "utf8");
const files = (dir: string, ext: string): string[] =>
  readdirSync(join(SRC, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name), ext) : e.name.endsWith(ext) ? [join(dir, e.name)] : []);

/** Líneas de un archivo que cumplen la condición, como «archivo:línea  texto» para que el fallo diga dónde. */
const offending = (path: string, text: string, bad: (line: string) => boolean) =>
  text.split("\n").flatMap((line, i) => (bad(line) ? [`${relative(SRC, join(SRC, path))}:${i + 1}  ${line.trim().slice(0, 120)}`] : []));

/** Declaraciones `propiedad: valor` de una línea de CSS. */
const declarations = (line: string) => [...line.matchAll(/([a-z-]+)\s*:\s*([^;{}]+)/g)].map((m) => ({ prop: m[1], value: m[2] }));
const SCALED = /^(font-size|gap|row-gap|column-gap|padding(-[a-z]+)?|margin(-[a-z]+)?|border(-[a-z]+)*-radius)$/;
const COLOR = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i;

describe("tokens de diseño", () => {
  const css = read("styles/global.css");

  it("global.css: tamaños de letra, espacios y radios solo con tokens", () => {
    const bad = offending("styles/global.css", css, (line) =>
      declarations(line).some(({ prop, value }) => SCALED.test(prop) && /\d(\.\d+)?(px|rem|em)\b/.test(value)));
    expect(bad).toEqual([]);
  });

  it("global.css: los colores solo en tokens.css", () => {
    expect(offending("styles/global.css", css, (line) => COLOR.test(line))).toEqual([]);
  });

  it("tokens.css: tres tamaños de texto y dos de cifras, nada más", () => {
    const sizes = [...read("styles/tokens.css").matchAll(/--(fs-[a-z-]+)\s*:/g)].map((m) => m[1]);
    expect([...new Set(sizes)].sort()).toEqual(["fs-fig", "fs-fig-xl", "fs-lg", "fs-md", "fs-sm"]);
  });

  // Excepciones: valores que dependen de datos en tiempo de ejecución.
  const ALLOWED_INLINE = [
    /style=\{flourishVars\(/, // las piezas de la floritura de la clase (Parchment)
    /style=\{cssToObject\(/, // transformaciones del motor de dados
    /style=\{\{ width: `\$\{/, // ancho de una barra de progreso (Bar)
    /style=\{\{ left: pos\.left/, // posición de la lista desplegable (Pickers)
    /style=\{\{ "--cols"/, // columnas de .choice-grid
    /style=\{accentVars\(/, // color de acento de otro personaje (muestras del editor, lista de personajes)
  ];

  it("componentes: sin estilos inline salvo las excepciones", () => {
    const bad = files(".", ".tsx").flatMap((f) =>
      offending(f, read(f), (line) => /\bstyle=\{/.test(line) && !ALLOWED_INLINE.some((re) => re.test(line))));
    expect(bad).toEqual([]);
  });

  it("componentes: sin colores escritos a mano (salvo la escena 3D, que los pasa a three.js)", () => {
    const bad = files(".", ".tsx")
      .filter((f) => !f.endsWith("AoeScene.tsx"))
      .flatMap((f) => offending(f, read(f), (line) => COLOR.test(line.replace(/&#\d+;/g, ""))));
    expect(bad).toEqual([]);
  });

  it("sin «·» como separador en los textos (docs/PLAN-UI.md, 5.5)", () => {
    // Se quitan los comentarios; migrate.ts lo lee en subtítulos guardados con el formato antiguo.
    const stripComments = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, "")).replace(/(^|[^:])\/\/.*$/gm, "$1");
    const bad = [...files(".", ".ts"), ...files(".", ".tsx")]
      .filter((f) => !/\.test\.tsx?$/.test(f) && !f.endsWith("migrate.ts"))
      .flatMap((f) => offending(f, stripComments(read(f)), (line) => line.includes("·")));
    expect(bad).toEqual([]);
  });
});
