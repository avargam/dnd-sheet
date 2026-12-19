import { allFeats } from "../data/feats";
import type { AbilityKey, Character } from "../types/character";
import type { Item } from "../types/items";
import { armorProficient } from "./attacks";
import { abilityMod } from "./calc";

/**
 * Clase de armadura calculada (2024): la armadura y el escudo equipados en Objetos, o la mejor AC sin armadura que dé
 * la clase (Defensa sin armadura del bárbaro y del monje, Danza, Dracónica) o un objeto; más la dote Defensa y los
 * objetos de protección sintonizados. Si el jugador la fija a mano (`acAuto` falso), la hoja usa `armorClass`.
 */

export interface AcPart { label: string; value: number }
export interface AcResult { value: number; parts: AcPart[] }

/** Objetos mágicos del SRD que cambian la AC, por su clave del compendio o su nombre. */
const AC_ITEMS: Record<string, { name: string; bonus?: number; unarmored?: number; base?: number }> = {
  "ring-of-protection": { name: "anillo de protección", bonus: 1 },
  "cloak-of-protection": { name: "capa de protección", bonus: 1 },
  // Solo sin armadura ni escudo.
  "bracers-of-defense": { name: "brazales de defensa", unarmored: 2 },
  // Sin armadura, AC base 15 + DEX.
  "robe-of-the-archmagi": { name: "túnica de los archimagos", base: 15 },
};
const acItem = (it: Item) => AC_ITEMS[it.srd ?? ""] ?? Object.values(AC_ITEMS).find((x) => x.name === it.name.toLowerCase());
/** Un objeto que requiere sintonía solo funciona sintonizado; los demás, equipados. */
const active = (it: Item) => (it.attunement ? !!it.attuned : !!it.equipped);

const mod = (c: Character, a: AbilityKey): AcPart => ({ label: a, value: abilityMod(c.abilities[a]) });

/** AC sin armadura que da la clase o la subclase: fórmula, y si admite escudo. */
function unarmoredOptions(c: Character): { label: string; parts: AcPart[]; shield: boolean }[] {
  const out: { label: string; parts: AcPart[]; shield: boolean }[] = [];
  const base = (label: string) => ({ label, value: 10 });
  if (c.classId === "barbaro") out.push({ label: "Defensa sin armadura", parts: [base("Defensa sin armadura"), mod(c, "DEX"), mod(c, "CON")], shield: true });
  if (c.classId === "monje") out.push({ label: "Defensa sin armadura", parts: [base("Defensa sin armadura"), mod(c, "DEX"), mod(c, "WIS")], shield: false });
  if (c.classId === "bardo" && c.subclass === "Colegio de la Danza" && c.level >= 3) out.push({ label: "Juego de pies deslumbrante", parts: [base("Juego de pies deslumbrante"), mod(c, "DEX"), mod(c, "CHA")], shield: false });
  if (c.classId === "hechicero" && c.subclass === "Hechicería Dracónica" && c.level >= 3) out.push({ label: "Resistencia dracónica", parts: [base("Resistencia dracónica"), mod(c, "DEX"), mod(c, "CHA")], shield: true });
  for (const it of c.inventory.items) {
    const x = acItem(it);
    if (x?.base && active(it)) out.push({ label: it.name, parts: [{ label: it.name, value: x.base }, mod(c, "DEX")], shield: true });
  }
  return out;
}

const sum = (parts: AcPart[]) => parts.reduce((n, p) => n + p.value, 0);

export function computeArmorClass(c: Character): AcResult {
  const worn = c.inventory.items.filter((it) => it.armor && it.equipped);
  const body = worn.find((it) => it.armor!.kind !== "shield");
  // Un escudo sin entrenamiento no da su bono (2024), pero se sigue empuñando (el monje pierde su Defensa sin armadura).
  const wielded = worn.find((it) => it.armor!.kind === "shield");
  const shield = wielded && armorProficient(c, wielded.armor!) ? wielded : undefined;
  const dex = abilityMod(c.abilities.DEX);
  let parts: AcPart[];
  if (body) {
    const a = body.armor!;
    // Maestro en armadura media: hasta +3 de DEX con DEX 16+.
    const medCap = allFeats(c).includes("Maestro en armadura media") && c.abilities.DEX >= 16 ? 3 : 2;
    const dexPart = a.kind === "light" ? dex : a.kind === "medium" ? Math.min(dex, medCap) : null;
    parts = [{ label: body.name, value: a.ac + (body.bonus ?? 0) }, ...(dexPart != null ? [{ label: "DEX", value: dexPart }] : [])];
  } else {
    // Sin armadura: la mejor de las opciones (las que no admiten escudo no cuentan si se lleva uno).
    const options = [{ label: "Sin armadura", parts: [{ label: "Sin armadura", value: 10 }, mod(c, "DEX")], shield: true }, ...unarmoredOptions(c)]
      .filter((o) => o.shield || !wielded);
    parts = options.reduce((best, o) => (sum(o.parts) > sum(best.parts) ? o : best)).parts;
  }
  if (shield) parts.push({ label: shield.name, value: shield.armor!.ac + (shield.bonus ?? 0) });
  if (body && allFeats(c).includes("Defensa")) parts.push({ label: "Defensa", value: 1 });
  for (const it of c.inventory.items) {
    const x = acItem(it);
    if (!x || !active(it)) continue;
    if (x.bonus) parts.push({ label: it.name, value: x.bonus });
    if (x.unarmored && !body && !wielded) parts.push({ label: it.name, value: x.unarmored });
  }
  return { value: sum(parts), parts };
}

/** «Cota de malla 16 + Escudo 2 + Defensa 1»: el desglose para mostrar. Los valores negativos van con «−». */
export const acFormula = (r: AcResult) =>
  r.parts.map((p, i) => `${i === 0 ? "" : p.value < 0 ? " − " : " + "}${p.label} ${Math.abs(p.value)}`).join("");

/** AC base de la hoja: la calculada o, si se fijó a mano, la guardada. */
export const baseArmorClass = (c: Character) => (c.acAuto ? computeArmorClass(c).value : c.armorClass);
