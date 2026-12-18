import type { AoeShape } from "../lib/aoe";
import type { AbilityKey } from "./character";

export type CastingTime = "action" | "bonus" | "reaction" | "minute";

/** Dados que escalan: con espacios superiores (`perSlot`) o, en trucos, con el nivel del personaje (5, 11, 17). */
export interface SpellDice {
  dice: string;              // "8d6"
  perSlot?: string;          // "1d6" por cada nivel de slot por encima del del conjuro
  cantripScales?: boolean;   // trucos: ×2 a nivel 5, ×3 a 11, ×4 a 17
  addMod?: boolean;          // suma el modificador de lanzamiento
  flat?: number;             // bono fijo (Proyectil mágico: +1)
  perSlotFlat?: number;      // bono fijo por cada nivel de slot por encima (Falsa vida: +5)
  temp?: boolean;            // curación: son HP temporales
}

export interface Spell {
  id: string;
  name: string;
  /** 0 = truco. */
  level: number;
  school: string;
  time: CastingTime;
  /** Tiempo de lanzamiento cuando es de un minuto o más («10 minutos», «1 hora»). */
  castTime?: string;
  range: string;
  /** Material: su descripción, o `true` si solo se sabe que lleva componente material. */
  components: { v?: boolean; s?: boolean; m?: string | true };
  duration: string;
  concentration?: boolean;
  ritual?: boolean;
  /** Salvación que pide al objetivo (se muestra con tu DC). */
  save?: AbilityKey;
  /** Requiere tirada de ataque de conjuro (se muestra tu bono). */
  attack?: boolean;
  /** Daño; `extra` es un segundo daño que se suma (Tormenta de hielo: 2d10 contundente + 4d6 frío). */
  damage?: SpellDice & { type: string; extra?: SpellDice & { type: string } };
  heal?: SpellDice;
  /** Varios proyectiles o rayos: "3 dardos", "+1 por nivel de slot". */
  count?: { base: number; perSlot?: number; cantripScales?: boolean; unit: string };
  area?: AoeShape;
  /** Otra forma que permite el conjuro (Muro de fuego: recto o en anillo); la escena deja elegir entre ambas. */
  areaAlt?: AoeShape;
  /** Dónde nace el área: desde ti (cono, línea, emanación…) o en un punto a distancia. */
  areaFrom?: "self" | "point";
  text: string;
  higher?: string;
}

/** Texto original en inglés de un conjuro del SRD (data/spellsEn.ts, generado). Markdown simple: **negrita**, *cursiva*, listas y tablas. */
export interface SpellEn {
  name: string;
  school: string;
  /** Tiempo de lanzamiento: «Action», «Bonus Action», «Reaction», «1 minute»… */
  time: string;
  range: string;
  /** «V, S, M (a bit of fleece)». */
  components: string;
  duration: string;
  text: string;
  higher?: string;
}
