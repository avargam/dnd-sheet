import type { AoeShape } from "../lib/aoe";
import type { AbilityKey } from "./character";

export type CastingTime = "action" | "bonus" | "reaction" | "minute";

/** Dados que escalan: con espacios superiores (`perSlot`) o, en trucos, con el nivel del personaje (5, 11, 17). */
export interface SpellDice {
  dice: string;              // "8d6"
  perSlot?: string;          // "1d6" por cada nivel de espacio por encima del del conjuro
  cantripScales?: boolean;   // trucos: ×2 a nivel 5, ×3 a 11, ×4 a 17
  addMod?: boolean;          // suma el modificador de lanzamiento
  flat?: number;             // bono fijo (Proyectil mágico: +1)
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
  /** Salvación que pide al objetivo (se muestra con tu CD). */
  save?: AbilityKey;
  /** Requiere tirada de ataque de conjuro (se muestra tu bono). */
  attack?: boolean;
  damage?: SpellDice & { type: string };
  heal?: SpellDice;
  /** Varios proyectiles o rayos: "3 dardos", "+1 por nivel de espacio". */
  count?: { base: number; perSlot?: number; cantripScales?: boolean; unit: string };
  area?: AoeShape;
  /** Dónde nace el área: desde ti (cono, línea, emanación…) o en un punto a distancia. */
  areaFrom?: "self" | "point";
  text: string;
  higher?: string;
}
