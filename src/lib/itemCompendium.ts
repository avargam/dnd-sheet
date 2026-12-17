import { SRD_GEAR } from "../data/itemsSrd";
import type { Item, ItemIconName, SrdGear, SrdMagicItem, SrdMagicVariant } from "../types/items";

/** Equipo del SRD por clave (armas y armaduras base de los objetos mágicos). */
export const GEAR_BY_KEY: Record<string, SrdGear> = Object.fromEntries(SRD_GEAR.map((g) => [g.key, g]));

export const newItemId = (base = "obj") => `${base}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const GEAR_KIND_LABEL: Record<SrdGear["kind"], string> = {
  arma: "Arma", armadura: "Armadura", escudo: "Escudo", municion: "Munición", equipo: "Equipo", herramienta: "Herramienta",
  paquete: "Paquete", consumible: "Consumible", canalizador: "Canalizador",
};

/** Objeto del inventario a partir del equipo del SRD. Armas y armaduras quedan sin equipar; la munición cuenta piezas. */
export function itemFromGear(g: SrdGear): Item {
  const base = { id: newItemId(g.key), name: g.name, icon: g.icon, text: g.text, srd: g.key, tags: [GEAR_KIND_LABEL[g.kind], ...(g.cost ? [g.cost] : [])] };
  if (g.weapon || g.armor) return { ...base, category: "equipo", control: "toggle", equipped: false, weight: g.weight, weapon: g.weapon, armor: g.armor };
  if (g.kind === "municion" || g.kind === "consumible") {
    // «Flechas (20)»: se cuentan las piezas y el peso es por pieza.
    const pack = Number(/\((\d+)\)/.exec(g.name)?.[1] ?? 1);
    const weight = g.weight ? Math.round((g.weight / pack) * 1000) / 1000 : undefined;
    const use = g.key === "potion-of-healing" || g.key === "antitoxin" || g.key === "poison-basic" ? "bonus" as const : undefined;
    return { ...base, category: "consumibles", control: "counter", quantity: pack, weight, use };
  }
  return { ...base, category: "equipo", control: "none", weight: g.weight };
}

// Objetos mágicos que se llevan puestos (se equipan): por la primera palabra de su nombre en español.
const WORN = /^(Capa|Botas|Anillo|Amuleto|Cinturón|Brazales|Guantes|Guanteletes|Yelmo|Túnica|Manto|Collar|Talismán|Broche|Diadema|Cinta|Gafas|Ojos|Sombrero|Zapatillas|Alas|Escarabajo|Rosario|Medallón)\b/;

export function magicIcon(m: SrdMagicItem, gear?: SrdGear): ItemIconName {
  if (gear) return gear.icon;
  switch (m.type) {
    case "Anillo": return "ring";
    case "Varita": case "Vara": return "wand";
    case "Bastón": return "staff";
    case "Poción": return "potion";
    case "Arma": return "sword";
    case "Armadura": return /Escudo/.test(m.name) ? "shield" : "armor";
  }
  if (/^(Capa|Túnica|Manto)/.test(m.name)) return "cloak";
  if (/^(Amuleto|Talismán|Collar|Medallón|Escarabajo|Rosario|Broche)/.test(m.name)) return "amulet";
  if (/^(Bolsa|Morral|Carcaj|Agujero)/.test(m.name)) return "bag";
  if (/^(Tomo|Manual)/.test(m.name)) return "book";
  if (/^(Flauta|Cuerno)/.test(m.name)) return "instrument";
  return "gem";
}

/** Base del SRD (arma o armadura) de un objeto mágico o de la variante elegida. */
export const magicBase = (m: SrdMagicItem, v?: SrdMagicVariant): SrdGear | undefined => {
  const key = v ? v.weapon ?? v.armor : m.weapon ?? m.armor;
  return key ? GEAR_BY_KEY[key] : undefined;
};

/** «Espada larga +1», «Escudo +2», «Defensora (Espada larga)», «Cinturón de fuerza de gigante (Gigante de las colinas)». */
export function magicItemName(m: SrdMagicItem, v?: SrdMagicVariant): string {
  if (!v) return m.name;
  if (v.bonus) {
    const base = magicBase(m, v);
    return `${base?.name ?? m.name.replace(/ \+1, \+2 o \+3$/, "")} +${v.bonus}`;
  }
  return `${m.name} (${v.label})`;
}

/**
 * Objeto del inventario a partir de un objeto mágico del SRD (y la variante elegida, si tiene).
 * El texto queda en inglés (lang «en»); los datos de arma o armadura salen de su base, con el bono mágico.
 */
export function itemFromMagic(m: SrdMagicItem, v?: SrdMagicVariant): Item {
  const gear = magicBase(m, v);
  const name = magicItemName(m, v);
  const rarity = v?.rarity ?? m.rarity;
  const item: Item = {
    id: newItemId(v?.key ?? m.key),
    name,
    icon: magicIcon(m, gear),
    category: "equipo",
    control: "none",
    text: m.text,
    textLang: "en",
    srd: v?.key ?? m.key,
    tags: [m.type, rarity, ...(m.attunement ? [m.attunement === true ? "Requiere sintonía" : `Sintonía ${m.attunement}`] : [])],
    weight: v?.weight ?? m.weight ?? gear?.weight,
    attunement: !!m.attunement || undefined,
    bonus: v?.bonus,
  };
  if (gear?.weapon) Object.assign(item, { weapon: gear.weapon, control: "toggle", equipped: false });
  if (gear?.armor) Object.assign(item, { armor: gear.armor, control: "toggle", equipped: false });
  // Escudo +1… y armaduras sin base concreta (Escudo animado): siguen siendo escudo o armadura para la AC.
  if (!gear && m.type === "Armadura" && /^Escudo/.test(m.name)) Object.assign(item, { armor: GEAR_BY_KEY.shield.armor, control: "toggle", equipped: false });
  if (m.type === "Poción") Object.assign(item, { category: "consumibles", control: "counter", quantity: 1, use: "bonus" });
  else if (m.charges) Object.assign(item, { control: "charges", charges: { current: m.charges.max, ...m.charges }, use: "action" });
  else if (item.control === "none" && (m.type === "Anillo" || WORN.test(m.name))) Object.assign(item, { control: "toggle", equipped: false });
  if (item.control === "toggle" && m.charges) item.charges = { current: m.charges.max, ...m.charges };
  return item;
}

// Ids de las armas y armaduras de los inventarios de ejemplo cuyo nombre no coincide con el del SRD.
const SAMPLE_GEAR: Record<string, string> = {
  baston: "quarterstaff", "baston-monje": "quarterstaff", "hachas-mano": "handaxe", "espadas-cortas": "shortsword",
  "cuero-tachonado": "studded-leather-armor", "escudo-madera": "shield",
};
const GEAR_BY_NAME: Record<string, SrdGear> = Object.fromEntries(SRD_GEAR.map((g) => [g.name.toLowerCase(), g]));

/**
 * Datos de arma o armadura del SRD para un objeto guardado antes de existir (por su clave del SRD, su id de ejemplo
 * o su nombre exacto). Solo los objetos de tipo interruptor (equipables) que aún no los tienen.
 */
export function withGearStats(it: Item): Item {
  if (it.weapon || it.armor || it.control !== "toggle") return it;
  const g = (it.srd && GEAR_BY_KEY[it.srd]) || GEAR_BY_KEY[SAMPLE_GEAR[it.id]] || GEAR_BY_NAME[it.name.toLowerCase()];
  if (!g?.weapon && !g?.armor) return it;
  return { ...it, srd: g.key, ...(g.weapon ? { weapon: g.weapon } : { armor: g.armor }) };
}
