import type { AbilityKey, Character } from "../types/character";
import type { ArmorStats, Item, WeaponStats } from "../types/items";
import { abilityMod, fmt, proficiencyBonus } from "./calc";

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
