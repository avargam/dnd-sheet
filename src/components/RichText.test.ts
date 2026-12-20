import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RichText, plain } from "./RichText";

const html = (text: string) => renderToStaticMarkup(createElement(RichText, { text }));

describe("RichText", () => {
  it("separa un párrafo de la lista que le sigue sin línea en blanco", () => {
    const out = html("The following rules apply:\n- **One.** First.\n- **Two.** Second.");
    expect(out).toBe("<p>The following rules apply:</p><ul class=\"rich-list \"><li><b>One.</b> First.</li><li><b>Two.</b> Second.</li></ul>");
  });

  it("usa «Table: …» como título de la tabla siguiente", () => {
    const out = html("Table: Beast Shapes\n\n|Level|Forms|\n|2|4|");
    expect(out).toContain("<caption>Beast Shapes</caption>");
    expect(out).not.toContain("Table:");
  });

  it("estira la última celda de una fila incompleta", () => {
    expect(html("| a | b | c |\n| 1 | 2 |")).toContain("<td colSpan=\"2\">2</td>");
  });

  it("admite cursiva dentro de la negrita", () => {
    expect(html("- ***Slot* a puntos:** gastas un *slot*.")).toContain("<li><b><i>Slot</i> a puntos:</b> gastas un <i>slot</i>.</li>");
  });

  it("quita las marcas para las etiquetas accesibles", () => {
    expect(plain("Gasta un *slot* de **nivel 1**")).toBe("Gasta un slot de nivel 1");
  });

  it("lee las citas del Manual con su encabezado y sus párrafos", () => {
    const out = html("Intro.\n\n> ### Expanding a Spellbook\n>\n> First **bold**.\n>\n>Second.\n\nAfter.");
    expect(out).toBe("<p>Intro.</p><blockquote class=\"rich-quote\"><p class=\"rich-heading \"><b>Expanding a Spellbook</b></p><p>First <b>bold</b>.</p><p>Second.</p></blockquote><p>After.</p>");
    expect(out).not.toContain("&gt;");
    expect(out).not.toContain("#");
  });
});
