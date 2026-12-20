import type { AbilityKey, Character, ClassId } from "../types/character";
import { abilityMod, fmt, spellAttack, spellSaveDC } from "../lib/calc";
import { bardicDie, martialArtsDie, pactMagic, rageDamage, sneakAttackDice } from "../lib/resources";

/** Paneles de clase del layout único. Solo cambia el CONTENIDO de estos dos paneles por clase. */
/** Texto fijo o calculado a partir del personaje (valores que cambian con el nivel o los atributos). */
export type Txt = string | ((c: Character) => string);
export const txt = (t: Txt, c: Character) => (typeof t === "function" ? t(c) : t);

export type PanelSpec =
  | { kind: "resource"; title: Txt; resource: string; action?: string; note?: Txt }
  | { kind: "slots"; title?: string }
  | { kind: "features"; title: string; items: { name: Txt; text: Txt; resource?: string }[] }
  | { kind: "chips"; title: string; chips: string[]; items?: { name: string; text: string }[] };

export interface ClassDef {
  id: ClassId;
  name: string;
  highlight: AbilityKey;           // atributo clave (se resalta)
  caster: "full" | "half" | "pact" | "none";
  primary: PanelSpec;              // panel ancho bajo los HP
  secondary: PanelSpec;            // panel de la columna derecha
  flourish: string;                // data/…: src/assets/flourishes/<id>.svg
}

/** «Bárbaro (Senda del Berserker), Orco», sin las partes vacías. */
export const subtitleOf = (c: Character) =>
  `${CLASSES[c.classId].name}${c.subclass ? ` (${c.subclass})` : ""}${c.species ? `, ${c.species}` : ""}`;

export const CLASSES: Record<ClassId, ClassDef> = {
  barbaro: { id: "barbaro", name: "Bárbaro", highlight: "STR", caster: "none", flourish: "barbaro",
    primary: { kind: "resource", title: "Furia", resource: "furia", action: "Activar furia", note: (c) => `Daño +${rageDamage(c)}; resistes contundente, perforante y cortante; dura 10 min.` },
    secondary: { kind: "features", title: "Rasgos", items: [
      { name: "Ataque temerario", text: "Ventaja en tus ataques, ventaja contra ti" },
      { name: "Sentido del peligro", text: "Ventaja en salvaciones de DEX" },
      { name: "Defensa sin armadura", text: (c) => `AC ${10 + abilityMod(c.abilities.DEX) + abilityMod(c.abilities.CON)} (10 + DEX + CON)` } ] } },
  bardo: { id: "bardo", name: "Bardo", highlight: "CHA", caster: "full", flourish: "bardo",
    primary: { kind: "resource", title: (c) => `Inspiración de bardo (${bardicDie(c)})`, resource: "inspiracion", action: "Inspirar", note: (c) => `Acción adicional, un aliado a 60 ft. Se recupera con descanso ${c.level >= 5 ? "corto" : "largo"}.` },
    secondary: { kind: "slots" } },
  clerigo: { id: "clerigo", name: "Clérigo", highlight: "WIS", caster: "full", flourish: "clerigo",
    primary: { kind: "features", title: "Canalizar divinidad", items: [
      { name: "Preservar vida", text: "Cura repartida", resource: "canalizar" },
      { name: "Expulsar muertos vivientes", text: (c) => `DC ${spellSaveDC(c, "WIS")}, una acción` } ] },
    secondary: { kind: "slots" } },
  druida: { id: "druida", name: "Druida", highlight: "WIS", caster: "full", flourish: "druida",
    primary: { kind: "resource", title: "Forma salvaje", resource: "formaSalvaje", action: "Transformar", note: "VD máximo, HP temporales y duración según tu nivel." },
    secondary: { kind: "slots" } },
  guerrero: { id: "guerrero", name: "Guerrero", highlight: "STR", caster: "none", flourish: "guerrero",
    primary: { kind: "features", title: "Recursos", items: [
      { name: "Tomar aliento", text: (c) => `Cura 1d10 + ${c.level}, acción adicional`, resource: "tomarAliento" },
      { name: "Oleada de acción", text: "Una acción adicional este turno", resource: "oleada" } ] },
    secondary: { kind: "chips", title: "Maestrías de arma", chips: ["Espada larga: Hender", "Arco largo: Lentificar"] } },
  monje: { id: "monje", name: "Monje", highlight: "DEX", caster: "none", flourish: "monje",
    primary: { kind: "resource", title: "Puntos de enfoque", resource: "enfoque", action: "Ráfaga / Defensa / Viento" },
    secondary: { kind: "features", title: "Artes marciales", items: [{ name: "Dado", text: martialArtsDie }, { name: "Sin armadura", text: (c) => `AC ${10 + abilityMod(c.abilities.DEX) + abilityMod(c.abilities.WIS)} (10 + DEX + WIS)` }] } },
  paladin: { id: "paladin", name: "Paladín", highlight: "STR", caster: "half", flourish: "paladin",
    primary: { kind: "resource", title: "Imposición de manos", resource: "imposicion" },
    secondary: { kind: "slots" } },
  explorador: { id: "explorador", name: "Explorador", highlight: "DEX", caster: "half", flourish: "explorador",
    primary: { kind: "resource", title: "Marca del cazador", resource: "marca", action: "Marcar objetivo", note: "Concentración" },
    secondary: { kind: "slots" } },
  picaro: { id: "picaro", name: "Pícaro", highlight: "DEX", caster: "none", flourish: "picaro",
    primary: { kind: "features", title: "Ataque furtivo", items: [{ name: sneakAttackDice, text: "Una vez por turno, con ventaja o un aliado adyacente" }] },
    secondary: { kind: "chips", title: "Golpe astuto", chips: ["Veneno", "Derribar", "Retirada"] } },
  hechicero: { id: "hechicero", name: "Hechicero", highlight: "CHA", caster: "full", flourish: "hechicero",
    primary: { kind: "resource", title: "Puntos de hechicería", resource: "hechiceria", action: "Metamagia" },
    secondary: { kind: "slots" } },
  brujo: { id: "brujo", name: "Brujo", highlight: "CHA", caster: "pact", flourish: "brujo",
    primary: { kind: "resource", title: (c) => `Magia de pacto: *slots* de nivel ${pactMagic(c).level}`, resource: "pacto", note: (c) => `DC ${spellSaveDC(c, "CHA")}, ATK ${fmt(spellAttack(c, "CHA"))}. Se recuperan con descanso corto.` },
    secondary: { kind: "features", title: "Invocaciones", items: [
      { name: "Explosión agonizante", text: (c) => `${fmt(abilityMod(c.abilities.CHA))} al daño (mod. CHA)` }, { name: "Armadura de sombras", text: "Armadura de mago a voluntad" } ] } },
  mago: { id: "mago", name: "Mago", highlight: "INT", caster: "full", flourish: "mago",
    primary: { kind: "resource", title: "Recuperación arcana", resource: "recuperacion", action: "Usar", note: "Una vez al día, en un descanso corto." },
    secondary: { kind: "slots" } },
};
