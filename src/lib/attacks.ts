import type { AbilityKey, Character } from "../types/character";
import type { ArmorStats, Item, WeaponStats } from "../types/items";
import { abilityMod, fmt, proficiencyBonus } from "./calc";
import { allFeats } from "../data/feats";
import { martialArtsDie } from "./resources";

/** Un ataque con arma tal como se muestra en la hoja. */
export interface Attack {
  id: string;
  name: string;
  ability: AbilityKey;
  proficient: boolean;
  /** Bono a la tirada de ataque. */
  toHit: number;
  /** «1d8+3 cortante». */
  damage: string;
  /** Daño a dos manos de un arma versátil («1d10+3»). */
  twoHanded?: string;
  range?: string;
  mastery?: string;
}

/**
 * Competencia con un arma según las competencias del personaje (texto libre de data/origins.ts):
 * «Sencillas», «Marciales», «Marciales ligeras» (monje), «Marciales sutiles o ligeras» (pícaro) o el nombre del arma.
 */
export function weaponProficient(c: Character, it: Item, w: WeaponStats): boolean {
  const profs = c.proficiencies.weapons.map((p) => p.toLowerCase());
  if (!w.martial) return profs.includes("sencillas");
  if (profs.includes("marciales")) return true;
  if (profs.includes("marciales ligeras") && w.light) return true;
  if (profs.includes("marciales sutiles o ligeras") && (w.light || w.finesse)) return true;
  const name = it.name.toLowerCase();
  return profs.some((p) => p.length > 3 && name.includes(p));
}

const ARMOR_TRAINING: Record<ArmorStats["kind"], string> = { light: "ligeras", medium: "medias", heavy: "pesadas", shield: "escudos" };

/** Entrenamiento con una armadura o un escudo según las competencias del personaje («Ligeras», «Medias», «Pesadas», «Escudos»). */
export const armorProficient = (c: Character, a: ArmorStats) =>
  c.proficiencies.armor.some((p) => p.toLowerCase() === ARMOR_TRAINING[a.kind]);

/**
 * Qué pasa por llevar equipado un objeto sin competencia (2024), o null si no hay problema.
 * Arma: no sumas el bonificador de competencia. Armadura: desventaja en pruebas d20 de STR o DEX y no puedes lanzar conjuros.
 * Escudo: no da su bono a la AC.
 */
export function untrainedNote(c: Character, it: Item): string | null {
  if (it.weapon && !weaponProficient(c, it, it.weapon)) return "Sin competencia con esta arma: el ataque no suma tu bonificador de competencia.";
  if (it.armor && !armorProficient(c, it.armor))
    return it.armor.kind === "shield"
      ? "Sin entrenamiento con escudos: no te da su bono a la AC."
      : "Sin entrenamiento con esta armadura: desventaja en las pruebas d20 de STR o DEX, y no puedes lanzar conjuros.";
  return null;
}

/**
 * Característica del ataque: DEX a distancia, la mejor entre STR y DEX si es sutil, si no STR.
 * El monje (Artes marciales) también elige la mejor con armas de monje (sencillas cuerpo a cuerpo y marciales ligeras).
 */
export function attackAbility(c: Character, w: WeaponStats): AbilityKey {
  if (w.ranged) return "DEX";
  const monk = c.classId === "monje" && (!w.martial || w.light);
  if (w.finesse || monk) return c.abilities.DEX > c.abilities.STR ? "DEX" : "STR";
  return "STR";
}

const withMod = (dice: string, n: number) => (n === 0 ? dice : `${dice}${n > 0 ? "+" : "−"}${Math.abs(n)}`);

/** Ataques con las armas equipadas del inventario (la app no tira dados: solo muestra los números). */
export function attacks(c: Character): Attack[] {
  return c.inventory.items
    .filter((it) => it.weapon && (it.control !== "toggle" || it.equipped))
    .map((it) => {
      const w = it.weapon!;
      const ability = attackAbility(c, w);
      const mod = abilityMod(c.abilities[ability]);
      const proficient = weaponProficient(c, it, w);
      const bonus = it.bonus ?? 0;
      return {
        id: it.id,
        name: it.name,
        ability,
        proficient,
        toHit: mod + (proficient ? proficiencyBonus(c.level) : 0) + bonus,
        damage: `${withMod(w.dice, mod + bonus)} ${w.damageType}`,
        twoHanded: w.versatile && withMod(w.versatile, mod + bonus),
        range: w.range,
        mastery: w.mastery,
      };
    });
}

/** Golpe sin armas (2024): su ataque con daño y las opciones de Agarrar y Empujar, con lo que cambian la clase y las dotes. */
export interface UnarmedStrike {
  ability: AbilityKey;
  toHit: number;
  /** «1d8+3 contundente» o «4 contundente». */
  damage: string;
  /** Otro daño según lo que empuñes («1d6+3 con arma o escudo», Combate sin armas). */
  alt?: string;
  /** De dónde sale el daño, si no es el básico («Artes marciales»). */
  source?: string;
  /** Lo que añaden la clase y las dotes al golpe. */
  notes: string[];
  /** DC de la salvación (STR o DEX, la elige el objetivo) de Agarrar y Empujar: 8 + característica + PB. */
  dc: number;
  dcAbility: AbilityKey;
  /** Lo que añaden las dotes a Agarrar («Forcejeador: daño y agarre a la vez…»). */
  grappleNotes: string[];
}

const dieAvg = (die: string) => (Number(/d(\d+)/.exec(die)?.[1] ?? 0) + 1) / 2;

/**
 * Golpe sin armas: siempre con competencia. El daño básico es 1 + STR; Artes marciales (monje, con DEX si es mejor),
 * Bravucón de taberna (1d4) y Combate sin armas (1d8, o 1d6 con arma o escudo) lo cambian por un dado: se muestra
 * el que más daño hace de media.
 */
export function unarmedStrike(c: Character): UnarmedStrike {
  const feats = allFeats(c);
  const pb = proficiencyBonus(c.level);
  const mod = (a: AbilityKey) => abilityMod(c.abilities[a]);
  const monk = c.classId === "monje";
  const best: AbilityKey = monk && c.abilities.DEX > c.abilities.STR ? "DEX" : "STR";
  const options: { die?: string; ability: AbilityKey; source?: string; alt?: string }[] = [{ ability: "STR" }];
  if (monk) options.push({ die: `1${martialArtsDie(c)}`, ability: best, source: "Artes marciales" });
  if (feats.includes("Bravucón de taberna")) options.push({ die: "1d4", ability: "STR", source: "Bravucón de taberna" });
  if (feats.includes("Combate sin armas")) options.push({ die: "1d8", ability: "STR", source: "Combate sin armas", alt: "1d6" });
  const avg = (o: (typeof options)[number]) => (o.die ? dieAvg(o.die) : 1) + mod(o.ability);
  const pick = options.reduce((a, b) => (avg(b) > avg(a) ? b : a));
  const m = mod(pick.ability);
  const type = monk && c.level >= 6 ? "contundente o de fuerza" : "contundente";

  const notes: string[] = [];
  if (monk) notes.push("Artes marciales: un golpe sin armas como acción adicional tras la acción de Atacar");
  if (feats.includes("Bravucón de taberna")) notes.push("Bravucón de taberna: repites los 1 del daño; una vez por turno, al impactar en la acción de Atacar, empujas 5 ft");
  if (feats.includes("Combate sin armas")) notes.push("Combate sin armas: al inicio de tu turno, 1d4 contundente a quien tengas agarrado");
  const grappleNotes: string[] = [];
  if (feats.includes("Forcejeador")) grappleNotes.push("Forcejeador: una vez por turno, al impactar en la acción de Atacar, haces daño y agarras a la vez; ventaja contra quien tengas agarrado");

  return {
    ability: pick.ability,
    toHit: mod(pick.ability) + pb,
    damage: `${pick.die ? withMod(pick.die, m) : Math.max(0, 1 + m)} ${type}`,
    ...(pick.alt ? { alt: `${withMod(pick.alt, m)} con arma o escudo` } : {}),
    ...(pick.source ? { source: pick.source } : {}),
    notes,
    // El monje puede usar DEX también para la DC (Artes marciales, 2024).
    dc: 8 + mod(best) + pb,
    dcAbility: best,
    grappleNotes,
  };
}

export const attackLabel = (a: Attack) => `${fmt(a.toHit)} · ${a.damage}`;

/**
 * AC según la armadura y el escudo equipados (2024): ligera, base + DEX; intermedia, base + DEX (máx. 2); pesada, base.
 * Sin armadura, 10 + DEX. Suma los bonos mágicos. No cuenta Defensa sin armadura ni otros rasgos: por eso es una sugerencia
 * y la AC de la hoja se sigue editando a mano. Devuelve `null` si no hay armadura ni escudo equipados.
 */
export function armorClassFromItems(c: Character): number | null {
  const worn = c.inventory.items.filter((it) => it.armor && it.equipped);
  if (!worn.length) return null;
  const dex = abilityMod(c.abilities.DEX);
  const body = worn.find((it) => it.armor!.kind !== "shield");
  // Un escudo sin entrenamiento no da su bono (2024).
  const shields = worn.filter((it) => it.armor!.kind === "shield" && armorProficient(c, it.armor!)).slice(0, 1);
  let ac = 10 + dex;
  if (body) {
    const a = body.armor!;
    ac = a.ac + (a.kind === "light" ? dex : a.kind === "medium" ? Math.min(dex, 2) : 0) + (body.bonus ?? 0);
  }
  for (const s of shields) ac += s.armor!.ac + (s.bonus ?? 0);
  return ac;
}
