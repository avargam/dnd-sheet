import type { Character } from "../types/character";
import { abilityMod, fmt, grappleDC, proficiencyBonus, saveBonus, skillBonus } from "../lib/calc";
import { initiative } from "../lib/initiative";

/**
 * Reglas para la pestaña Reglas (buscador + categorías). Ref: docs/design-refs/screens/ReglasBuscador.dc.html
 * TEXTO DE EJEMPLO: paráfrasis propia de las reglas 2024. Sustituir por el texto del SRD 5.2 (CC-BY-4.0) si se quiere literal.
 * Cada regla puede mostrar los números del personaje: `badge` (junto al título) y `stats` (al desplegarla).
 */
export type RuleCategory = "acciones" | "combate" | "armas" | "condiciones" | "entorno" | "magia" | "descanso";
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
  { id: "armas", label: "Armas" },
  { id: "condiciones", label: "Condiciones" },
  { id: "entorno", label: "Entorno" },
  { id: "magia", label: "Magia" },
  { id: "descanso", label: "Descanso" },
];

const mod = (c: Character, a: keyof Character["abilities"]) => abilityMod(c.abilities[a]);
const dcStat = (c: Character): RuleStat => ({
  label: "DC", value: String(grappleDC(c)), detail: `8 + STR ${fmt(mod(c, "STR"))} + comp. ${proficiencyBonus(c.level)}`,
});
const best = (c: Character, ...skills: Parameters<typeof skillBonus>[1][]) => Math.max(...skills.map((s) => skillBonus(c, s)));

/** Ataques por acción de Atacar (Ataque adicional 2024: guerrero 2/3/4 a nv. 5/11/20; bárbaro, explorador, monje y paladín 2 a nv. 5; Colegio del Valor 2 a nv. 6). */
export function attacksPerAction(c: Character) {
  if (c.classId === "guerrero") return c.level >= 20 ? 4 : c.level >= 11 ? 3 : c.level >= 5 ? 2 : 1;
  if (["barbaro", "explorador", "monje", "paladin"].includes(c.classId)) return c.level >= 5 ? 2 : 1;
  if (c.classId === "bardo" && c.subclass === "Colegio del Valor" && c.level >= 6) return 2;
  return 1;
}
const weaponAttack = (c: Character, a: "STR" | "DEX") => mod(c, a) + proficiencyBonus(c.level);

export const RULES: Rule[] = [
  // — Acciones —
  {
    id: "atacar", title: "Atacar", category: "acciones", icon: "swords", turn: "action",
    badge: (c) => (attacksPerAction(c) > 1 ? `${attacksPerAction(c)} ataques` : fmt(Math.max(weaponAttack(c, "STR"), weaponAttack(c, "DEX")))),
    stats: (c) => [
      { label: "Ataques", value: String(attacksPerAction(c)), detail: attacksPerAction(c) > 1 ? "Ataque adicional" : "por acción" },
      { label: "Ataque", value: `${fmt(weaponAttack(c, "STR"))} / ${fmt(weaponAttack(c, "DEX"))}`, detail: "STR / DEX + comp." },
    ],
    summary: "Haces un ataque con un arma o sin armas. Si tienes Ataque adicional, haces varios ataques con la misma acción y puedes moverte entre ellos. Agarrar y Empujar pueden sustituir a cualquiera de ellos.",
    text: "Con la acción de Atacar haces una tirada de ataque con un arma o un ataque sin armas. Sumas el modificador de STR (cuerpo a cuerpo) o de DEX (a distancia, o armas sutiles con cualquiera de los dos) y tu bonificador de competencia si eres competente con el arma. Puedes equipar o desequipar un arma como parte de cada ataque. Si tienes Ataque adicional, haces más de un ataque con la misma acción y puedes repartir tu movimiento entre ellos. Cualquiera de esos ataques puede sustituirse por Agarrar o Empujar.",
  },
  {
    id: "agarrar", title: "Agarrar", category: "acciones", icon: "hand", turn: "action",
    badge: (c) => `DC ${grappleDC(c)}`,
    stats: (c) => [dcStat(c), { label: "Escapar", value: `${fmt(skillBonus(c, "Atletismo"))} / ${fmt(skillBonus(c, "Acrobacias"))}`, detail: "Atletismo / Acrobacias" }],
    summary: "Con una mano libre, en lugar de uno de tus ataques, intentas agarrar a una criatura a tu alcance (como mucho un tamaño mayor que tú). Hace una salvación de STR o DEX contra tu DC; si falla, queda agarrada.",
    text: "Agarrar es una opción del ataque sin armas: sustituye a uno de los ataques de tu acción de Atacar. Necesitas una mano libre y el objetivo no puede ser más de un tamaño mayor que tú. El objetivo hace una tirada de salvación de Fuerza o Destreza (a su elección) contra tu DC (8 + mod. de STR + competencia). Si falla, tiene el estado Agarrado. Puedes soltarlo cuando quieras. Mientras lo agarras puedes moverte arrastrándolo, pero cada pie cuesta uno extra salvo que sea dos o más tamaños menor que tú. Para escapar, la criatura agarrada usa su acción para una prueba de STR (Atletismo) o DEX (Acrobacias) contra la misma DC.",
  },
  {
    id: "empujar", title: "Empujar", category: "acciones", icon: "push", turn: "action",
    badge: (c) => `DC ${grappleDC(c)}`, stats: (c) => [dcStat(c)],
    summary: "En lugar de uno de tus ataques, empujas a una criatura a tu alcance (como mucho un tamaño mayor). Salvación de STR o DEX contra tu DC: si falla, la alejas 5 ft o la derribas.",
  },
  {
    id: "esconderse", title: "Esconderse", category: "acciones", icon: "eye", turn: "action",
    badge: (c) => fmt(skillBonus(c, "Sigilo")),
    stats: (c) => [{ label: "Sigilo", value: fmt(skillBonus(c, "Sigilo")), detail: "contra DC 15" }],
    summary: "Necesitas estar muy oscurecido o tras cobertura de tres cuartos o total, y fuera de la vista de los enemigos. Prueba de DEX (Sigilo) DC 15: si la superas, obtienes el estado Invisible hasta que hagas ruido, ataques o te encuentren.",
  },
  {
    id: "buscar", title: "Buscar", category: "acciones", icon: "search", turn: "action",
    badge: (c) => fmt(skillBonus(c, "Percepción")),
    stats: (c) => [
      { label: "Percepción", value: fmt(skillBonus(c, "Percepción")) },
      { label: "Perspicacia", value: fmt(skillBonus(c, "Perspicacia")) },
      { label: "Pasiva", value: String(10 + skillBonus(c, "Percepción")), detail: "Percepción pasiva" },
    ],
    summary: "Prueba de WIS para notar algo que no es evidente: Percepción (criaturas u objetos ocultos), Perspicacia (estado de ánimo), Medicina (dolencias) o Supervivencia (rastros).",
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
    summary: "Hasta el inicio de tu próximo turno, los ataques contra ti tienen desventaja (si ves al atacante) y tienes ventaja en las salvaciones de DEX. Lo pierdes si quedas incapacitado o tu velocidad es 0." },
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
    summary: "Cada conjuro indica su tiempo de lanzamiento. En un mismo turno solo puedes gastar un slot de conjuro. Los conjuros de concentración terminan si lanzas otro de concentración.",
  },
  {
    id: "concentracion", title: "Concentración", category: "combate", icon: "bolt",
    badge: (c) => `CON ${fmt(saveBonus(c, "CON"))}`,
    stats: (c) => [{ label: "Salvación de CON", value: fmt(saveBonus(c, "CON")) }, { label: "DC", value: "10 o ½ daño", detail: "lo que sea mayor, máx. 30" }],
    summary: "Si recibes daño mientras te concentras, haz una salvación de CON con DC 10 o la mitad del daño (lo mayor, hasta 30). Si fallas, el conjuro termina. También termina si quedas incapacitado o mueres.",
  },
  {
    id: "cobertura", title: "Cobertura", category: "combate", icon: "shield", badge: () => "+2 / +5",
    stats: () => [{ label: "Media", value: "+2", detail: "AC y salvaciones de DEX" }, { label: "Tres cuartos", value: "+5", detail: "AC y salvaciones de DEX" }],
    summary: "Media cobertura: +2 a la AC y a las salvaciones de DEX. Tres cuartos: +5. Cobertura total: no se te puede apuntar directamente.",
  },
  {
    id: "iniciativa", title: "Iniciativa", category: "combate", icon: "dice",
    badge: (c) => fmt(initiative(c).bonus),
    stats: (c) => {
      const ini = initiative(c);
      return [{
        label: "Iniciativa", value: fmt(ini.bonus),
        detail: [ini.parts.map((p) => p.label).join(" + "), ...(ini.advantage.length ? ["con ventaja"] : [])].join(", "),
      }];
    },
    summary: "Al empezar el combate todos tiran iniciativa (prueba de DEX). Si estás sorprendido, tienes desventaja en esa tirada.",
  },
  { id: "ventaja", title: "Ventaja y desventaja", category: "combate", icon: "dice",
    summary: "Con ventaja tiras dos d20 y usas el mayor; con desventaja, el menor. Si tienes ambas, se anulan y tiras uno solo, sin importar cuántas fuentes haya de cada una." },
  { id: "critico", title: "Golpe crítico", category: "combate", icon: "swords",
    summary: "Con un 20 natural en un ataque aciertas siempre y es crítico: tira dos veces los dados de daño del ataque y suma los modificadores una sola vez. Un 1 natural siempre falla." },
  {
    id: "salto", title: "Saltar", category: "combate", icon: "jump",
    badge: (c) => `${c.abilities.STR} ft`,
    stats: (c) => [
      { label: "Longitud", value: `${c.abilities.STR} ft`, detail: "con 10 ft de carrera (mitad sin)" },
      { label: "Altura", value: `${Math.max(0, 3 + mod(c, "STR"))} ft`, detail: "3 + mod. STR, con carrera" },
    ],
    summary: "Salto de longitud: tantos pies como tu puntuación de STR si corres 10 ft antes (la mitad sin carrera). Salto de altura: 3 + mod. de STR pies con carrera (la mitad sin). Cada pie saltado cuesta un pie de movimiento.",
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
    summary: "Con 0 HP, al inicio de tu turno tira 1d20: con 10 o más es un éxito; si no, un fracaso. Con 3 éxitos te estabilizas; con 3 fracasos mueres. Un 20 natural te devuelve 1 HP; un 1 natural cuenta como dos fracasos. Recibir daño suma un fracaso (dos si es crítico). En la hoja aparecen al llegar a 0 HP.",
  },

  // — Armas: propiedades y maestrías —
  { id: "prop-municion", title: "Munición (propiedad)", category: "armas", icon: "swords",
    summary: "Solo atacas a distancia si tienes munición; cada ataque gasta una. Sacarla es parte del ataque (cargar un arma a una mano requiere la otra mano libre). Tras el combate, en 1 minuto recuperas la mitad (redondeando abajo) de la que usaste." },
  { id: "prop-sutil", title: "Sutil (propiedad)", category: "armas", icon: "swords",
    summary: "Para el ataque y el daño usas STR o DEX, a tu elección, pero la misma para ambos." },
  { id: "prop-pesada", title: "Pesada (propiedad)", category: "armas", icon: "swords",
    summary: "Desventaja en los ataques si es cuerpo a cuerpo y tu STR es menor de 13, o si es a distancia y tu DEX es menor de 13." },
  { id: "prop-ligera", title: "Ligera (propiedad)", category: "armas", icon: "swords", turn: "bonus",
    summary: "Al usar la acción de Atacar con un arma ligera, puedes hacer un ataque extra como acción adicional ese turno con otra arma ligera distinta. A ese ataque no le sumas tu modificador de característica al daño, salvo que sea negativo (el estilo Combate con dos armas sí lo suma). Ejemplo: espada corta en una mano y daga en la otra." },
  { id: "prop-recarga", title: "Recarga (propiedad)", category: "armas", icon: "swords",
    summary: "Solo disparas una pieza de munición por acción, acción adicional o reacción, aunque tengas varios ataques. (El Experto en ballestas lo ignora.)" },
  { id: "prop-distancia", title: "Distancia (propiedad)", category: "armas", icon: "swords",
    summary: "Las armas de munición o arrojadizas indican dos distancias, p. ej. 80/320: la normal y la larga. Más allá de la normal atacas con desventaja; más allá de la larga no puedes atacar." },
  { id: "prop-alcance", title: "Alcance (propiedad)", category: "armas", icon: "swords",
    summary: "Suma 5 ft a tu alcance al atacar con ella, también para los ataques de oportunidad." },
  { id: "prop-arrojadiza", title: "Arrojadiza (propiedad)", category: "armas", icon: "swords",
    summary: "Puedes lanzarla para atacar a distancia, y sacarla es parte del ataque. Si es cuerpo a cuerpo, usas la misma característica que al atacar cuerpo a cuerpo con ella." },
  { id: "prop-dos-manos", title: "A dos manos (propiedad)", category: "armas", icon: "swords",
    summary: "Necesitas las dos manos para atacar con ella." },
  { id: "prop-versatil", title: "Versátil (propiedad)", category: "armas", icon: "swords",
    summary: "Se usa con una o dos manos. El daño entre paréntesis, p. ej. 1d8 (1d10), es el que hace cuerpo a cuerpo empuñada a dos manos." },
  { id: "armas-improvisadas", title: "Armas improvisadas", category: "armas", icon: "swords",
    summary: "Un objeto usado como arma (pata de mesa, sartén, botella) hace 1d4 del tipo que decida el DM y no sumas tu competencia, salvo que se parezca a un arma con la que eres competente (entonces se usa como ella). Lanzado, tiene distancia 20/60. Atacar cuerpo a cuerpo con un arma a distancia, o lanzar una que no es arrojadiza, también es improvisar." },
  { id: "maestria", title: "Maestría con armas", category: "armas", icon: "bolt",
    summary: "Cada arma tiene una propiedad de maestría, pero solo la usas si un rasgo te la desbloquea para ese tipo de arma (Maestría con armas del bárbaro, guerrero, paladín, explorador y pícaro, o la dote Maestro de armas). Las maestrías son: Hender, Rozar, Mellar, Empujar, Socavar, Lentificar, Derribar y Vejar." },
  { id: "maestria-hender", title: "Hender (maestría)", category: "armas", icon: "bolt",
    summary: "Al impactar cuerpo a cuerpo, haces otro ataque cuerpo a cuerpo con esa arma contra una segunda criatura a 5 ft de la primera y a tu alcance. Si impacta, recibe el daño del arma sin tu modificador (salvo que sea negativo). Una vez por turno." },
  { id: "maestria-rozar", title: "Rozar (maestría)", category: "armas", icon: "bolt",
    summary: "Si fallas el ataque, la criatura recibe igualmente daño igual al modificador de característica que usaste, del tipo del arma. Solo aumenta si aumenta ese modificador." },
  { id: "maestria-mellar", title: "Mellar (maestría)", category: "armas", icon: "bolt",
    summary: "El ataque extra de la propiedad Ligera lo haces como parte de la acción de Atacar en vez de con acción adicional (que te queda libre). Una vez por turno." },
  { id: "maestria-empujar", title: "Empujar (maestría)", category: "armas", icon: "bolt",
    summary: "Al impactar, puedes empujar a la criatura hasta 10 ft en línea recta alejándola de ti, si es Grande o menor." },
  { id: "maestria-socavar", title: "Socavar (maestría)", category: "armas", icon: "bolt",
    summary: "Al impactar, la criatura tiene desventaja en su siguiente tirada de ataque antes del inicio de tu siguiente turno." },
  { id: "maestria-lentificar", title: "Lentificar (maestría)", category: "armas", icon: "bolt",
    summary: "Al impactar y hacer daño, reduces su velocidad en 10 ft hasta el inicio de tu siguiente turno. Varios impactos con esta maestría no suman más de 10 ft." },
  { id: "maestria-derribar", title: "Derribar (maestría)", category: "armas", icon: "bolt",
    stats: (c) => [{ label: "DC", value: `${8 + proficiencyBonus(c.level) + Math.max(mod(c, "STR"), mod(c, "DEX"))}`, detail: "8 + STR o DEX + comp." }],
    summary: "Al impactar, la criatura hace una salvación de CON (DC 8 + el modificador con que atacaste + tu competencia) o queda derribada." },
  { id: "maestria-vejar", title: "Vejar (maestría)", category: "armas", icon: "bolt",
    summary: "Al impactar y hacer daño, tienes ventaja en tu siguiente tirada de ataque contra esa criatura antes del final de tu siguiente turno." },

  // — Condiciones (2024) —
  { id: "agarrado", title: "Agarrado", category: "condiciones", icon: "hand",
    summary: "Tu velocidad es 0. Tienes desventaja en los ataques contra cualquiera que no sea quien te agarra. Quien te agarra puede moverte (cuesta movimiento extra). Termina si te alejan de su alcance o queda incapacitado." },
  { id: "apresado", title: "Apresado", category: "condiciones", icon: "chain",
    summary: "Velocidad 0. Desventaja en tus ataques y en salvaciones de DEX. Los ataques contra ti tienen ventaja." },
  { id: "asustado", title: "Asustado", category: "condiciones", icon: "fear",
    summary: "Desventaja en pruebas y ataques mientras veas la fuente de tu miedo. No puedes acercarte voluntariamente a ella." },
  { id: "aturdido", title: "Aturdido", category: "condiciones", icon: "stun",
    summary: "Estás incapacitado. Fallas automáticamente las salvaciones de STR y DEX. Los ataques contra ti tienen ventaja." },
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
    summary: "Estás incapacitado y derribado, sueltas lo que llevas y no percibes nada. Velocidad 0. Fallas las salvaciones de STR y DEX. Los ataques contra ti tienen ventaja y, si el atacante está a 5 ft, cualquier impacto es crítico." },
  { id: "invisible", title: "Invisible", category: "condiciones", icon: "ghost",
    summary: "Tienes ventaja en la iniciativa. Los efectos que requieren verte no te afectan salvo que el lanzador te vea. Tus ataques tienen ventaja y los ataques contra ti, desventaja." },
  { id: "paralizado", title: "Paralizado", category: "condiciones", icon: "stun",
    summary: "Estás incapacitado y tu velocidad es 0. Fallas las salvaciones de STR y DEX. Los ataques contra ti tienen ventaja y, desde 5 ft, cualquier impacto es crítico." },
  { id: "petrificado", title: "Petrificado", category: "condiciones", icon: "stone",
    summary: "Te conviertes en sustancia inanimada: incapacitado, velocidad 0, resistencia a todo el daño e inmune al veneno. Fallas salvaciones de STR y DEX; los ataques contra ti tienen ventaja." },
  {
    id: "agotamiento", title: "Agotamiento", category: "condiciones", icon: "tired",
    summary: "Es acumulativo (niveles 1 a 6). Cada nivel resta 2 a tus pruebas con d20 y 5 ft a tu velocidad. Con 6 niveles mueres. Un descanso largo quita un nivel.",
  },

  // — Combate: daño, muerte y situaciones especiales —
  { id: "resistencia", title: "Resistencia, vulnerabilidad e inmunidad", category: "combate", icon: "shield",
    summary: "Con resistencia a un tipo de daño, recibes la mitad (redondeando hacia abajo); con vulnerabilidad, el doble; con inmunidad, nada. Varias resistencias o vulnerabilidades al mismo daño cuentan como una. Orden: primero los modificadores (+, −, ×), luego la resistencia y al final la vulnerabilidad." },
  { id: "hp-temporales", title: "Puntos de golpe temporales", category: "combate", icon: "heart",
    summary: "Un colchón que pierdes antes que tus HP. No son curación: no te suben de 0 HP ni se suman a tus HP. No se acumulan: si recibes más, eliges si te quedas con los que tenías o con los nuevos. Duran hasta que se gastan o terminas un descanso largo.",
    stats: (c) => [{ label: "Ahora", value: String(c.hp.temp), detail: "HP temporales" }] },
  { id: "dano-masivo", title: "Daño masivo", category: "combate", icon: "bolt",
    summary: "Si un daño te deja a 0 HP y lo que sobra es igual o mayor que tus HP máximos, mueres al instante. Ej.: con 12 máximos y 6 actuales, recibes 18: quedas a 0 y sobran 12, así que mueres.",
    badge: (c) => `${c.hp.max} HP`, stats: (c) => [{ label: "Umbral", value: String(c.hp.max), detail: "daño sobrante que te mata" }] },
  { id: "dejar-inconsciente", title: "Dejar inconsciente", category: "combate", icon: "sleep",
    summary: "Cuando ibas a dejar a una criatura a 0 HP con un ataque cuerpo a cuerpo, puedes dejarla a 1 HP e inconsciente. Empieza un descanso corto y, al terminarlo, despierta. Despierta antes si recupera HP o si alguien le da primeros auxilios con una acción y una prueba de WIS (Medicina) DC 10." },
  { id: "sorpresa", title: "Sorpresa", category: "combate", icon: "eye",
    summary: "Si te sorprende el inicio del combate (por ejemplo, un enemigo escondido ataca sin que lo esperes), tiras la iniciativa con desventaja. Si eres invisible al tirarla, tienes ventaja." },
  { id: "inspiracion-heroica", title: "Inspiración heroica", category: "combate", icon: "flag",
    summary: "Si la tienes, puedes gastarla para repetir cualquier dado justo después de tirarlo, y te quedas con el nuevo resultado. Solo puedes tener una; si ya la tienes y te dan otra, puedes dársela a otro jugador sin ella. El humano la gana al terminar cada descanso largo.",
    badge: (c) => (c.heroicInspiration ? "Tienes" : "No") },
  { id: "ataque-sin-armas", title: "Ataque sin armas", category: "combate", icon: "hand", turn: "action",
    summary: "Un puñetazo, patada o cabezazo, como parte de la acción de Atacar. Eliges el efecto: daño (ataque con STR + comp., 1 + STR de daño contundente), agarrar o empujar (el objetivo salva STR o DEX contra 8 + STR + comp.).",
    badge: (c) => fmt(weaponAttack(c, "STR")),
    stats: (c) => [
      { label: "Ataque", value: fmt(weaponAttack(c, "STR")), detail: "STR + comp." },
      { label: "Daño", value: String(Math.max(0, 1 + mod(c, "STR"))), detail: "1 + STR, contundente" },
      dcStat(c),
    ] },
  { id: "combate-montado", title: "Combate montado", category: "combate", icon: "run",
    summary: "Montar o desmontar cuesta la mitad de tu velocidad; la montura debe ser al menos una talla mayor y estar a 5 ft. Una montura entrenada que controlas actúa en tu iniciativa y solo puede Correr, Destrabarse o Esquivar; una independiente actúa a su aire. Si algo mueve a tu montura contra su voluntad, o tú o ella quedáis derribados, salvas DEX DC 10 o caes derribado a 5 ft." },
  { id: "combate-bajo-el-agua", title: "Combate bajo el agua", category: "combate", icon: "breath",
    summary: "Sin velocidad de nado, los ataques cuerpo a cuerpo con armas tienen desventaja salvo con daño perforante. Los ataques a distancia con armas fallan más allá del alcance normal y tienen desventaja dentro de él. Todo lo que está bajo el agua tiene resistencia al fuego." },

  // — Entorno —
  { id: "luz", title: "Luz", category: "entorno", icon: "sun",
    summary: "Luz brillante: se ve con normalidad (el día, antorchas, fuegos). Luz tenue (sombras, crepúsculo, luna llena): zona poco oscurecida. Oscuridad (noche, mazmorra sin luz, oscuridad mágica): zona muy oscurecida." },
  { id: "oscurecido", title: "Zonas oscurecidas", category: "entorno", icon: "eye",
    summary: "Poco oscurecida (luz tenue, niebla ligera, follaje moderado): desventaja en las pruebas de WIS (Percepción) que dependen de la vista. Muy oscurecida (oscuridad, niebla densa, follaje denso): estás cegado al intentar ver algo ahí." },
  { id: "sentidos", title: "Sentidos especiales", category: "entorno", icon: "eye",
    summary: "Visión en la oscuridad: en su alcance ves la luz tenue como brillante y la oscuridad como tenue, sin colores. Vista ciega: percibes lo que te rodea sin la vista. Sentido de temblores: notas lo que toca el mismo suelo que tú. Visión verdadera: ves en la oscuridad normal y mágica, lo invisible, a través de ilusiones y la forma real de los cambiaformas." },
  { id: "terreno-dificil", title: "Terreno difícil", category: "entorno", icon: "run",
    summary: "Cada pie de movimiento cuesta 1 pie extra (una casilla cuenta como dos). Lo es el suelo con escombros, maleza, nieve, hielo, escaleras empinadas, o el espacio de otra criatura, sea aliada o no." },
  { id: "trepar-nadar", title: "Trepar, nadar y arrastrarse", category: "entorno", icon: "jump",
    summary: "Sin velocidad de trepar o nadar, cada pie trepando o nadando cuesta 1 pie extra (2 en terreno difícil). Arrastrarte (por ejemplo, derribado) también cuesta 1 pie extra. Una superficie resbaladiza o con pocos asideros puede pedir una prueba de STR (Atletismo).",
    stats: (c) => [{ label: "Trepar o nadar", value: `${Math.floor(c.speed / 2)} ft`, detail: `con tu velocidad de ${c.speed} ft` }] },
  { id: "tamano", title: "Tamaño y espacio", category: "entorno", icon: "dice",
    summary: "Espacio que controla cada tamaño: Diminuto 2,5 × 2,5 ft; Pequeño y Mediano 5 × 5 ft (una casilla); Grande 10 × 10 ft; Enorme 15 × 15 ft; Gargantuesco 20 × 20 ft. Puedes atravesar el espacio de un aliado, de una criatura incapacitada, o de una dos tallas más grande o más pequeña, pero cuenta como terreno difícil y no puedes acabar ahí." },

  // — Magia —
  { id: "un-conjuro-por-turno", title: "Un conjuro con espacio por turno", category: "magia", icon: "magic",
    summary: "En un turno solo puedes gastar un espacio de conjuro. No puedes, por ejemplo, lanzar uno con espacio con la acción mágica y otro con espacio con una acción adicional en el mismo turno. Los trucos y los usos sin espacio no cuentan." },
  { id: "rituales", title: "Rituales", category: "magia", icon: "book",
    summary: "Un conjuro con la etiqueta Ritual se puede lanzar como ritual: tarda 10 minutos más y no gasta espacio (lanzado así no puede subir de nivel). Necesitas tenerlo preparado, salvo que un rasgo diga otra cosa (el mago lo lanza desde su libro)." },
  { id: "componentes", title: "Componentes", category: "magia", icon: "speech",
    summary: "V (verbal): hablar en voz alta; no se puede amordazado ni en un silencio mágico. S (somático): una mano libre para los gestos. M (material): el objeto indicado, que puede sustituir un canalizador mágico o una bolsa de componentes, salvo si tiene coste o el conjuro lo consume. La mano que sostiene el material o el canalizador sirve para los gestos." },
  { id: "areas", title: "Áreas de efecto", category: "magia", icon: "bolt",
    summary: "El efecto parte de un punto de origen y alcanza lo que haya en línea recta desde él (la cobertura total lo bloquea). Cono: desde ti, con el ancho igual a la distancia. Cubo y línea: desde un punto, en la dirección elegida. Cilindro, esfera y emanación: alrededor de un punto o de ti. La emanación se mueve contigo y no te afecta salvo que el conjuro lo diga." },
  { id: "objetivos", title: "Objetivos y salvaciones de conjuros", category: "magia", icon: "eye",
    summary: "Necesitas un camino despejado hasta el objetivo (sin cobertura total). Si eliges a una criatura que no está donde crees, el conjuro se pierde. Te puedes elegir a ti salvo que diga «una criatura que no seas tú». La DC de salvación y el bono de ataque salen de tu característica de lanzamiento." },

  // — Descanso —
  { id: "descanso-corto", title: "Descanso corto", category: "descanso", icon: "moon",
    summary: "1 hora de descanso. Puedes gastar dados de golpe: por cada uno, tíralo y suma tu mod. de CON a los HP. Algunos rasgos se recuperan. Desde la hoja: botón «Descanso corto»." },
  { id: "descanso-largo", title: "Descanso largo", category: "descanso", icon: "sun",
    summary: "8 horas (al menos 6 de sueño). Recuperas todos los HP, todos los dados de golpe y los recursos, y reduces el agotamiento en 1. Solo uno cada 24 horas. Desde la hoja: botón «Descanso largo»." },
];
