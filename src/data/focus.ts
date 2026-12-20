import { abilityMod, fmt, proficiencyBonus } from "../lib/calc";
import { martialArtsDie } from "../lib/resources";
import type { Character } from "../types/character";
import type { ActionUse } from "../types/actions";

/**
 * Técnicas del monje para la pestaña «Enfoque» (reglas 2024, parafraseadas).
 * Ref: docs/design-refs/screens/BarajaMonjeRafaga.dc.html, BarajaMonjeViento.dc.html
 */
export interface FocusTechnique {
  id: string;
  name: string;
  /** Nivel de monje en que se obtiene. */
  level: number;
  /** Chips de la cabecera: tiempo y disparador. */
  tags: string[];
  stats: (c: Character) => [string, string, boolean?][];
  text: (c: Character) => string;
  /** Formas de usarla: gratis o gastando puntos. */
  uses: ActionUse[];
}

/** Un punto de enfoque. */
const FOCUS = { key: "enfoque", n: 1 };
const dex = (c: Character) => abilityMod(c.abilities.DEX);
export const focusDC = (c: Character) => 8 + proficiencyBonus(c.level) + abilityMod(c.abilities.WIS);
export const unarmedAttack = (c: Character) => proficiencyBonus(c.level) + dex(c);
export const unarmedDamage = (c: Character) => `1${martialArtsDie(c)}${fmt(dex(c)).replace("−", "-")}`;
export const flurryHits = (c: Character) => (c.level >= 10 ? 3 : 2);
export const isOpenHand = (c: Character) => /mano abierta/i.test(c.subclass);

export const FOCUS_TECHNIQUES: FocusTechnique[] = [
  {
    id: "rafaga", name: "Ráfaga de golpes", level: 2, tags: ["Acción adicional", "Tras Atacar"],
    stats: (c) => [
      ["Coste", "1 punto"],
      ["Ataque", `${fmt(unarmedAttack(c))} × ${flurryHits(c)}`, true],
      ["Daño", `${unarmedDamage(c)} × ${flurryHits(c)}`],
      ["Tipo", "Contundente"],
      ...(isOpenHand(c) ? [["Salvación", `DC ${focusDC(c)}`, true] as [string, string, boolean]] : []),
    ],
    text: (c) =>
      `Justo después de realizar la acción de Atacar, gastas 1 punto de enfoque para hacer ${flurryHits(c) === 3 ? "tres" : "dos"} golpes sin armas como acción adicional.` +
      (isOpenHand(c) ? ` Técnica de la Mano Abierta: cada golpe que acierte puede además desconcertar (no puede usar reacciones hasta el inicio de su siguiente turno), empujar 15 ft (salvación de STR) o derribar (salvación de DEX), DC ${focusDC(c)}.` : ""),
    uses: [{ label: "Usar", note: "gasta un punto", spend: FOCUS, turn: "bonus" }],
  },
  {
    id: "defensa", name: "Defensa paciente", level: 2, tags: ["Acción adicional"],
    stats: () => [["Gratis", "Destrabarse"], ["Con 1 punto", "Destrabarse y Esquivar"]],
    text: () => "Realizas la acción de Destrabarse como acción adicional. Si además gastas 1 punto de enfoque, también realizas la acción de Esquivar: los ataques contra ti tienen desventaja y tienes ventaja en las salvaciones de DEX hasta tu siguiente turno.",
    uses: [{ label: "Destrabarse", note: "gratis", turn: "bonus" }, { label: "Destrabarse y Esquivar", note: "gasta un punto", spend: FOCUS, turn: "bonus" }],
  },
  {
    id: "viento", name: "Paso del viento", level: 2, tags: ["Acción adicional"],
    stats: (c) => [["Gratis", "Correr"], ["Con 1 punto", "Destrabarse y Correr"], ["Movimiento", `+${c.speed} ft`]],
    text: () => "Realizas la acción de Correr como acción adicional. Si además gastas 1 punto de enfoque, también te destrabas y tu distancia de salto se duplica durante el turno.",
    uses: [{ label: "Correr", note: "gratis", turn: "bonus" }, { label: "Correr y Destrabarse", note: "gasta un punto", spend: FOCUS, turn: "bonus" }],
  },
  {
    id: "desviar", name: "Desviar ataques", level: 3, tags: ["Reacción", "Al recibir un impacto"],
    stats: (c) => [
      ["Reduce", `1d10${fmt(dex(c) + c.level).replace("−", "-")}`],
      ["Devolver", `2${martialArtsDie(c)}${fmt(dex(c)).replace("−", "-")}`],
      ["Salvación", `DEX DC ${focusDC(c)}`, true],
      ["Coste", "1 punto al devolver"],
    ],
    text: (c) => `Cuando te alcanza un ataque que hace daño contundente, perforante o cortante, usas tu reacción para reducir el daño en 1d10 + ${dex(c) + c.level} (DEX + nivel). Si lo reduces a 0, puedes gastar 1 punto de enfoque para devolverlo a una criatura a 5 ft (o a 60 ft si era a distancia): salvación de DEX contra DC ${focusDC(c)} o sufre 2${martialArtsDie(c)} + ${dex(c)} del mismo tipo.`,
    uses: [{ label: "Reducir", note: "marca reacción", turn: "reaction" }, { label: "Devolver", note: "gasta un punto", spend: FOCUS }],
  },
  {
    id: "caida", name: "Caída lenta", level: 4, tags: ["Reacción", "Al caer"],
    stats: (c) => [["Reduce", `${5 * c.level} de daño`]],
    text: (c) => `Cuando caes, usas tu reacción para reducir el daño de la caída en ${5 * c.level} (5 × tu nivel de monje).`,
    uses: [{ label: "Usar", note: "marca reacción", turn: "reaction" }],
  },
  {
    id: "aturdidor", name: "Golpe aturdidor", level: 5, tags: ["Al impactar", "1 vez por turno"],
    stats: (c) => [["Coste", "1 punto"], ["Salvación", `CON DC ${focusDC(c)}`, true]],
    text: (c) => `Una vez por turno, cuando aciertas a una criatura con un arma de monje o un golpe sin armas, puedes gastar 1 punto de enfoque. Hace una salvación de CON contra DC ${focusDC(c)}: si falla, queda Aturdida hasta el inicio de tu siguiente turno; si la supera, su velocidad se reduce a la mitad y el siguiente ataque contra ella tiene ventaja.`,
    uses: [{ label: "Usar", note: "gasta un punto", spend: FOCUS }],
  },
];

export const techniquesFor = (c: Character) => FOCUS_TECHNIQUES.filter((t) => c.level >= t.level);
