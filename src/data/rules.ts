import type { Character } from "../types/character";
import { abilityMod, fmt, grappleDC, proficiencyBonus, saveBonus, skillBonus } from "../lib/calc";

/**
 * Reglas para la pestaña Reglas (buscador + categorías). Ref: docs/design-refs/screens/ReglasBuscador.dc.html
 * TEXTO DE EJEMPLO: paráfrasis propia de las reglas 2024. Sustituir por el texto del SRD 5.2 (CC-BY-4.0) si se quiere literal.
 * Cada regla puede mostrar los números del personaje: `badge` (junto al título) y `stats` (al desplegarla).
 */
export type RuleCategory = "acciones" | "combate" | "condiciones" | "descanso";
export type RuleIcon =
  | "hand" | "push" | "prone" | "eye" | "shield" | "bolt" | "run" | "dodge" | "help" | "search" | "book" | "speech" | "clock"
  | "swords" | "magic" | "jump" | "fall" | "breath" | "chain" | "fear" | "stun" | "blind" | "heart" | "ear" | "poison"
  | "pause" | "sleep" | "ghost" | "stone" | "tired" | "moon" | "sun" | "dice" | "flag";

export interface RuleStat { label: string; value: string; detail?: string }
export interface Rule {
  id: string;
  title: string;
  category: RuleCategory;
  icon: RuleIcon;
  /** Texto breve (se ve al desplegar). */
  summary: string;
  /** Texto completo (modal «Ver texto completo»). Si falta, se usa el resumen. */
  text?: string;
  /** Parte del turno que consume (muestra el botón «Marcar …»). */
  turn?: "action" | "bonus" | "reaction";
  badge?: (c: Character) => string;
  stats?: (c: Character) => RuleStat[];
}

export const CATEGORIES: { id: RuleCategory; label: string }[] = [
  { id: "acciones", label: "Acciones" },
  { id: "combate", label: "Combate" },
  { id: "condiciones", label: "Condiciones" },
  { id: "descanso", label: "Descanso" },
];

const mod = (c: Character, a: keyof Character["abilities"]) => abilityMod(c.abilities[a]);
const dcStat = (c: Character): RuleStat => ({
  label: "CD", value: String(grappleDC(c)), detail: `8 + FUE ${fmt(mod(c, "FUE"))} + comp. ${proficiencyBonus(c.level)}`,
});
const best = (c: Character, ...skills: Parameters<typeof skillBonus>[1][]) => Math.max(...skills.map((s) => skillBonus(c, s)));

/** Ataques por acción de Atacar (Ataque adicional 2024: guerrero 2/3/4 a nv. 5/11/20; bárbaro, explorador, monje y paladín 2 a nv. 5). */
export function attacksPerAction(c: Character) {
  if (c.classId === "guerrero") return c.level >= 20 ? 4 : c.level >= 11 ? 3 : c.level >= 5 ? 2 : 1;
  if (["barbaro", "explorador", "monje", "paladin"].includes(c.classId)) return c.level >= 5 ? 2 : 1;
  return 1;
}
const weaponAttack = (c: Character, a: "FUE" | "DES") => mod(c, a) + proficiencyBonus(c.level);

export const RULES: Rule[] = [
  // — Acciones —
  {
    id: "atacar", title: "Atacar", category: "acciones", icon: "swords", turn: "action",
    badge: (c) => (attacksPerAction(c) > 1 ? `${attacksPerAction(c)} ataques` : fmt(Math.max(weaponAttack(c, "FUE"), weaponAttack(c, "DES")))),
    stats: (c) => [
      { label: "Ataques", value: String(attacksPerAction(c)), detail: attacksPerAction(c) > 1 ? "Ataque adicional" : "por acción" },
      { label: "Ataque", value: `${fmt(weaponAttack(c, "FUE"))} / ${fmt(weaponAttack(c, "DES"))}`, detail: "FUE / DES + comp." },
    ],
    summary: "Haces un ataque con un arma o sin armas. Si tienes Ataque adicional, haces varios ataques con la misma acción y puedes moverte entre ellos. Agarrar y Empujar pueden sustituir a cualquiera de ellos.",
    text: "Con la acción de Atacar haces una tirada de ataque con un arma o un ataque sin armas. Sumas el modificador de FUE (cuerpo a cuerpo) o de DES (a distancia, o armas sutiles con cualquiera de los dos) y tu bonificador de competencia si eres competente con el arma. Puedes equipar o desequipar un arma como parte de cada ataque. Si tienes Ataque adicional, haces más de un ataque con la misma acción y puedes repartir tu movimiento entre ellos. Cualquiera de esos ataques puede sustituirse por Agarrar o Empujar.",
  },
  {
    id: "agarrar", title: "Agarrar", category: "acciones", icon: "hand", turn: "action",
    badge: (c) => `CD ${grappleDC(c)}`,
    stats: (c) => [dcStat(c), { label: "Escapar", value: `${fmt(skillBonus(c, "Atletismo"))} / ${fmt(skillBonus(c, "Acrobacias"))}`, detail: "Atletismo / Acrobacias" }],
    summary: "Con una mano libre, en lugar de uno de tus ataques, intentas agarrar a una criatura a tu alcance (como mucho un tamaño mayor que tú). Hace una salvación de FUE o DES contra tu CD; si falla, queda agarrada.",
    text: "Agarrar es una opción del ataque sin armas: sustituye a uno de los ataques de tu acción de Atacar. Necesitas una mano libre y el objetivo no puede ser más de un tamaño mayor que tú. El objetivo hace una tirada de salvación de Fuerza o Destreza (a su elección) contra tu CD (8 + mod. de FUE + competencia). Si falla, tiene el estado Agarrado. Puedes soltarlo cuando quieras. Mientras lo agarras puedes moverte arrastrándolo, pero cada pie cuesta uno extra salvo que sea dos o más tamaños menor que tú. Para escapar, la criatura agarrada usa su acción para una prueba de FUE (Atletismo) o DES (Acrobacias) contra la misma CD.",
  },
  {
    id: "empujar", title: "Empujar", category: "acciones", icon: "push", turn: "action",
    badge: (c) => `CD ${grappleDC(c)}`, stats: (c) => [dcStat(c)],
    summary: "En lugar de uno de tus ataques, empujas a una criatura a tu alcance (como mucho un tamaño mayor). Salvación de FUE o DES contra tu CD: si falla, la alejas 5 ft o la derribas.",
  },
  {
    id: "esconderse", title: "Esconderse", category: "acciones", icon: "eye", turn: "action",
    badge: (c) => fmt(skillBonus(c, "Sigilo")),
    stats: (c) => [{ label: "Sigilo", value: fmt(skillBonus(c, "Sigilo")), detail: "contra CD 15" }],
    summary: "Necesitas estar muy oscurecido o tras cobertura de tres cuartos o total, y fuera de la vista de los enemigos. Prueba de DES (Sigilo) CD 15: si la superas, obtienes el estado Invisible hasta que hagas ruido, ataques o te encuentren.",
  },
  {
    id: "buscar", title: "Buscar", category: "acciones", icon: "search", turn: "action",
    badge: (c) => fmt(skillBonus(c, "Percepción")),
    stats: (c) => [
      { label: "Percepción", value: fmt(skillBonus(c, "Percepción")) },
      { label: "Perspicacia", value: fmt(skillBonus(c, "Perspicacia")) },
      { label: "Pasiva", value: String(10 + skillBonus(c, "Percepción")), detail: "Percepción pasiva" },
    ],
    summary: "Prueba de SAB para notar algo que no es evidente: Percepción (criaturas u objetos ocultos), Perspicacia (estado de ánimo), Medicina (dolencias) o Supervivencia (rastros).",
  },
  {
    id: "estudiar", title: "Estudiar", category: "acciones", icon: "book", turn: "action",
    badge: (c) => fmt(best(c, "Arcanos", "Historia", "Investigación", "Naturaleza", "Religión")),
    stats: (c) => (["Arcanos", "Historia", "Investigación", "Naturaleza", "Religión"] as const).map((s) => ({ label: s, value: fmt(skillBonus(c, s)) })),
    summary: "Prueba de INT para recordar o deducir algo: Arcanos (magia), Historia, Investigación (pistas), Naturaleza o Religión.",
  },
  {
    id: "influir", title: "Influir", category: "acciones", icon: "speech", turn: "action",
    badge: (c) => fmt(best(c, "Persuasión", "Engaño", "Intimidación", "Interpretación")),
    stats: (c) => (["Persuasión", "Engaño", "Intimidación", "Interpretación", "Trato con animales"] as const).map((s) => ({ label: s, value: fmt(skillBonus(c, s)) })),
    summary: "Intentas convencer a una criatura que no está decidida. Según cómo: Persuasión, Engaño, Intimidación, Interpretación o, con animales, Trato con animales. Si es hostil o le pides algo que va contra su naturaleza, no funciona.",
  },
  {
    id: "correr", title: "Correr", category: "acciones", icon: "run", turn: "action",
    badge: (c) => `${c.speed * 2} ft`,
    stats: (c) => [{ label: "Movimiento total", value: `${c.speed * 2} ft`, detail: `velocidad ${c.speed} × 2` }],
    summary: "Obtienes movimiento adicional igual a tu velocidad durante este turno.",
  },
  { id: "esquivar", title: "Esquivar", category: "acciones", icon: "dodge", turn: "action",
    summary: "Hasta el inicio de tu próximo turno, los ataques contra ti tienen desventaja (si ves al atacante) y tienes ventaja en las salvaciones de DES. Lo pierdes si quedas incapacitado o tu velocidad es 0." },
  { id: "destrabarse", title: "Destrabarse", category: "acciones", icon: "run", turn: "action",
    summary: "Tu movimiento no provoca ataques de oportunidad durante el resto del turno." },
  { id: "ayudar", title: "Ayudar", category: "acciones", icon: "help", turn: "action",
    summary: "Das ventaja a un aliado en su próxima prueba de característica con una habilidad o herramienta en la que eres competente, o en su próximo ataque contra un enemigo a 5 ft de ti." },
  { id: "preparar", title: "Preparar", category: "acciones", icon: "clock", turn: "action",
    summary: "Eliges un desencadenante y una acción (o moverte). Cuando ocurre, puedes usar tu reacción para hacerlo. Preparar un conjuro requiere concentración y gastar el espacio al prepararlo." },
  { id: "usar-objeto", title: "Usar un objeto", category: "acciones", icon: "hand", turn: "action",
    summary: "Usas un objeto que requiere una acción. Beber una poción es una acción adicional. Interactuar con un objeto (abrir una puerta, desenvainar) es gratis una vez por turno." },

  // — Combate —
  {
    id: "oportunidad", title: "Ataque de oportunidad", category: "combate", icon: "swords", turn: "reaction",
    summary: "Cuando una criatura que ves sale de tu alcance usando su movimiento, puedes usar tu reacción para hacerle un ataque cuerpo a cuerpo. No se provoca si se destraba, se teletransporta o la mueven sin que use su movimiento.",
  },
  {
    id: "lanzar-conjuro", title: "Lanzar un conjuro", category: "combate", icon: "magic", turn: "action",
    summary: "Cada conjuro indica su tiempo de lanzamiento. En un mismo turno solo puedes gastar un espacio de conjuro. Los conjuros de concentración terminan si lanzas otro de concentración.",
  },
  {
    id: "concentracion", title: "Concentración", category: "combate", icon: "bolt",
    badge: (c) => `CON ${fmt(saveBonus(c, "CON"))}`,
    stats: (c) => [{ label: "Salvación de CON", value: fmt(saveBonus(c, "CON")) }, { label: "CD", value: "10 o ½ daño", detail: "lo que sea mayor, máx. 30" }],
    summary: "Si recibes daño mientras te concentras, haz una salvación de CON con CD 10 o la mitad del daño (lo mayor, hasta 30). Si fallas, el conjuro termina. También termina si quedas incapacitado o mueres.",
  },
  {
    id: "cobertura", title: "Cobertura", category: "combate", icon: "shield", badge: () => "+2 / +5",
    stats: () => [{ label: "Media", value: "+2", detail: "CA y salvaciones de DES" }, { label: "Tres cuartos", value: "+5", detail: "CA y salvaciones de DES" }],
    summary: "Media cobertura: +2 a la CA y a las salvaciones de DES. Tres cuartos: +5. Cobertura total: no se te puede apuntar directamente.",
  },
  {
    id: "iniciativa", title: "Iniciativa", category: "combate", icon: "dice",
    badge: (c) => fmt(mod(c, "DES")),
    stats: (c) => [{ label: "Iniciativa", value: fmt(mod(c, "DES")), detail: "prueba de DES" }],
    summary: "Al empezar el combate todos tiran iniciativa (prueba de DES). Si estás sorprendido, tienes desventaja en esa tirada.",
  },
  { id: "ventaja", title: "Ventaja y desventaja", category: "combate", icon: "dice",
    summary: "Con ventaja tiras dos d20 y usas el mayor; con desventaja, el menor. Si tienes ambas, se anulan y tiras uno solo, sin importar cuántas fuentes haya de cada una." },
  { id: "critico", title: "Golpe crítico", category: "combate", icon: "swords",
    summary: "Con un 20 natural en un ataque aciertas siempre y es crítico: tira dos veces los dados de daño del ataque y suma los modificadores una sola vez. Un 1 natural siempre falla." },
  {
    id: "salto", title: "Saltar", category: "combate", icon: "jump",
    badge: (c) => `${c.abilities.FUE} ft`,
    stats: (c) => [
      { label: "Longitud", value: `${c.abilities.FUE} ft`, detail: "con 10 ft de carrera (mitad sin)" },
      { label: "Altura", value: `${Math.max(0, 3 + mod(c, "FUE"))} ft`, detail: "3 + mod. FUE, con carrera" },
    ],
    summary: "Salto de longitud: tantos pies como tu puntuación de FUE si corres 10 ft antes (la mitad sin carrera). Salto de altura: 3 + mod. de FUE pies con carrera (la mitad sin). Cada pie saltado cuesta un pie de movimiento.",
  },
  {
    id: "caida", title: "Caída", category: "combate", icon: "fall", badge: () => "1d6 / 10 ft",
    summary: "Al caer recibes 1d6 de daño contundente por cada 10 ft (máximo 20d6) y quedas derribado, salvo que evites el daño.",
  },
  {
    id: "respiracion", title: "Contener la respiración", category: "combate", icon: "breath",
    badge: (c) => `${Math.max(1, 1 + mod(c, "CON"))} min`,
    stats: (c) => [{ label: "Aguantas", value: `${Math.max(1, 1 + mod(c, "CON"))} min`, detail: "1 + mod. CON (mín. 30 s)" }],
    summary: "Puedes contener la respiración 1 + mod. de CON minutos (mínimo 30 segundos). Después, al final de cada turno sin aire, ganas un nivel de agotamiento.",
  },
  {
    id: "salvaciones-muerte", title: "Salvaciones contra muerte", category: "combate", icon: "heart",
    summary: "Con 0 PG, al inicio de tu turno tira 1d20: con 10 o más es un éxito; si no, un fracaso. Con 3 éxitos te estabilizas; con 3 fracasos mueres. Un 20 natural te devuelve 1 PG; un 1 natural cuenta como dos fracasos. Recibir daño suma un fracaso (dos si es crítico). En la hoja aparecen al llegar a 0 PG.",
  },

  // — Condiciones (2024) —
  { id: "agarrado", title: "Agarrado", category: "condiciones", icon: "hand",
    summary: "Tu velocidad es 0. Tienes desventaja en los ataques contra cualquiera que no sea quien te agarra. Quien te agarra puede moverte (cuesta movimiento extra). Termina si te alejan de su alcance o queda incapacitado." },
  { id: "apresado", title: "Apresado", category: "condiciones", icon: "chain",
    summary: "Velocidad 0. Desventaja en tus ataques y en salvaciones de DES. Los ataques contra ti tienen ventaja." },
  { id: "asustado", title: "Asustado", category: "condiciones", icon: "fear",
    summary: "Desventaja en pruebas y ataques mientras veas la fuente de tu miedo. No puedes acercarte voluntariamente a ella." },
  { id: "aturdido", title: "Aturdido", category: "condiciones", icon: "stun",
    summary: "Estás incapacitado. Fallas automáticamente las salvaciones de FUE y DES. Los ataques contra ti tienen ventaja." },
  { id: "cegado", title: "Cegado", category: "condiciones", icon: "blind",
    summary: "No ves y fallas las pruebas que requieren vista. Los ataques contra ti tienen ventaja y los tuyos, desventaja." },
  { id: "derribado", title: "Derribado", category: "condiciones", icon: "prone",
    summary: "Solo puedes arrastrarte o levantarte (cuesta la mitad de tu velocidad). Desventaja en tus ataques. Los ataques contra ti tienen ventaja si el atacante está a 5 ft; si no, desventaja." },
  { id: "encantado", title: "Encantado", category: "condiciones", icon: "heart",
    summary: "No puedes atacar a quien te encantó ni dirigirle efectos dañinos. Esa criatura tiene ventaja en sus pruebas para interactuar socialmente contigo." },
  { id: "ensordecido", title: "Ensordecido", category: "condiciones", icon: "ear",
    summary: "No oyes y fallas las pruebas que requieren oído." },
  { id: "envenenado", title: "Envenenado", category: "condiciones", icon: "poison",
    summary: "Desventaja en las tiradas de ataque y en las pruebas de característica." },
  { id: "incapacitado", title: "Incapacitado", category: "condiciones", icon: "pause",
    summary: "No puedes realizar acciones, acciones adicionales ni reacciones. Tu concentración se rompe. No puedes hablar. Si lo estás al tirar iniciativa, tienes desventaja." },
  { id: "inconsciente", title: "Inconsciente", category: "condiciones", icon: "sleep",
    summary: "Estás incapacitado y derribado, sueltas lo que llevas y no percibes nada. Velocidad 0. Fallas las salvaciones de FUE y DES. Los ataques contra ti tienen ventaja y, si el atacante está a 5 ft, cualquier impacto es crítico." },
  { id: "invisible", title: "Invisible", category: "condiciones", icon: "ghost",
    summary: "Tienes ventaja en la iniciativa. Los efectos que requieren verte no te afectan salvo que el lanzador te vea. Tus ataques tienen ventaja y los ataques contra ti, desventaja." },
  { id: "paralizado", title: "Paralizado", category: "condiciones", icon: "stun",
    summary: "Estás incapacitado y tu velocidad es 0. Fallas las salvaciones de FUE y DES. Los ataques contra ti tienen ventaja y, desde 5 ft, cualquier impacto es crítico." },
  { id: "petrificado", title: "Petrificado", category: "condiciones", icon: "stone",
    summary: "Te conviertes en sustancia inanimada: incapacitado, velocidad 0, resistencia a todo el daño e inmune al veneno. Fallas salvaciones de FUE y DES; los ataques contra ti tienen ventaja." },
  {
    id: "agotamiento", title: "Agotamiento", category: "condiciones", icon: "tired",
    summary: "Es acumulativo (niveles 1 a 6). Cada nivel resta 2 a tus pruebas con d20 y 5 ft a tu velocidad. Con 6 niveles mueres. Un descanso largo quita un nivel.",
  },

  // — Descanso —
  { id: "descanso-corto", title: "Descanso corto", category: "descanso", icon: "moon",
    summary: "1 hora de descanso. Puedes gastar dados de golpe: por cada uno, tíralo y suma tu mod. de CON a los PG. Algunos rasgos se recuperan. Desde la hoja: botón «Descanso corto»." },
  { id: "descanso-largo", title: "Descanso largo", category: "descanso", icon: "sun",
    summary: "8 horas (al menos 6 de sueño). Recuperas todos los PG, todos los dados de golpe y los recursos, y reduces el agotamiento en 1. Solo uno cada 24 horas. Desde la hoja: botón «Descanso largo»." },
];
