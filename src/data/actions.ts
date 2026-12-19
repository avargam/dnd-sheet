import { abilityMod, fmt, proficiencyBonus, spellSaveDC } from "../lib/calc";
import { attacks, unarmedStrike } from "../lib/attacks";
import { HIT_DIE, bardicDie, martialArtsDie, rageDamage, sneakAttackDice } from "../lib/resources";
import type { ActionUse, TurnPart } from "../types/actions";
import { costsOf } from "../lib/actions";
import type { AbilityKey, Character, ClassId } from "../types/character";
import type { Item } from "../types/items";
import { CLASSES } from "./classes";
import { allFeats } from "./feats";
import { focusDC, techniquesFor } from "./focus";
import { psiDie, superiorityDie } from "./featureUses";
import { RULES, attacksPerAction } from "./rules";

/**
 * Acciones de combate del personaje para la pestaña Acciones (D&D 2024, resúmenes propios): las de cualquiera
 * (Atacar, Correr, Esquivar…), las de su clase y subclase, su especie, sus dotes, sus armas y sus objetos.
 *
 * Cada una dice qué parte del turno consume: acción, acción adicional, reacción u «otra» (sin acción: al impactar, al
 * fallar una salvación, al caer a 0 HP…). Usarla solo marca la parte del turno y gasta su recurso: la app no tira
 * dados ni resuelve el efecto.
 */
export type ActionKind = TurnPart | "other";
export type ActionStat = [label: string, value: string, accent?: boolean];

export interface CombatAction {
  id: string;
  name: string;
  kind: ActionKind;
  /** De dónde sale: «Pícaro 2», «Orco», «Dote», «Arma», «Regla básica»… */
  source: string;
  /** Disparador o condición («Al recibir daño», «En furia»…). */
  tags: string[];
  stats: ActionStat[];
  text: string;
  /** Botones: cada uno marca su parte del turno y gasta lo suyo. Vacío: solo es un recordatorio. */
  uses: ActionUse[];
}

export const KIND_LABEL: Record<ActionKind, string> = { action: "Acción", bonus: "Acción adicional", reaction: "Reacción", other: "Sin acción" };
export const TURN_NAME: Record<TurnPart, string> = { action: "acción", bonus: "acción adicional", reaction: "reacción" };

// ——— Utilidades ———

type Txt = string | ((c: Character) => string);
const txt = (t: Txt, c: Character) => (typeof t === "function" ? t(c) : t);
const mod = (c: Character, a: AbilityKey) => abilityMod(c.abilities[a]);
const min1 = (c: Character, a: AbilityKey) => Math.max(1, mod(c, a));
const pb = (c: Character) => proficiencyBonus(c.level);
const dc = (c: Character, a: AbilityKey) => 8 + mod(c, a) + pb(c);
/** DC de los conjuros (y de los rasgos que la usan) con la característica de lanzamiento de la clase. */
const classDC = (c: Character, a: AbilityKey) => spellSaveDC(c, a);

/** Cómo se nombra lo que gasta un botón: «un uso de furia», «2 puntos de hechicería». */
const COST: Record<string, (n: number) => string> = {
  furia: () => "un uso de furia",
  inspiracion: () => "una inspiración bárdica",
  canalizar: () => "un uso de Canalizar divinidad",
  formaSalvaje: () => "un uso de Forma salvaje",
  enfoque: (n) => (n === 1 ? "1 punto de enfoque" : `${n} puntos de enfoque`),
  hechiceria: (n) => (n === 1 ? "1 punto de hechicería" : `${n} puntos de hechicería`),
  imposicion: (n) => `${n} HP de la reserva`,
  dadosGolpe: () => "un dado de golpe",
  "uso:superioridad": () => "un dado de superioridad",
  "uso:psionica": (n) => (n === 1 ? "un dado psiónico" : `${n} dados psiónicos`),
  "uso:guerreroDioses": (n) => (n === 1 ? "un dado" : `${n} dados`),
  "uso:luzSanadora": (n) => (n === 1 ? "un dado" : `${n} dados`),
  "uso:vitalidad": (n) => (n === 1 ? "un dado" : `${n} dados`),
  "uso:suerte": () => "un punto de suerte",
};
const costText = (key: string, n: number) => COST[key]?.(n) ?? "un uso";

/** Botón que marca la parte del turno («Usar · marca acción adicional»). */
const mark = (turn: TurnPart, label = "Usar"): ActionUse => ({ label: `${label} · marca ${TURN_NAME[turn]}`, turn });
/** Botón que gasta un recurso (y marca la parte del turno, si se indica). */
const pay = (key: string, n: number, turn?: TurnPart, label = "Usar"): ActionUse => ({ label: `${label} · gasta ${costText(key, n)}`, ...(turn ? { turn } : {}), spend: { key, n } });

interface Def {
  id: string;
  name: string;
  kind: ActionKind;
  source: Txt;
  has: (c: Character) => boolean;
  tags?: string[];
  stats?: (c: Character) => ActionStat[];
  text: Txt;
  /** Sin indicar: un botón que marca la parte del turno (ninguno si es «otra»). */
  uses?: ActionUse[] | ((c: Character) => ActionUse[]);
}

const cls = (classId: ClassId, level: number) => (c: Character) => c.classId === classId && c.level >= level;
const sub = (classId: ClassId, subclass: string, level: number) => (c: Character) =>
  c.classId === classId && c.subclass === subclass && c.level >= level;
const species = (name: string, level = 1, option?: string) => (c: Character) =>
  c.species === name && c.level >= level && (!option || c.speciesOption === option);
const feat = (name: string) => (c: Character) => allFeats(c).includes(name);
const clsSrc = (classId: ClassId, level: number) => `${CLASSES[classId].name} ${level}`;

/** Armas equipadas (o que no se equipan) y el escudo puesto. */
const weapons = (c: Character) => c.inventory.items.filter((it) => it.weapon && (it.control !== "toggle" || it.equipped));
const hasProp = (it: Item, p: string) => it.weapon!.properties.some((x) => x.startsWith(p));
const units = (it: Item) => Math.max(1, it.quantity ?? 1);
const shield = (c: Character) => c.inventory.items.some((it) => it.armor?.kind === "shield" && it.equipped);
const lightWeapons = (c: Character) => weapons(c).filter((it) => it.weapon!.light);
/** Clases con Maestría con armas (2024). */
const WEAPON_MASTERY: ClassId[] = ["barbaro", "guerrero", "paladin", "explorador", "picaro"];
/** Bastón, lanza o arma pesada con alcance (Maestro de armas de asta). */
const polearm = (it: Item) => /^(bastón|lanza)/i.test(it.name) || (hasProp(it, "Pesada") && hasProp(it, "Alcance"));

// ——— Acciones de cualquiera ———

/** Atacar: una sola opción con todas las armas (sus daños se ven en la hoja), golpe sin armas, Agarrar y Empujar. */
const attackDef: Def = {
  id: "atacar", name: "Atacar", kind: "action", source: "Regla básica", has: () => true,
  stats: (c) => {
    const n = attacksPerAction(c);
    const u = unarmedStrike(c);
    return [
      ["Ataques", String(n), true],
      ...attacks(c).map((a): ActionStat => [a.name, fmt(a.toHit)]),
      ["Sin armas", fmt(u.toHit)],
      ["Agarrar / Empujar", `DC ${u.dc}`],
    ];
  },
  text: (c) => {
    const n = attacksPerAction(c);
    const extra: string[] = [];
    if (sub("bardo", "Colegio del Valor", 6)(c)) extra.push("Puedes sustituir uno de los ataques por un truco de una acción (Ataque adicional del Colegio del Valor).");
    if (sub("guerrero", "Caballero Arcano", 7)(c)) extra.push(c.level >= 18
      ? "Puedes sustituir un ataque por un truco de mago, o dos por un conjuro de mago de nivel 1 o 2 de una acción (Magia de guerra)."
      : "Puedes sustituir uno de los ataques por un truco de mago de una acción (Magia de guerra).");
    if (species("Dracónido")(c)) extra.push("Puedes sustituir un ataque por tu Arma de aliento.");
    if (sub("picaro", "Alma Afilada", 3)(c)) extra.push("Puedes atacar con una hoja psíquica en la mano libre (1d6 psíquico, sutil, arrojadiza).");
    return `${n > 1 ? `Haces ${n} ataques` : "Haces un ataque"} con un arma o sin armas; los daños de tus armas están en la hoja. ` +
      `${n > 1 ? "Puedes moverte entre ellos. " : ""}Agarrar y Empujar sustituyen a un ataque: el objetivo hace una salvación de STR o DEX contra tu DC.` +
      (extra.length ? `\n\n${extra.join(" ")}` : "");
  },
  uses: [mark("action", "Atacar")],
};

/** Las acciones del capítulo de reglas que no son Atacar (que va aparte) ni sus opciones (Agarrar y Empujar). */
const RULE_IDS = ["magia", "correr", "esquivar", "destrabarse", "ayudar", "esconderse", "buscar", "estudiar", "influir", "preparar", "usar-objeto", "oportunidad"];
const ruleDefs: Def[] = RULE_IDS.flatMap((id): Def[] => {
  if (id === "magia") return [{
    id: "regla:magia", name: "Magia", kind: "action", source: "Regla básica", has: () => true,
    text: "Lanzas un conjuro de una acción o usas un objeto mágico o un rasgo que lo pida. Tus conjuros están debajo, en su propia baraja: lanzarlos ya marca la parte del turno.",
    uses: [],
  }];
  const r = RULES.find((x) => x.id === id);
  if (!r) return [];
  return [{
    id: `regla:${id}`, name: r.title, kind: r.turn ?? "action", source: "Regla básica", has: () => true,
    tags: id === "oportunidad" ? ["Sale de tu alcance"] : [],
    stats: (c) => (r.stats?.(c) ?? []).map((s): ActionStat => [s.label, s.value]),
    text: r.summary,
  }];
});

const otherBasics: Def[] = [
  { id: "interactuar", name: "Interactuar con un objeto", kind: "other", source: "Regla básica", has: () => true, tags: ["Una vez por turno"],
    text: "Gratis, una vez en tu turno, durante tu movimiento o tu acción: desenvainar o envainar un arma, abrir una puerta, recoger algo. Un segundo objeto necesita la acción de Usar un objeto." },
];

// ——— Armas y dotes de combate ———

const weaponDefs: Def[] = [
  {
    id: "arma-ligera", name: "Ataque con la otra arma", kind: "bonus", source: "Arma ligera",
    has: (c) => {
      const count = (list: Item[]) => list.reduce((n, it) => n + units(it), 0);
      const light = count(lightWeapons(c));
      // Combatiente con dos armas: la otra puede ser cualquiera cuerpo a cuerpo que no sea a dos manos.
      const oneHanded = count(weapons(c).filter((it) => !it.weapon!.ranged && !hasProp(it, "A dos manos")));
      return light >= 2 || (feat("Combatiente con dos armas")(c) && light >= 1 && oneHanded >= 2);
    },
    tags: ["Tras atacar con un arma ligera"],
    text: (c) => {
      const nick = WEAPON_MASTERY.includes(c.classId) && weapons(c).some((it) => it.weapon!.light && it.weapon!.mastery === "Mellar");
      return "Si en la acción de Atacar atacas con un arma ligera, puedes hacer un ataque más con otra arma ligera distinta. " +
        (allFeats(c).includes("Combate con dos armas") ? "Sumas tu modificador al daño (Combate con dos armas)." : "No sumas tu modificador al daño, salvo que sea negativo.") +
        (feat("Combatiente con dos armas")(c) ? " Con Combatiente con dos armas, la otra arma puede ser cualquiera cuerpo a cuerpo que no sea a dos manos." : "") +
        (nick ? "\n\n**Mellar:** con la maestría de un arma ligera que la tenga, este ataque forma parte de la acción de Atacar y no gasta tu acción adicional (una vez por turno)." : "");
    },
  },
  { id: "tajo", name: "Tajo", kind: "bonus", source: "Maestro de armas pesadas",
    has: (c) => feat("Maestro de armas pesadas")(c) && weapons(c).some((it) => hasProp(it, "Pesada") && !it.weapon!.ranged),
    tags: ["Tras un crítico o dejar a 0 HP"],
    text: (c) => `Justo después de un crítico con un arma cuerpo a cuerpo, o de dejar a una criatura a 0 HP con ella, atacas con esa arma. Además, al impactar con un arma pesada en la acción de Atacar sumas ${fmt(pb(c))} al daño.` },
  { id: "asta-golpe", name: "Golpe con el asta", kind: "bonus", source: "Maestro de armas de asta",
    has: (c) => feat("Maestro de armas de asta")(c) && weapons(c).some(polearm), tags: ["Tras Atacar"],
    stats: (c) => [["Daño", `1d4${fmt(Math.max(mod(c, "STR"), 0)).replace("+0", "")} contundente`]],
    text: "Justo después de la acción de Atacar con un bastón, una lanza o un arma pesada con alcance, atacas con el otro extremo." },
  { id: "asta-reactivo", name: "Golpe reactivo", kind: "reaction", source: "Maestro de armas de asta",
    has: (c) => feat("Maestro de armas de asta")(c) && weapons(c).some(polearm), tags: ["Entra en tu alcance"],
    text: "Con esas armas, atacas a una criatura que entra en tu alcance." },
  { id: "escudo-golpe", name: "Golpe de escudo", kind: "other", source: "Maestro de escudos",
    has: (c) => feat("Maestro de escudos")(c) && shield(c), tags: ["Al impactar", "Una vez por turno"],
    stats: (c) => [["Salvación", `STR DC ${dc(c, "STR")}`, true]],
    text: "Si impactas cuerpo a cuerpo a una criatura a 5 ft en la acción de Atacar, la golpeas con el escudo: si falla la salvación, la empujas 5 ft o la derribas." },
  { id: "escudo-interponer", name: "Interponer el escudo", kind: "reaction", source: "Maestro de escudos",
    has: (c) => feat("Maestro de escudos")(c) && shield(c), tags: ["Salvación de DEX por medio daño"],
    text: "Si superas una salvación de DEX contra un efecto que hace medio daño al superarla, no recibes daño." },
  { id: "parada", name: "Parada", kind: "reaction", source: "Duelista defensivo",
    has: (c) => feat("Duelista defensivo")(c) && weapons(c).some((it) => it.weapon!.finesse), tags: ["Te impactan cuerpo a cuerpo"],
    stats: (c) => [["AC", fmt(pb(c)), true]],
    text: "Con un arma sutil en la mano, sumas tu PB a la AC contra ataques cuerpo a cuerpo hasta el inicio de tu siguiente turno, también contra el que te impactó." },
];

const featDefs: Def[] = [
  { id: "alerta", name: "Intercambiar iniciativa", kind: "other", source: "Alerta", has: feat("Alerta"), tags: ["Al tirar iniciativa"],
    text: "Justo después de tirar iniciativa, puedes intercambiarla con un aliado voluntario (ninguno de los dos incapacitado)." },
  { id: "afortunado", name: "Suerte", kind: "other", source: "Afortunado", has: feat("Afortunado"), tags: ["Prueba d20"],
    text: "Gastas un punto para tener ventaja en una prueba d20 tuya, o para imponer desventaja a un ataque contra ti.",
    uses: [pay("uso:suerte", 1)] },
  { id: "curandero", name: "Médico de batalla", kind: "action", source: "Curandero", has: feat("Curandero"),
    stats: (c) => [["Cura", `dado de golpe + ${pb(c)}`]],
    text: "Con un uso del equipo de curandero y la acción de Usar un objeto, una criatura a 5 ft gasta un dado de golpe y recupera lo que saque más tu PB. Repites los 1 de los dados de curación." },
  { id: "atacante-salvaje", name: "Atacante salvaje", kind: "other", source: "Atacante salvaje", has: feat("Atacante salvaje"), tags: ["Al impactar", "Una vez por turno"],
    text: "Al impactar con un arma, tiras dos veces sus dados de daño y usas el resultado que prefieras." },
  { id: "duradero", name: "Recuperación rápida", kind: "bonus", source: "Duradero", has: feat("Duradero"),
    stats: (c) => [["Cura", `1d${HIT_DIE[c.classId]}${fmt(mod(c, "CON"))}`]],
    text: "Gastas un dado de golpe, lo tiras y recuperas lo que saques más tu CON.",
    uses: [pay("dadosGolpe", 1, "bonus")] },
  { id: "mente-aguda", name: "Estudio rápido", kind: "bonus", source: "Mente aguda", has: feat("Mente aguda"),
    text: "Haces la acción de Estudiar como acción adicional." },
  { id: "observador", name: "Búsqueda rápida", kind: "bonus", source: "Observador", has: feat("Observador"),
    text: "Haces la acción de Buscar como acción adicional." },
  { id: "envenenador", name: "Aplicar veneno", kind: "bonus", source: "Envenenador", has: feat("Envenenador"),
    stats: (c) => [["Salvación", "CON, DC 8 + mod. + PB", true], ["Daño", "2d8 veneno"]],
    text: "Aplicas una dosis de veneno a un arma o munición; dura 1 minuto o hasta impactar. Quien reciba daño hace una salvación de CON o recibe 2d8 de veneno y queda envenenado hasta el final de tu siguiente turno." },
  { id: "chef", name: "Comer un tentempié", kind: "bonus", source: "Chef", has: feat("Chef"),
    text: (c) => `Comes uno de tus tentempiés y ganas ${pb(c)} HP temporales.` },
  { id: "telequinetico", name: "Empujón telequinético", kind: "bonus", source: "Telequinético", has: feat("Telequinético"),
    stats: () => [["Salvación", "STR, DC 8 + mod. + PB", true]],
    text: "Una criatura que ves a 30 ft hace una salvación de STR o la mueves 5 ft hacia ti o lejos de ti." },
  { id: "lanzador-guerra", name: "Conjuro reactivo", kind: "reaction", source: "Lanzador de guerra", has: feat("Lanzador de guerra"), tags: ["Ataque de oportunidad"],
    text: "Cuando una criatura provoca tu ataque de oportunidad, en lugar del ataque le lanzas un conjuro de una acción que solo la tenga a ella de objetivo." },
  { id: "centinela", name: "Guardián", kind: "reaction", source: "Centinela", has: feat("Centinela"), tags: ["Se destraba o ataca a otro"],
    text: "Justo después de que una criatura a 5 ft se Destrabe o impacte a otro que no seas tú, le haces un ataque de oportunidad. Si lo impactas, su velocidad pasa a 0 el resto del turno." },
  { id: "intercepcion", name: "Intercepción", kind: "reaction", source: "Estilo de combate", has: feat("Intercepción"), tags: ["Impactan a otro a 5 ft"],
    stats: (c) => [["Reduce", `1d10${fmt(pb(c))}`]],
    text: "Con un escudo o un arma sencilla o marcial en la mano, reduces el daño que recibe otra criatura a 5 ft de ti." },
  { id: "proteccion", name: "Protección", kind: "reaction", source: "Estilo de combate", has: (c) => feat("Protección")(c) && shield(c), tags: ["Atacan a otro a 5 ft"],
    text: "Con un escudo, impones desventaja a ese ataque y a los demás contra el objetivo hasta el inicio de tu siguiente turno, mientras sigas a 5 ft." },
  { id: "asesino-magos", name: "Mente protegida", kind: "other", source: "Asesino de magos", has: feat("Asesino de magos"), tags: ["Fallas una salvación de INT, WIS o CHA"],
    text: "Superas la salvación en su lugar. Además, quien se concentra y recibe daño tuyo tiene desventaja en la salvación para mantenerla.",
    uses: [pay("uso:menteProtegida", 1)] },
  { id: "don-resistencia", name: "Redirigir energía", kind: "reaction", source: "Don de resistencia a la energía", has: feat("Don de resistencia a la energía"), tags: ["Recibes daño de un tipo que resistes"],
    stats: (c) => [["Salvación", `DEX DC ${dc(c, "CON")}`, true], ["Daño", `2d12${fmt(mod(c, "CON"))}`]],
    text: "Una criatura que ves a 60 ft sin cobertura total hace una salvación de DEX o recibe ese daño del mismo tipo." },
  { id: "don-recuperacion-vitalidad", name: "Recuperar vitalidad", kind: "bonus", source: "Don de recuperación", has: feat("Don de recuperación"),
    text: "Gastas dados de tu reserva de 10d10, los tiras y recuperas el total.",
    uses: [pay("uso:vitalidad", 1, "bonus", "Gastar 1"), pay("uso:vitalidad", 2, "bonus", "Gastar 2"), pay("uso:vitalidad", 3, "bonus", "Gastar 3")] },
  { id: "don-recuperacion-ultima", name: "Última resistencia", kind: "other", source: "Don de recuperación", has: feat("Don de recuperación"), tags: ["Al caer a 0 HP"],
    text: (c) => `Quedas en 1 HP y recuperas la mitad de tus HP máximos (${Math.floor(c.hp.max / 2)}).`, uses: [pay("uso:ultimaResistencia", 1)] },
  { id: "don-velocidad", name: "Escapista", kind: "bonus", source: "Don de velocidad", has: feat("Don de velocidad"),
    text: "Haces la acción de Destrabarse, que además termina un agarre sobre ti." },
  { id: "don-noche", name: "Fundirse con las sombras", kind: "bonus", source: "Don del espíritu nocturno", has: feat("Don del espíritu nocturno"), tags: ["En luz tenue u oscuridad"],
    text: "Quedas invisible hasta que hagas una acción, una acción adicional o una reacción." },
];

// ——— Especies ———

const giant = (option: string) => species("Goliat", 1, option);
const speciesDefs: Def[] = [
  { id: "aasimar-manos", name: "Manos curativas", kind: "action", source: "Aasimar", has: species("Aasimar"),
    stats: (c) => [["Cura", `${pb(c)}d4`]], text: "Acción de Magia: tocas a una criatura y recupera tantos d4 como tu PB.", uses: [pay("uso:manosCurativas", 1, "action")] },
  { id: "aasimar-revelacion", name: "Revelación celestial", kind: "bonus", source: "Aasimar 3", has: species("Aasimar", 3),
    stats: (c) => [["Daño extra", `+${pb(c)} radiante o necrótico`]],
    text: "Te transformas 1 minuto en una de tus formas celestiales (alas, alma radiante o manto necrótico). Una vez por turno, al dañar con un ataque o un conjuro, sumas tu PB al daño.",
    uses: [pay("uso:revelacion", 1, "bonus")] },
  { id: "draconido-aliento", name: "Arma de aliento", kind: "action", source: "Dracónido", has: species("Dracónido"), tags: ["Sustituye un ataque"],
    stats: (c) => [["Salvación", `DEX DC ${dc(c, "CON")}`, true], ["Daño", `${c.level >= 17 ? 4 : c.level >= 11 ? 3 : c.level >= 5 ? 2 : 1}d10`], ["Área", "Cono 15 ft o línea 30 ft"]],
    text: "En lugar de uno de los ataques de la acción de Atacar, exhalas en un cono de 15 ft o una línea de 30 × 5 ft. Mitad de daño si superan la salvación.",
    uses: [pay("uso:aliento", 1)] },
  { id: "draconido-vuelo", name: "Vuelo dracónico", kind: "bonus", source: "Dracónido 5", has: species("Dracónido", 5),
    text: (c) => `Alas espectrales durante 10 minutos: velocidad de vuelo ${c.speed} ft.`, uses: [pay("uso:vueloDraconico", 1, "bonus")] },
  { id: "enano-piedra", name: "Conocimiento de la piedra", kind: "bonus", source: "Enano", has: species("Enano"),
    text: "Sentido de temblores de 60 ft durante 10 minutos, mientras estés sobre piedra o la toques.", uses: [pay("uso:piedra", 1, "bonus")] },
  { id: "goliat-nubes", name: "Salto de las nubes", kind: "bonus", source: "Goliat", has: giant("Gigante de las nubes"),
    text: "Te teletransportas hasta 30 ft a un espacio libre que veas.", uses: [pay("uso:donGigante", 1, "bonus")] },
  { id: "goliat-fuego", name: "Quemadura de fuego", kind: "other", source: "Goliat", has: giant("Gigante de fuego"), tags: ["Al impactar"],
    stats: () => [["Daño extra", "1d10 fuego"]], text: "Al impactar con una tirada de ataque y hacer daño, sumas 1d10 de daño de fuego.", uses: [pay("uso:donGigante", 1)] },
  { id: "goliat-escarcha", name: "Escalofrío de escarcha", kind: "other", source: "Goliat", has: giant("Gigante de escarcha"), tags: ["Al impactar"],
    stats: () => [["Daño extra", "1d6 frío"], ["Velocidad", "−10 ft"]], text: "Al impactar y hacer daño, sumas 1d6 de frío y su velocidad baja 10 ft hasta el inicio de tu siguiente turno.", uses: [pay("uso:donGigante", 1)] },
  { id: "goliat-colinas", name: "Caída de las colinas", kind: "other", source: "Goliat", has: giant("Gigante de las colinas"), tags: ["Al impactar"],
    text: "Al impactar y dañar a una criatura Grande o menor, la derribas.", uses: [pay("uso:donGigante", 1)] },
  { id: "goliat-piedra", name: "Aguante de piedra", kind: "reaction", source: "Goliat", has: giant("Gigante de piedra"), tags: ["Al recibir daño"],
    stats: (c) => [["Reduce", `1d12${fmt(mod(c, "CON"))}`]], text: "Reduces el daño que recibes.", uses: [pay("uso:donGigante", 1, "reaction")] },
  { id: "goliat-tormentas", name: "Trueno de tormenta", kind: "reaction", source: "Goliat", has: giant("Gigante de las tormentas"), tags: ["Te daña una criatura a 60 ft"],
    stats: () => [["Daño", "1d8 trueno"]], text: "Le haces daño de trueno a la criatura que te dañó.", uses: [pay("uso:donGigante", 1, "reaction")] },
  { id: "goliat-grande", name: "Forma grande", kind: "bonus", source: "Goliat 5", has: species("Goliat", 5),
    text: "Pasas a Grande durante 10 minutos: ventaja en pruebas de STR y +10 ft de velocidad.", uses: [pay("uso:formaGrande", 1, "bonus")] },
  { id: "orco-adrenalina", name: "Impulso de adrenalina", kind: "bonus", source: "Orco", has: species("Orco"),
    stats: (c) => [["HP temporales", String(pb(c))], ["Movimiento", `+${c.speed} ft`]], text: "Haces la acción de Correr y ganas HP temporales iguales a tu PB.",
    uses: [pay("uso:adrenalina", 1, "bonus")] },
  { id: "orco-aguante", name: "Aguante incansable", kind: "other", source: "Orco", has: species("Orco"), tags: ["Al caer a 0 HP"],
    text: "Si caes a 0 HP sin morir en el acto, quedas a 1 HP.", uses: [pay("uso:aguante", 1)] },
  { id: "mediano-suerte", name: "Suerte", kind: "other", source: "Mediano", has: species("Mediano"), tags: ["Sacas un 1 en un d20"],
    text: "Si sacas un 1 en una prueba d20, repites la tirada y usas el nuevo resultado." },
];

// ——— Clases y subclases ———

const classDefs: Def[] = [
  // Bárbaro
  { id: "furia", name: "Furia", kind: "bonus", source: clsSrc("barbaro", 1), has: cls("barbaro", 1), tags: ["Sin armadura pesada"],
    stats: (c) => [["Daño", `+${rageDamage(c)}`, true], ["Resistencia", "Cont., perf. y cort."], ["Dura", c.level >= 15 ? "10 min" : "1 turno, se alarga"]],
    text: (c) => "Ventaja en pruebas y salvaciones de STR y el bonificador al daño de tus ataques con STR. No puedes concentrarte ni lanzar conjuros." +
      (c.level >= 15 ? " Dura 10 minutos." : " Dura hasta el final de tu siguiente turno y se alarga si atacas a un enemigo, le obligas a una salvación o usas una acción adicional para alargarla.") +
      (c.level >= 7 ? " Con Salto instintivo, al entrar te mueves hasta la mitad de tu velocidad." : ""),
    uses: [pay("furia", 1, "bonus", "Entrar en furia")] },
  { id: "temerario", name: "Ataque temerario", kind: "other", source: clsSrc("barbaro", 2), has: cls("barbaro", 2), tags: ["Primer ataque del turno"],
    text: (c) => "Ventaja en tus ataques con STR hasta el inicio de tu siguiente turno; los ataques contra ti también tienen ventaja." +
      (c.level >= 9 ? " Golpe brutal: renuncias a la ventaja en un ataque y, si impacta, +1d10 de daño y un efecto (empujar 15 ft o −15 ft de velocidad)." : "") +
      (sub("barbaro", "Senda del Berserker", 3)(c) ? ` Frenesí: en furia, el primer objetivo al que impactes recibe ${rageDamage(c)}d6 extra.` : "") },
  { id: "furia-implacable", name: "Furia implacable", kind: "other", source: clsSrc("barbaro", 11), has: cls("barbaro", 11), tags: ["Al caer a 0 HP en furia"],
    stats: (c) => [["Salvación", "CON DC 10 (+5 por uso)"], ["HP", String(2 * c.level)]],
    text: "Salvación de CON: si la superas, tus HP pasan a ser el doble de tu nivel de bárbaro. La DC sube 5 cada vez y vuelve a 10 al descansar." },
  { id: "represalia", name: "Represalia", kind: "reaction", source: "Berserker 10", has: sub("barbaro", "Senda del Berserker", 10), tags: ["Te daña una criatura a 5 ft"],
    text: "Le haces un ataque cuerpo a cuerpo." },
  { id: "presencia-intimidante", name: "Presencia intimidante", kind: "bonus", source: "Berserker 14", has: sub("barbaro", "Senda del Berserker", 14),
    stats: (c) => [["Salvación", `WIS DC ${dc(c, "STR")}`, true]], text: "Cada criatura que elijas a 30 ft hace una salvación de WIS o queda asustada 1 minuto.",
    uses: [pay("uso:presenciaIntimidante", 1, "bonus"), pay("furia", 1, "bonus")] },
  { id: "aguila", name: "Águila", kind: "bonus", source: "Corazón Salvaje 3", has: sub("barbaro", "Senda del Corazón Salvaje", 3), tags: ["En furia"],
    text: "Si elegiste el Águila al entrar en furia, te Destrabas y Corres con la misma acción adicional." },
  { id: "ramas-arbol", name: "Ramas del árbol", kind: "reaction", source: "Árbol del Mundo 6", has: sub("barbaro", "Senda del Árbol del Mundo", 6), tags: ["En furia", "Empieza su turno a 30 ft"],
    stats: (c) => [["Salvación", `STR DC ${dc(c, "STR")}`, true]], text: "Si falla, la teletransportas a 5 ft de ti y puedes dejar su velocidad en 0 hasta el final del turno." },
  { id: "viaje-arbol", name: "Viaje por el árbol", kind: "bonus", source: "Árbol del Mundo 14", has: sub("barbaro", "Senda del Árbol del Mundo", 14), tags: ["En furia"],
    text: "Te teletransportas hasta 60 ft a un espacio que veas. Una vez por furia, 150 ft llevando hasta seis criaturas voluntarias a 10 ft." },
  { id: "guerrero-dioses", name: "Guerrero de los dioses", kind: "bonus", source: "Fanático 3", has: sub("barbaro", "Senda del Fanático", 3),
    text: "Gastas dados d12 de tu reserva, los tiras y recuperas esos HP.",
    uses: [pay("uso:guerreroDioses", 1, "bonus", "Gastar 1"), pay("uso:guerreroDioses", 2, "bonus", "Gastar 2")] },
  { id: "presencia-fanatica", name: "Presencia fanática", kind: "bonus", source: "Fanático 10", has: sub("barbaro", "Senda del Fanático", 10),
    text: "Hasta diez criaturas a 60 ft tienen ventaja en ataques y salvaciones hasta el inicio de tu siguiente turno.",
    uses: [pay("uso:presenciaFanatica", 1, "bonus"), pay("furia", 1, "bonus")] },
  { id: "furia-dioses", name: "Furia de los dioses", kind: "other", source: "Fanático 14", has: sub("barbaro", "Senda del Fanático", 14), tags: ["Al entrar en furia"],
    text: "Tomas forma de guerrero divino 1 minuto: vuelo, resistencia a necrótico, psíquico y radiante, y Revivir (reacción, gastando furia: una criatura que cae a 0 HP a 30 ft queda con HP iguales a tu nivel).",
    uses: [pay("uso:furiaDioses", 1)] },
  { id: "revivir", name: "Revivir", kind: "reaction", source: "Fanático 14", has: sub("barbaro", "Senda del Fanático", 14), tags: ["En forma divina", "Cae a 0 HP a 30 ft"],
    text: (c) => `En su lugar queda con ${c.level} HP.`, uses: [pay("furia", 1, "reaction")] },

  // Bardo
  { id: "inspiracion", name: "Inspiración bárdica", kind: "bonus", source: clsSrc("bardo", 1), has: cls("bardo", 1),
    stats: (c) => [["Dado", bardicDie(c), true], ["Alcance", "60 ft"]],
    text: "Una criatura que te vea u oiga gana un dado de inspiración durante 1 hora: cuando falle una prueba d20, puede tirarlo y sumarlo.",
    uses: [pay("inspiracion", 1, "bonus", "Inspirar")] },
  { id: "contraencantamiento", name: "Contraencantamiento", kind: "reaction", source: clsSrc("bardo", 7), has: cls("bardo", 7), tags: ["Falla una salvación contra hechizado o asustado"],
    text: "Tú o una criatura a 30 ft repite la salvación con ventaja." },
  { id: "palabras-cortantes", name: "Palabras cortantes", kind: "reaction", source: "Conocimiento 3", has: sub("bardo", "Colegio del Conocimiento", 3), tags: ["Tira daño o supera una prueba"],
    stats: (c) => [["Resta", bardicDie(c)]], text: "Una criatura a 60 ft que ves resta tu dado de inspiración a su tirada de daño, prueba o ataque.",
    uses: [pay("inspiracion", 1, "reaction")] },
  { id: "movimiento-inspirador", name: "Movimiento inspirador", kind: "reaction", source: "Danza 6", has: sub("bardo", "Colegio de la Danza", 6), tags: ["Un enemigo acaba su turno a 5 ft"],
    text: "Te mueves hasta la mitad de tu velocidad sin provocar ataques de oportunidad; un aliado a 30 ft puede usar su reacción para hacer lo mismo.",
    uses: [pay("inspiracion", 1, "reaction")] },
  { id: "pasos-tandem", name: "Pasos en tándem", kind: "other", source: "Danza 6", has: sub("bardo", "Colegio de la Danza", 6), tags: ["Al tirar iniciativa"],
    text: "Tiras tu dado de inspiración: tú y cada aliado a 30 ft que te vea u oiga lo sumáis a la iniciativa.", uses: [pay("inspiracion", 1)] },
  { id: "manto-inspiracion", name: "Manto de inspiración", kind: "bonus", source: "Glamour 3", has: sub("bardo", "Colegio del Glamour", 3),
    stats: (c) => [["Criaturas", String(min1(c, "CHA"))], ["HP temporales", `2 × ${bardicDie(c)}`]],
    text: "Criaturas a 60 ft ganan el doble del dado en HP temporales y pueden usar su reacción para moverse su velocidad sin provocar ataques de oportunidad.",
    uses: [pay("inspiracion", 1, "bonus")] },
  { id: "manto-majestad", name: "Manto de majestad", kind: "bonus", source: "Glamour 6", has: sub("bardo", "Colegio del Glamour", 6), tags: ["Concentración"],
    text: "Lanzas *Orden imperiosa* sin espacio y durante 1 minuto puedes volver a lanzarla como acción adicional cada turno. Quien esté hechizado por ti falla la salvación.",
    uses: [pay("uso:mantoMajestad", 1, "bonus")] },
  { id: "majestad-inquebrantable", name: "Majestad inquebrantable", kind: "bonus", source: "Glamour 14", has: sub("bardo", "Colegio del Glamour", 14),
    stats: (c) => [["Salvación", `CHA DC ${classDC(c, "CHA")}`, true]],
    text: "1 minuto: la primera vez en cada turno que una criatura te impacte, falla el ataque si no supera una salvación de CHA.",
    uses: [pay("uso:majestadInquebrantable", 1, "bonus")] },
  { id: "magia-batalla", name: "Magia de batalla", kind: "bonus", source: "Valor 14", has: sub("bardo", "Colegio del Valor", 14), tags: ["Tras un conjuro de una acción"],
    text: "Haces un ataque con arma." },

  // Clérigo
  { id: "chispa-divina", name: "Chispa divina", kind: "action", source: clsSrc("clerigo", 2), has: cls("clerigo", 2),
    stats: (c) => [["Dados", `${c.level >= 18 ? 4 : c.level >= 13 ? 3 : c.level >= 7 ? 2 : 1}d8${fmt(mod(c, "WIS"))}`], ["Salvación", `CON DC ${classDC(c, "WIS")}`, true]],
    text: "Acción de Magia: una criatura a 30 ft recupera esos HP, o hace una salvación de CON y recibe ese daño necrótico o radiante (mitad si la supera).",
    uses: [pay("canalizar", 1, "action")] },
  { id: "expulsar", name: "Expulsar muertos vivientes", kind: "action", source: clsSrc("clerigo", 2), has: cls("clerigo", 2),
    stats: (c) => [["Salvación", `WIS DC ${classDC(c, "WIS")}`, true], ...(c.level >= 5 ? [["Daño", `${min1(c, "WIS")}d8 radiante`] as ActionStat] : [])],
    text: "Cada muerto viviente que elijas a 30 ft hace una salvación de WIS o queda asustado e incapacitado 1 minuto, alejándose de ti; termina si recibe daño.",
    uses: [pay("canalizar", 1, "action")] },
  { id: "intervencion", name: "Intervención divina", kind: "action", source: clsSrc("clerigo", 10), has: cls("clerigo", 10),
    text: "Lanzas cualquier conjuro de clérigo de nivel 5 o menos que no sea de reacción, sin espacio ni componentes materiales.",
    uses: [pay("uso:intervencion", 1, "action")] },
  { id: "preservar-vida", name: "Preservar la vida", kind: "action", source: "Vida 3", has: sub("clerigo", "Dominio de la Vida", 3),
    stats: (c) => [["Reparte", `${5 * c.level} HP`, true]], text: "Repartes HP entre criaturas maltrechas a 30 ft; ninguna pasa de la mitad de sus HP máximos.",
    uses: [pay("canalizar", 1, "action")] },
  { id: "resplandor-alba", name: "Resplandor del alba", kind: "action", source: "Luz 3", has: sub("clerigo", "Dominio de la Luz", 3),
    stats: (c) => [["Daño", `2d10+${c.level} radiante`], ["Salvación", `CON DC ${classDC(c, "WIS")}`, true]],
    text: "Disipas la oscuridad mágica a 30 ft; cada criatura que elijas hace una salvación de CON (mitad si la supera).", uses: [pay("canalizar", 1, "action")] },
  { id: "destello", name: "Destello protector", kind: "reaction", source: "Luz 3", has: sub("clerigo", "Dominio de la Luz", 3), tags: ["Una criatura a 30 ft ataca"],
    text: "Le impones desventaja en la tirada de ataque.", uses: [pay("uso:destello", 1, "reaction")] },
  { id: "corona-luz", name: "Corona de luz", kind: "action", source: "Luz 17", has: sub("clerigo", "Dominio de la Luz", 17),
    text: "Emites luz solar 1 minuto: los enemigos en la luz brillante tienen desventaja en las salvaciones contra tu Resplandor del alba y tus conjuros de fuego o radiante.",
    uses: [pay("uso:corona", 1, "action")] },
  { id: "bendicion-embaucador", name: "Bendición del embaucador", kind: "action", source: "Engaño 3", has: sub("clerigo", "Dominio del Engaño", 3),
    text: "Tú o una criatura voluntaria a 30 ft tiene ventaja en DEX (Sigilo) hasta tu siguiente descanso largo." },
  { id: "duplicidad", name: "Invocar duplicidad", kind: "bonus", source: "Engaño 3", has: sub("clerigo", "Dominio del Engaño", 3),
    text: (c) => "Creas una ilusión de ti a 30 ft durante 1 minuto: lanzas conjuros desde su espacio y tienes ventaja al atacar a quien esté a 5 ft de ambos." + (c.level >= 6 ? " Puedes intercambiar tu posición con ella." : ""),
    uses: [pay("canalizar", 1, "bonus", "Crear")] },
  { id: "duplicidad-mover", name: "Mover la ilusión", kind: "bonus", source: "Engaño 3", has: sub("clerigo", "Dominio del Engaño", 3), tags: ["Con Invocar duplicidad activa"],
    text: (c) => "La mueves hasta 30 ft (a un máximo de 120 ft de ti)." + (c.level >= 6 ? " Puedes intercambiar tu posición con ella." : "") },
  { id: "golpe-guiado", name: "Golpe guiado", kind: "other", source: "Guerra 3", has: sub("clerigo", "Dominio de la Guerra", 3), tags: ["Falla un ataque"],
    text: "Tú o una criatura a 30 ft que falla un ataque suma +10. Para el ataque de otro gastas tu reacción.",
    uses: [pay("canalizar", 1, undefined, "Propio"), pay("canalizar", 1, "reaction", "Ajeno")] },
  { id: "sacerdote-guerra", name: "Sacerdote de guerra", kind: "bonus", source: "Guerra 3", has: sub("clerigo", "Dominio de la Guerra", 3),
    text: "Haces un ataque con arma o un golpe sin armas.", uses: [pay("uso:sacerdoteGuerra", 1, "bonus")] },

  // Druida
  { id: "forma-salvaje", name: "Forma salvaje", kind: "bonus", source: clsSrc("druida", 2), has: cls("druida", 2),
    stats: (c) => [["Dura", `${Math.floor(c.level / 2)} h`], ["HP temporales", String(sub("druida", "Círculo de la Luna", 3)(c) ? 3 * c.level : c.level)]],
    text: "Te transformas en una bestia que conozcas. Conservas tus HP, INT, WIS, CHA, rasgos y competencias; no lanzas conjuros pero mantienes la concentración. Sales con otra acción adicional.",
    uses: [pay("formaSalvaje", 1, "bonus", "Transformarte")] },
  { id: "companero-salvaje", name: "Compañero salvaje", kind: "action", source: clsSrc("druida", 2), has: cls("druida", 2),
    text: "Lanzas *Encontrar familiar* sin componentes materiales gastando un uso de Forma salvaje (o un espacio de conjuro).", uses: [pay("formaSalvaje", 1, "action")] },
  { id: "ayuda-tierra", name: "Ayuda de la tierra", kind: "action", source: "Tierra 3", has: sub("druida", "Círculo de la Tierra", 3),
    stats: (c) => { const d = `${c.level >= 14 ? 4 : c.level >= 10 ? 3 : 2}d6`; return [["Daño", `${d} necrótico`], ["Cura", d], ["Salvación", `CON DC ${classDC(c, "WIS")}`, true]]; },
    text: "Esfera de 10 ft a 60 ft: cada criatura que elijas hace una salvación de CON (mitad si la supera) y una criatura que elijas en el área recupera HP.",
    uses: [pay("formaSalvaje", 1, "action")] },
  { id: "santuario", name: "Santuario de la naturaleza", kind: "action", source: "Tierra 14", has: sub("druida", "Círculo de la Tierra", 14),
    text: "Cubo de 15 ft a 120 ft durante 1 minuto: media cobertura para ti y tus aliados, que ganan tu resistencia. Con una acción adicional lo mueves 60 ft.",
    uses: [pay("formaSalvaje", 1, "action")] },
  { id: "paso-luna", name: "Paso de luz de luna", kind: "bonus", source: "Luna 10", has: sub("druida", "Círculo de la Luna", 10),
    text: (c) => "Te teletransportas hasta 30 ft y tienes ventaja en el siguiente ataque del turno." + (c.level >= 14 ? " Puedes llevar a una criatura voluntaria a 10 ft." : ""),
    uses: [pay("uso:pasoLuna", 1, "bonus")] },
  { id: "ira-mar", name: "Ira del mar", kind: "bonus", source: "Mar 3", has: sub("druida", "Círculo del Mar", 3),
    stats: (c) => [["Daño", `${min1(c, "WIS")}d6 frío`], ["Salvación", `CON DC ${classDC(c, "WIS")}`, true]],
    text: (c) => `Emanación de ${c.level >= 6 ? 10 : 5} ft durante 10 minutos. Al crearla y con una acción adicional en turnos siguientes, una criatura en ella hace una salvación de CON o recibe el daño y sale empujada 15 ft.`,
    uses: [pay("formaSalvaje", 1, "bonus", "Crear"), mark("bonus", "Golpear")] },
  { id: "forma-estelar", name: "Forma estelar", kind: "bonus", source: "Estrellas 3", has: sub("druida", "Círculo de las Estrellas", 3),
    stats: (c) => [["Arquero", `${c.level >= 10 ? "2d8" : "1d8"}${fmt(mod(c, "WIS"))} radiante`]],
    text: "10 minutos en forma estelar con una constelación: Arquero (ataque de conjuro a 60 ft al activarla y como acción adicional), Cáliz (cura extra al curar con un espacio) o Dragón (9 o menos cuenta como 10 en INT, WIS y concentración).",
    uses: [pay("formaSalvaje", 1, "bonus", "Activar"), mark("bonus", "Arquero")] },
  { id: "presagio-cosmico", name: "Presagio cósmico", kind: "reaction", source: "Estrellas 6", has: sub("druida", "Círculo de las Estrellas", 6), tags: ["Prueba d20 a 30 ft"],
    text: "Según tu tirada tras el descanso: suma (par) o resta (impar) 1d6 a la tirada.", uses: [pay("uso:presagioCosmico", 1, "reaction")] },

  // Guerrero
  { id: "tomar-aliento", name: "Tomar aliento", kind: "bonus", source: clsSrc("guerrero", 1), has: cls("guerrero", 1),
    stats: (c) => [["Cura", `1d10+${c.level}`, true]],
    text: (c) => "Recuperas HP." + (c.level >= 5 ? " Desplazamiento táctico: te mueves hasta la mitad de tu velocidad sin provocar ataques de oportunidad." : ""),
    uses: [pay("tomarAliento", 1, "bonus")] },
  { id: "oleada", name: "Oleada de acción", kind: "other", source: clsSrc("guerrero", 2), has: cls("guerrero", 2),
    text: (c) => "En tu turno haces una acción más (no la de Magia)." + (sub("guerrero", "Caballero Arcano", 15)(c) ? " Carga arcana: te teletransportas hasta 30 ft antes o después." : ""),
    uses: [{ ...pay("oleada", 1, undefined, "Usar"), label: "Usar · gasta el uso y libera la acción" }] },
  { id: "indomable", name: "Indomable", kind: "other", source: clsSrc("guerrero", 9), has: cls("guerrero", 9), tags: ["Fallas una salvación"],
    stats: (c) => [["Bonificador", `+${c.level}`]], text: "Repites la salvación sumando tu nivel de guerrero y usas la nueva tirada.", uses: [pay("uso:indomable", 1)] },
  { id: "maniobra", name: "Maniobra", kind: "other", source: "Maestro de Batalla 3", has: sub("guerrero", "Maestro de Batalla", 3), tags: ["Al impactar o en tu turno"],
    stats: (c) => [["Dado", superiorityDie(c), true], ["Salvación", `DC ${Math.max(dc(c, "STR"), dc(c, "DEX"))}`]],
    text: (c) => "Gastas un dado de superioridad en una de tus maniobras (Ataque desarmante, Golpe distractor, Ataque provocador, Golpe del comandante…). Las de acción adicional y reacción están en sus filtros." +
      (c.level >= 15 ? " Implacable: una vez por turno puedes tirar 1d8 en lugar de gastar el dado." : ""),
    uses: [pay("uso:superioridad", 1)] },
  { id: "maniobra-adicional", name: "Maniobra de acción adicional", kind: "bonus", source: "Maestro de Batalla 3", has: sub("guerrero", "Maestro de Batalla", 3),
    text: (c) => `Si la conoces: Juego de pies evasivo (Destrabarse y +${superiorityDie(c)} a la AC), Ataque fintado (ventaja en el siguiente ataque, +dado al daño) o Ataque con embestida (Correr y +dado al daño).`,
    uses: [pay("uso:superioridad", 1, "bonus")] },
  { id: "maniobra-reaccion", name: "Maniobra de reacción", kind: "reaction", source: "Maestro de Batalla 3", has: sub("guerrero", "Maestro de Batalla", 3),
    text: "Si la conoces: Parada (reduces el daño de un impacto cuerpo a cuerpo en el dado + STR o DEX) o Contraataque (si fallan contra ti, atacas y sumas el dado al daño).",
    uses: [pay("uso:superioridad", 1, "reaction")] },
  { id: "conoce-enemigo", name: "Conoce a tu enemigo", kind: "bonus", source: "Maestro de Batalla 7", has: sub("guerrero", "Maestro de Batalla", 7),
    text: "Sabes si una criatura que ves a 30 ft tiene inmunidades, resistencias o vulnerabilidades, y cuáles.",
    uses: [pay("uso:conoceEnemigo", 1, "bonus"), pay("uso:superioridad", 1, "bonus")] },
  { id: "vinculo-belico", name: "Invocar arma vinculada", kind: "bonus", source: "Caballero Arcano 3", has: sub("guerrero", "Caballero Arcano", 3),
    text: "Si tu arma vinculada está en tu mismo plano, aparece en tu mano." },
  { id: "campo-protector", name: "Campo protector", kind: "reaction", source: "Guerrero Psiónico 3", has: sub("guerrero", "Guerrero Psiónico", 3), tags: ["Tú u otro a 30 ft recibe daño"],
    stats: (c) => [["Reduce", `${psiDie(c)}${fmt(min1(c, "INT"))}`]], text: "Reduces el daño en el resultado del dado + INT.", uses: [pay("uso:psionica", 1, "reaction")] },
  { id: "golpe-psionico", name: "Golpe psiónico", kind: "other", source: "Guerrero Psiónico 3", has: sub("guerrero", "Guerrero Psiónico", 3), tags: ["Al impactar", "Una vez por turno"],
    stats: (c) => [["Daño", `${psiDie(c)}${fmt(mod(c, "INT"))} fuerza`, true], ...(c.level >= 7 ? [["Salvación", `STR DC ${dc(c, "INT")}`] as ActionStat] : [])],
    text: (c) => "Tras impactar con un arma a un objetivo a 30 ft, le haces daño de fuerza." + (c.level >= 7 ? " Empuje telequinético: si falla la salvación, lo derribas o lo mueves 10 ft." : ""),
    uses: [pay("uso:psionica", 1)] },
  { id: "movimiento-tk", name: "Movimiento telequinético", kind: "action", source: "Guerrero Psiónico 3", has: sub("guerrero", "Guerrero Psiónico", 3),
    text: "Acción de Magia: mueves hasta 30 ft un objeto suelto Grande o menor o a una criatura voluntaria (no tú), o traes a tu mano un objeto diminuto.",
    uses: [pay("uso:movimientoTk", 1, "action"), pay("uso:psionica", 1, "action")] },
  { id: "salto-psiquico", name: "Salto psíquico", kind: "bonus", source: "Guerrero Psiónico 7", has: sub("guerrero", "Guerrero Psiónico", 7),
    text: (c) => `Velocidad de vuelo ${2 * c.speed} ft hasta el final del turno.`, uses: [pay("uso:saltoPsiquico", 1, "bonus"), pay("uso:psionica", 1, "bonus")] },
  { id: "baluarte", name: "Baluarte de fuerza", kind: "bonus", source: "Guerrero Psiónico 15", has: sub("guerrero", "Guerrero Psiónico", 15),
    text: (c) => `Hasta ${min1(c, "INT")} criaturas a 30 ft, tú incluido, tienen media cobertura durante 1 minuto.`,
    uses: [pay("uso:baluarte", 1, "bonus"), pay("uso:psionica", 1, "bonus")] },
  { id: "maestro-tk", name: "Maestro telequinético", kind: "bonus", source: "Guerrero Psiónico 18", has: sub("guerrero", "Guerrero Psiónico", 18), tags: ["Concentrado en Telequinesis"],
    text: "Lanzas *Telequinesis* sin espacio (una vez por descanso largo o gastando un dado) y, mientras te concentras en ella, haces un ataque con arma como acción adicional cada turno." },

  // Monje (las técnicas de enfoque se añaden aparte)
  { id: "artes-marciales", name: "Golpe sin armas adicional", kind: "bonus", source: clsSrc("monje", 1), has: cls("monje", 1), tags: ["Sin armadura ni escudo"],
    stats: (c) => [["Ataque", fmt(unarmedStrike(c).toHit), true], ["Daño", unarmedStrike(c).damage]],
    text: "Artes marciales: haces un golpe sin armas." },
  { id: "metabolismo", name: "Metabolismo asombroso", kind: "other", source: clsSrc("monje", 2), has: cls("monje", 2), tags: ["Al tirar iniciativa"],
    stats: (c) => [["Cura", `1${martialArtsDie(c)}+${c.level}`]], text: "Recuperas todos tus puntos de enfoque y te curas.",
    uses: [pay("uso:metabolismo", 1, undefined, "Usar")] },
  { id: "superviviente", name: "Superviviente disciplinado", kind: "other", source: clsSrc("monje", 14), has: cls("monje", 14), tags: ["Fallas una salvación"],
    text: "Repites la salvación y usas la nueva tirada.", uses: [pay("enfoque", 1)] },
  { id: "defensa-superior", name: "Defensa superior", kind: "other", source: clsSrc("monje", 18), has: cls("monje", 18), tags: ["Al inicio de tu turno"],
    text: "Durante 1 minuto tienes resistencia a todo el daño salvo el de fuerza.", uses: [pay("enfoque", 3)] },
  { id: "plenitud", name: "Plenitud corporal", kind: "bonus", source: "Mano Abierta 6", has: sub("monje", "Mano Abierta", 6),
    stats: (c) => [["Cura", `1${martialArtsDie(c)}${fmt(min1(c, "WIS"))}`]], text: "Recuperas HP.", uses: [pay("uso:plenitud", 1, "bonus")] },
  { id: "palma", name: "Palma temblorosa", kind: "other", source: "Mano Abierta 17", has: sub("monje", "Mano Abierta", 17), tags: ["Al impactar sin armas"],
    stats: (c) => [["Daño", "10d12 fuerza"], ["Salvación", `CON DC ${focusDC(c)}`, true]],
    text: "Creas vibraciones que duran tantos días como tu nivel. Las activas con una acción (o renunciando a un ataque de la acción de Atacar): salvación de CON o recibe el daño (mitad si la supera).",
    uses: [pay("enfoque", 4, undefined, "Crear"), mark("action", "Activar")] },
  { id: "mano-sanadora", name: "Mano sanadora", kind: "action", source: "Misericordia 3", has: sub("monje", "Guerrero de la Misericordia", 3),
    stats: (c) => [["Cura", `1${martialArtsDie(c)}${fmt(mod(c, "WIS"))}`]],
    text: "Acción de Magia: tocas a una criatura y recupera HP. En una Ráfaga de golpes puedes sustituir un golpe por esta curación sin gastar el punto.",
    uses: [pay("enfoque", 1, "action")] },
  { id: "mano-danina", name: "Mano dañina", kind: "other", source: "Misericordia 3", has: sub("monje", "Guerrero de la Misericordia", 3), tags: ["Al dañar sin armas", "Una vez por turno"],
    stats: (c) => [["Daño", `1${martialArtsDie(c)}${fmt(mod(c, "WIS"))} necrótico`, true]], text: "Sumas daño necrótico al golpe.", uses: [pay("enfoque", 1)] },
  { id: "misericordia-definitiva", name: "Mano de la misericordia definitiva", kind: "action", source: "Misericordia 17", has: sub("monje", "Guerrero de la Misericordia", 17),
    text: "Devuelves la vida a una criatura muerta hace menos de 24 horas, con 4d10 + WIS HP y sin varios estados.",
    uses: [{ label: "Usar · gasta 5 puntos de enfoque y el uso del día", turn: "action", spend: [{ key: "enfoque", n: 5 }, { key: "uso:misericordia", n: 1 }] }] },
  { id: "paso-sombra", name: "Paso de sombra", kind: "bonus", source: "Sombra 6", has: sub("monje", "Guerrero de la Sombra", 6), tags: ["En luz tenue u oscuridad"],
    text: "Te teletransportas hasta 60 ft a otro espacio en penumbra u oscuridad y tienes ventaja en tu siguiente ataque cuerpo a cuerpo del turno." },
  { id: "manto-sombras", name: "Manto de sombras", kind: "action", source: "Sombra 17", has: sub("monje", "Guerrero de la Sombra", 17), tags: ["En luz tenue u oscuridad"],
    text: "Acción de Magia: 1 minuto invisible, atravesando espacios ocupados, y Ráfaga de golpes sin gastar puntos.", uses: [pay("enfoque", 3, "action")] },
  { id: "sintonia", name: "Sintonía elemental", kind: "other", source: "Elementos 3", has: sub("monje", "Guerrero de los Elementos", 3), tags: ["Al inicio de tu turno"],
    stats: (c) => [["Salvación", `STR DC ${focusDC(c)}`, true]],
    text: "10 minutos: +10 ft de alcance sin armas y tus golpes pueden hacer daño elemental y mover 10 ft al objetivo si falla una salvación de STR.",
    uses: [pay("enfoque", 1)] },
  { id: "estallido", name: "Estallido elemental", kind: "action", source: "Elementos 6", has: sub("monje", "Guerrero de los Elementos", 6),
    stats: (c) => [["Daño", `3${martialArtsDie(c)}`], ["Salvación", `DEX DC ${focusDC(c)}`, true], ["Área", "Esfera de 20 ft a 120 ft"]],
    text: "Acción de Magia: eliges ácido, frío, fuego, relámpago o trueno; mitad si superan la salvación.", uses: [pay("enfoque", 2, "action")] },

  // Paladín
  { id: "imposicion", name: "Imposición de manos", kind: "bonus", source: clsSrc("paladin", 1), has: cls("paladin", 1),
    text: "Tocas a una criatura (o a ti) y la curas con lo que quieras de la reserva. Con 5 puntos le quitas el estado envenenado.",
    uses: (c) => [1, 5, 10].filter((n) => n <= (c.resources.imposicion?.max ?? 0)).map((n) => pay("imposicion", n, "bonus", `Curar ${n}`)) },
  { id: "sentido-divino", name: "Sentido divino", kind: "bonus", source: clsSrc("paladin", 3), has: cls("paladin", 3),
    text: "Durante 10 minutos sabes dónde hay celestiales, infernales y muertos vivientes a 60 ft, y lugares consagrados o profanados.", uses: [pay("canalizar", 1, "bonus")] },
  { id: "abjurar", name: "Abjurar enemigos", kind: "action", source: clsSrc("paladin", 9), has: cls("paladin", 9),
    stats: (c) => [["Criaturas", String(min1(c, "CHA"))], ["Salvación", `WIS DC ${classDC(c, "CHA")}`, true]],
    text: "Acción de Magia: criaturas a 60 ft quedan asustadas 1 minuto o hasta recibir daño; en su turno solo pueden moverse, hacer una acción o una acción adicional.",
    uses: [pay("canalizar", 1, "action")] },
  { id: "golpes-radiantes", name: "Golpes radiantes", kind: "other", source: clsSrc("paladin", 11), has: cls("paladin", 11), tags: ["Al impactar cuerpo a cuerpo"],
    stats: () => [["Daño extra", "1d8 radiante"]], text: "Cada impacto con un arma cuerpo a cuerpo o un golpe sin armas hace daño radiante extra." },
  { id: "arma-sagrada", name: "Arma sagrada", kind: "other", source: "Devoción 3", has: sub("paladin", "Juramento de Devoción", 3), tags: ["Al usar la acción de Atacar"],
    stats: (c) => [["Ataque", `+${min1(c, "CHA")}`, true]], text: "10 minutos: un arma cuerpo a cuerpo suma tu CHA al ataque, puede hacer daño radiante y da luz.",
    uses: [pay("canalizar", 1)] },
  { id: "nimbo", name: "Nimbo sagrado", kind: "bonus", source: "Devoción 20", has: sub("paladin", "Juramento de Devoción", 20),
    stats: (c) => [["Daño", `${mod(c, "CHA") + pb(c)} radiante`]], text: "10 minutos: aura de luz solar que daña a los enemigos que empiezan su turno en ella; ventaja en salvaciones contra infernales y muertos vivientes.",
    uses: [pay("uso:nimbo", 1, "bonus")] },
  { id: "atleta-sin-par", name: "Atleta sin par", kind: "bonus", source: "Gloria 3", has: sub("paladin", "Juramento de la Gloria", 3),
    text: "1 hora: ventaja en STR (Atletismo) y DEX (Acrobacias), y saltas 10 ft más.", uses: [pay("canalizar", 1, "bonus")] },
  { id: "castigo-inspirador", name: "Castigo inspirador", kind: "other", source: "Gloria 3", has: sub("paladin", "Juramento de la Gloria", 3), tags: ["Tras lanzar Castigo divino"],
    stats: (c) => [["HP temporales", `2d8+${c.level}`]], text: "Repartes HP temporales entre las criaturas que elijas a 30 ft (tú incluido).", uses: [pay("canalizar", 1)] },
  { id: "defensa-gloriosa", name: "Defensa gloriosa", kind: "reaction", source: "Gloria 15", has: sub("paladin", "Juramento de la Gloria", 15), tags: ["Impactan a alguien a 10 ft"],
    stats: (c) => [["AC", `+${min1(c, "CHA")}`, true]], text: "Sumas tu CHA a su AC contra ese ataque; si falla, puedes atacar al atacante si está a tu alcance.",
    uses: [pay("uso:defensaGloriosa", 1, "reaction")] },
  { id: "leyenda", name: "Leyenda viviente", kind: "bonus", source: "Gloria 20", has: sub("paladin", "Juramento de la Gloria", 20),
    text: "10 minutos: ventaja en pruebas de CHA, repites salvaciones falladas con tu reacción y, una vez por turno, un ataque fallado impacta.", uses: [pay("uso:leyenda", 1, "bonus")] },
  { id: "ira-naturaleza", name: "Ira de la naturaleza", kind: "action", source: "Antiguos 3", has: sub("paladin", "Juramento de los Antiguos", 3),
    stats: (c) => [["Salvación", `STR DC ${classDC(c, "CHA")}`, true]], text: "Acción de Magia: cada criatura que elijas a 15 ft queda apresada por enredaderas 1 minuto si falla.",
    uses: [pay("canalizar", 1, "action")] },
  { id: "campeon-ancestral", name: "Campeón ancestral", kind: "bonus", source: "Antiguos 20", has: sub("paladin", "Juramento de los Antiguos", 20),
    text: "1 minuto: los enemigos en tu aura tienen desventaja contra tus conjuros, recuperas 10 HP por turno y lanzas conjuros de una acción como acción adicional.",
    uses: [pay("uso:campeonAncestral", 1, "bonus")] },
  { id: "voto-enemistad", name: "Voto de enemistad", kind: "other", source: "Venganza 3", has: sub("paladin", "Juramento de Venganza", 3), tags: ["Al usar la acción de Atacar"],
    text: "Ventaja en los ataques contra una criatura que ves a 30 ft durante 1 minuto.", uses: [pay("canalizar", 1)] },
  { id: "vengador-implacable", name: "Vengador implacable", kind: "reaction", source: "Venganza 7", has: sub("paladin", "Juramento de Venganza", 7), tags: ["Impactas un ataque de oportunidad"],
    text: "Con esa misma reacción, su velocidad pasa a 0 y te mueves hasta media velocidad sin provocar ataques de oportunidad.", uses: [] },
  { id: "alma-venganza", name: "Alma de venganza", kind: "reaction", source: "Venganza 15", has: sub("paladin", "Juramento de Venganza", 15), tags: ["Tu enemigo jurado ataca"],
    text: "La atacas cuerpo a cuerpo si está a tu alcance." },
  { id: "angel-vengador", name: "Ángel vengador", kind: "bonus", source: "Venganza 20", has: sub("paladin", "Juramento de Venganza", 20),
    text: "10 minutos: vuelo 60 ft y un aura que asusta a los enemigos que empiezan su turno en ella.", uses: [pay("uso:angel", 1, "bonus")] },

  // Explorador
  { id: "incansable", name: "Incansable", kind: "action", source: clsSrc("explorador", 10), has: cls("explorador", 10),
    stats: (c) => [["HP temporales", `1d8${fmt(min1(c, "WIS"))}`]], text: "Acción de Magia: ganas HP temporales.", uses: [pay("uso:incansable", 1, "action")] },
  { id: "velo-naturaleza", name: "Velo de la naturaleza", kind: "bonus", source: clsSrc("explorador", 14), has: cls("explorador", 14),
    text: "Quedas invisible hasta el final de tu siguiente turno.", uses: [pay("uso:velo", 1, "bonus")] },
  { id: "presa-cazador", name: "Presa del cazador", kind: "other", source: "Cazador 3", has: sub("explorador", "Cazador", 3), tags: ["Al impactar", "Una vez por turno"],
    text: "Según tu opción: Asesino de colosos (+1d8 a una criatura que no tiene todos sus HP) o Rompehordas (un ataque más a otra criatura a 5 ft del objetivo)." },
  { id: "defensa-cazador", name: "Defensa del cazador superior", kind: "reaction", source: "Cazador 15", has: sub("explorador", "Cazador", 15), tags: ["Al recibir daño"],
    text: "Tienes resistencia a ese daño y a los del mismo tipo hasta el final del turno." },
  { id: "ordenar-bestia", name: "Ordenar a la bestia", kind: "bonus", source: "Señor de las Bestias 3", has: sub("explorador", "Señor de las Bestias", 3),
    text: (c) => "Tu compañero primigenio hace la acción que le ordenes (si no, solo Esquiva). También puedes sacrificar uno de tus ataques para que haga su Golpe." +
      (c.level >= 7 ? " Entrenamiento excepcional: además puede Correr, Destrabarse, Esquivar o Ayudar con su acción adicional." : "") },
  { id: "golpes-temibles", name: "Golpes temibles", kind: "other", source: "Errante Feérico 3", has: sub("explorador", "Errante Feérico", 3), tags: ["Al impactar con un arma"],
    stats: (c) => [["Daño extra", `${c.level >= 11 ? "1d6" : "1d4"} psíquico`]], text: "Una vez por turno por criatura." },
  { id: "giro-cautivador", name: "Giro cautivador", kind: "reaction", source: "Errante Feérico 7", has: sub("explorador", "Errante Feérico", 7), tags: ["Alguien supera una salvación contra hechizado o asustado"],
    stats: (c) => [["Salvación", `WIS DC ${classDC(c, "WIS")}`, true]], text: "Otra criatura que ves a 120 ft queda hechizada o asustada 1 minuto si falla." },
  { id: "golpe-temible", name: "Golpe temible", kind: "other", source: "Acechador 3", has: sub("explorador", "Acechador en la Penumbra", 3), tags: ["Al impactar", "Una vez por turno"],
    stats: (c) => [["Daño extra", `${c.level >= 11 ? "2d8" : "2d6"} psíquico`, true]],
    text: (c) => "Sumas daño psíquico al impacto." + (c.level >= 11 ? " Ráfaga del acechador: además un ataque a otra criatura a 5 ft, o asustas al objetivo y a quien esté a 10 ft." : ""),
    uses: [pay("uso:golpeTemible", 1)] },
  { id: "esquiva-sombria", name: "Esquiva sombría", kind: "reaction", source: "Acechador 15", has: sub("explorador", "Acechador en la Penumbra", 15), tags: ["Una criatura te ataca"],
    text: "Le impones desventaja y, impacte o no, te teletransportas hasta 30 ft." },

  // Pícaro
  { id: "furtivo", name: "Ataque furtivo", kind: "other", source: clsSrc("picaro", 1), has: cls("picaro", 1), tags: ["Al impactar", "Una vez por turno"],
    stats: (c) => [["Daño extra", sneakAttackDice(c), true]],
    text: (c) => "Con un arma sutil o a distancia, si tienes ventaja o un aliado está a 5 ft del objetivo (y no tienes desventaja)." +
      (c.level >= 5 ? ` Golpe astuto: renuncias a dados para envenenar, derribar o retirarte (DC ${dc(c, "DEX")}).` : "") +
      (c.level >= 14 ? " Golpes arteros: aturdir (2d6), noquear (6d6) o cegar (3d6)." : "") },
  { id: "accion-astuta", name: "Acción astuta", kind: "bonus", source: clsSrc("picaro", 2), has: cls("picaro", 2),
    text: "Haces la acción de Correr, Destrabarse o Esconderse.",
    uses: [mark("bonus", "Correr"), mark("bonus", "Destrabarse"), mark("bonus", "Esconderse")] },
  { id: "apuntar", name: "Apuntar con cuidado", kind: "bonus", source: clsSrc("picaro", 3), has: cls("picaro", 3), tags: ["Sin haberte movido"],
    text: "Ventaja en tu siguiente ataque del turno; tu velocidad queda en 0 hasta el final del turno." },
  { id: "esquiva-asombrosa", name: "Esquiva asombrosa", kind: "reaction", source: clsSrc("picaro", 5), has: cls("picaro", 5), tags: ["Te impacta un atacante que ves"],
    text: "Reduces el daño del ataque a la mitad." },
  { id: "golpe-suerte", name: "Golpe de suerte", kind: "other", source: clsSrc("picaro", 20), has: cls("picaro", 20), tags: ["Fallas una prueba d20"],
    text: "La conviertes en un 20.", uses: [pay("uso:golpeSuerte", 1)] },
  { id: "manos-rapidas", name: "Manos rápidas", kind: "bonus", source: "Ladrón 3", has: sub("picaro", "Ladrón", 3),
    text: "Una prueba de DEX (Juego de manos) para abrir una cerradura, desactivar una trampa o robar, o la acción de Usar un objeto (o la de Magia con un objeto mágico)." },
  { id: "mano-mago", name: "Mano de mago", kind: "bonus", source: "Embaucador Arcano 3", has: sub("picaro", "Embaucador Arcano", 3),
    text: "Lanzas *Mano de mago* (invisible) o la controlas, y puedes hacer pruebas de Juego de manos a través de ella." },
  { id: "ladron-conjuros", name: "Ladrón de conjuros", kind: "reaction", source: "Embaucador Arcano 17", has: sub("picaro", "Embaucador Arcano", 17), tags: ["Te lanzan un conjuro"],
    stats: (c) => [["Salvación", `INT DC ${dc(c, "INT")}`, true]], text: "Si falla, el conjuro no te afecta y puedes robarlo durante 8 horas.",
    uses: [pay("uso:ladronConjuros", 1, "reaction")] },
  { id: "segunda-hoja", name: "Segunda hoja psíquica", kind: "bonus", source: "Alma Afilada 3", has: sub("picaro", "Alma Afilada", 3), tags: ["Tras atacar con una hoja psíquica"],
    stats: (c) => [["Daño", `1d4${fmt(Math.max(mod(c, "STR"), mod(c, "DEX")))} psíquico`]], text: "Atacas con una segunda hoja si tienes la otra mano libre." },
  { id: "susurros", name: "Susurros psíquicos", kind: "action", source: "Alma Afilada 3", has: sub("picaro", "Alma Afilada", 3),
    text: (c) => `Acción de Magia: hasta ${pb(c)} criaturas que ves y tú os comunicáis por telepatía (1 milla) tantas horas como saques en el dado. La primera vez tras un descanso largo no gasta el dado.`,
    uses: [mark("action", "Gratis"), pay("uso:psionica", 1, "action")] },
  { id: "teletransporte-psiquico", name: "Teletransporte psíquico", kind: "bonus", source: "Alma Afilada 9", has: sub("picaro", "Alma Afilada", 9),
    text: (c) => `Te teletransportas hasta 10 × ${psiDie(c)} ft a un espacio que veas.`, uses: [pay("uso:psionica", 1, "bonus")] },
  { id: "velo-psiquico", name: "Velo psíquico", kind: "action", source: "Alma Afilada 13", has: sub("picaro", "Alma Afilada", 13),
    text: "Acción de Magia: invisible 1 hora; termina al hacer daño u obligar a una salvación.", uses: [pay("uso:veloPsiquico", 1, "action"), pay("uso:psionica", 1, "action")] },
  { id: "desgarrar", name: "Desgarrar la mente", kind: "other", source: "Alma Afilada 17", has: sub("picaro", "Alma Afilada", 17), tags: ["Furtivo con una hoja psíquica"],
    stats: (c) => [["Salvación", `WIS DC ${dc(c, "DEX")}`, true]], text: "El objetivo queda aturdido 1 minuto si falla (repite al final de cada turno).",
    uses: [pay("uso:desgarrar", 1), pay("uso:psionica", 3)] },

  // Hechicero
  { id: "hechiceria-innata", name: "Hechicería innata", kind: "bonus", source: clsSrc("hechicero", 1), has: cls("hechicero", 1),
    stats: (c) => [["DC", `${classDC(c, "CHA") + 1}`, true], ["Ataques", "con ventaja"]],
    text: (c) => "1 minuto: +1 a la DC de tus conjuros de hechicero y ventaja en sus ataques." + (c.level >= 7 ? " Puedes usar dos metamagias en cada conjuro." : ""),
    uses: (c) => [pay("uso:hechiceriaInnata", 1, "bonus"), ...(c.level >= 7 ? [pay("hechiceria", 2, "bonus")] : [])] },
  { id: "puntos-espacio", name: "Crear un espacio", kind: "bonus", source: clsSrc("hechicero", 2), has: cls("hechicero", 2),
    text: "Fuente de magia: conviertes puntos de hechicería en un espacio (nivel 1: 2 puntos, 2: 3, 3: 5, 4: 6, 5: 7) que desaparece al terminar un descanso largo. Súmalo a tus slots.",
    uses: (c) => ([[1, 2, 2], [2, 3, 3], [3, 5, 5], [4, 6, 7], [5, 7, 9]] as const).filter(([, , lvl]) => c.level >= lvl).map(([slot, cost]) => pay("hechiceria", cost, "bonus", `Nivel ${slot}`)) },
  { id: "metamagia", name: "Metamagia", kind: "other", source: clsSrc("hechicero", 2), has: cls("hechicero", 2), tags: ["Al lanzar un conjuro"],
    text: "Gastas puntos en una de tus metamagias: cuidadoso, distante, potenciado, prolongado, certero, sutil, transmutado o gemelo (1 punto); intensificado o acelerado (2 puntos).",
    uses: [pay("hechiceria", 1, undefined, "1 punto"), pay("hechiceria", 2, undefined, "2 puntos")] },
  { id: "alas-dragon", name: "Alas de dragón", kind: "bonus", source: "Dracónica 14", has: sub("hechicero", "Hechicería Dracónica", 14),
    text: "Alas durante 1 hora, con velocidad de vuelo de 60 ft.", uses: [pay("uso:alasDragon", 1, "bonus"), pay("hechiceria", 3, "bonus")] },
  { id: "habla-telepatica", name: "Habla telepática", kind: "bonus", source: "Aberrante 3", has: sub("hechicero", "Hechicería Aberrante", 3),
    text: (c) => `Tú y una criatura a 30 ft os comunicáis por telepatía a ${min1(c, "CHA")} millas durante ${c.level} minutos.` },
  { id: "revelacion-carne", name: "Revelación en la carne", kind: "bonus", source: "Aberrante 14", has: sub("hechicero", "Hechicería Aberrante", 14),
    text: "10 minutos, un beneficio por punto: nadar y respirar bajo el agua, volar, ver lo invisible o pasar por huecos mínimos.",
    uses: [pay("hechiceria", 1, "bonus", "1 punto"), pay("hechiceria", 2, "bonus", "2 puntos")] },
  { id: "implosion", name: "Implosión deformante", kind: "action", source: "Aberrante 18", has: sub("hechicero", "Hechicería Aberrante", 18),
    stats: (c) => [["Daño", "3d10 fuerza"], ["Salvación", `STR DC ${classDC(c, "CHA")}`, true]],
    text: "Acción de Magia: te teletransportas 120 ft y las criaturas a 30 ft del sitio que dejas son arrastradas hacia él.",
    uses: [pay("uso:implosion", 1, "action"), pay("hechiceria", 5, "action")] },
  { id: "equilibrio", name: "Restaurar el equilibrio", kind: "reaction", source: "Mecánica 3", has: sub("hechicero", "Hechicería Mecánica", 3), tags: ["Un d20 con ventaja o desventaja a 60 ft"],
    text: "Anulas la ventaja y la desventaja de esa tirada.", uses: [pay("uso:equilibrio", 1, "reaction")] },
  { id: "bastion", name: "Bastión de la ley", kind: "action", source: "Mecánica 6", has: sub("hechicero", "Hechicería Mecánica", 6),
    text: "Acción de Magia: proteges a una criatura a 30 ft con tantos d8 como puntos gastes (1 a 5); al recibir daño, gasta dados para reducirlo.",
    uses: [pay("hechiceria", 1, "action", "1 punto"), pay("hechiceria", 3, "action", "3 puntos"), pay("hechiceria", 5, "action", "5 puntos")] },
  { id: "trance-orden", name: "Trance del orden", kind: "bonus", source: "Mecánica 14", has: sub("hechicero", "Hechicería Mecánica", 14),
    text: "1 minuto: los ataques contra ti no tienen ventaja y en tus pruebas d20 un 9 o menos cuenta como 10.",
    uses: [pay("uso:tranceOrden", 1, "bonus"), pay("hechiceria", 5, "bonus")] },
  { id: "cabalgata", name: "Cabalgata mecánica", kind: "action", source: "Mecánica 18", has: sub("hechicero", "Hechicería Mecánica", 18),
    text: "Acción de Magia: en un cubo de 30 ft repartes hasta 100 HP, reparas objetos y disipas conjuros de nivel 6 o menos.",
    uses: [pay("uso:cabalgata", 1, "action"), pay("hechiceria", 7, "action")] },
  { id: "mareas", name: "Mareas del caos", kind: "other", source: "Magia Salvaje 3", has: sub("hechicero", "Magia Salvaje", 3), tags: ["Antes de una prueba d20"],
    text: "Te das ventaja. Lo recuperas al lanzar un conjuro de hechicero con espacio (y tiras en la tabla de oleada) o al descansar.", uses: [pay("uso:mareas", 1)] },
  { id: "torcer-suerte", name: "Torcer la suerte", kind: "reaction", source: "Magia Salvaje 6", has: sub("hechicero", "Magia Salvaje", 6), tags: ["Otra criatura tira un d20"],
    text: "Sumas o restas 1d4 a su tirada.", uses: [pay("hechiceria", 1, "reaction")] },

  // Brujo
  { id: "huida-brumosa", name: "Huida brumosa", kind: "reaction", source: "Archifata 6", has: sub("brujo", "Patrón Archifata", 6), tags: ["Al recibir daño"],
    text: "Lanzas *Paso brumoso* (con un uso de Pasos feéricos o un espacio) y puedes quedar invisible o dañar a quien esté a 5 ft." },
  { id: "defensas-cautivadoras", name: "Defensas cautivadoras", kind: "reaction", source: "Archifata 10", has: sub("brujo", "Patrón Archifata", 10), tags: ["Te impacta una criatura"],
    stats: (c) => [["Salvación", `WIS DC ${classDC(c, "CHA")}`, true]], text: "Reduces el daño a la mitad y el atacante recibe el mismo daño psíquico si falla.",
    uses: [pay("uso:defensasCautivadoras", 1, "reaction"), pay("pacto", 1, "reaction")] },
  { id: "luz-sanadora", name: "Luz sanadora", kind: "bonus", source: "Celestial 3", has: sub("brujo", "Patrón Celestial", 3),
    text: (c) => `Curas a ti o a una criatura a 60 ft gastando hasta ${min1(c, "CHA")} d6 de la reserva.`,
    uses: (c) => [1, min1(c, "CHA")].filter((n, i, a) => a.indexOf(n) === i).map((n) => pay("uso:luzSanadora", n, "bonus", `${n}d6`)) },
  { id: "venganza-abrasadora", name: "Venganza abrasadora", kind: "other", source: "Celestial 14", has: sub("brujo", "Patrón Celestial", 14), tags: ["Salvación contra muerte a 60 ft"],
    stats: (c) => [["Daño", `2d8${fmt(mod(c, "CHA"))} radiante`]], text: "En lugar de la salvación recupera la mitad de sus HP y se levanta; las criaturas a 30 ft reciben daño y quedan cegadas hasta el final del turno.",
    uses: [pay("uso:venganzaAbrasadora", 1)] },
  { id: "bendicion-oscuro", name: "Bendición del oscuro", kind: "other", source: "Infernal 3", has: sub("brujo", "Patrón Infernal", 3), tags: ["Reduces a un enemigo a 0 HP"],
    stats: (c) => [["HP temporales", String(Math.max(1, mod(c, "CHA") + c.level))]], text: "Ganas HP temporales (también si lo hace otro a 10 ft de ti)." },
  { id: "suerte-oscuro", name: "Suerte del oscuro", kind: "other", source: "Infernal 6", has: sub("brujo", "Patrón Infernal", 6), tags: ["Tras una prueba o salvación"],
    text: "Sumas 1d10 a la tirada después de verla.", uses: [pay("uso:suerteOscura", 1)] },
  { id: "arrojar-infierno", name: "Arrojar al infierno", kind: "other", source: "Infernal 14", has: sub("brujo", "Patrón Infernal", 14), tags: ["Al impactar", "Una vez por turno"],
    stats: (c) => [["Daño", "8d10 psíquico"], ["Salvación", `CHA DC ${classDC(c, "CHA")}`, true]],
    text: "El objetivo atraviesa los planos inferiores y queda incapacitado hasta el final de tu siguiente turno.",
    uses: [pay("uso:arrojarInfierno", 1), pay("pacto", 1)] },
  { id: "mente-despierta", name: "Mente despierta", kind: "bonus", source: "Primigenio 3", has: sub("brujo", "Patrón Primigenio", 3),
    text: (c) => `Tú y una criatura a 30 ft os comunicáis por telepatía a ${min1(c, "CHA")} millas durante ${c.level} minutos.` },
  { id: "clarividente", name: "Combatiente clarividente", kind: "other", source: "Primigenio 6", has: sub("brujo", "Patrón Primigenio", 6), tags: ["Al conectar con Mente despierta"],
    stats: (c) => [["Salvación", `WIS DC ${classDC(c, "CHA")}`, true]], text: "Si falla, tiene desventaja al atacarte y tú ventaja al atacarla mientras dure el vínculo.",
    uses: [pay("uso:clarividente", 1), pay("pacto", 1)] },

  // Mago
  { id: "custodia-proyectada", name: "Custodia proyectada", kind: "reaction", source: "Abjurador 6", has: sub("mago", "Abjurador", 6), tags: ["Alguien a 30 ft recibe daño"],
    text: "Tu Custodia arcana absorbe el daño en su lugar." },
  { id: "custodia-recargar", name: "Recargar la custodia", kind: "bonus", source: "Abjurador 3", has: sub("mago", "Abjurador", 3),
    text: "Gastas un espacio de conjuro y tu Custodia arcana recupera el doble de su nivel." },
  { id: "presagio", name: "Presagio", kind: "other", source: "Adivino 3", has: sub("mago", "Adivino", 3), tags: ["Antes de una prueba d20", "Una vez por turno"],
    text: "Sustituyes la tirada de una prueba d20 tuya o de una criatura que ves por uno de tus dos d20 del día." },
  { id: "tercer-ojo", name: "El tercer ojo", kind: "bonus", source: "Adivino 10", has: sub("mago", "Adivino", 10),
    text: "Hasta tu siguiente descanso: visión en la oscuridad 120 ft, leer cualquier idioma o *Ver lo invisible* sin espacio.", uses: [pay("uso:tercerOjo", 1, "bonus")] },
  { id: "yo-ilusorio", name: "Yo ilusorio", kind: "reaction", source: "Ilusionista 10", has: sub("mago", "Ilusionista", 10), tags: ["Te impacta un ataque"],
    text: "Un doble ilusorio se interpone y el ataque falla (o gastando un espacio de nivel 2+).", uses: [pay("uso:yoIlusorio", 1, "reaction")] },
  { id: "realidad-ilusoria", name: "Realidad ilusoria", kind: "bonus", source: "Ilusionista 14", has: sub("mago", "Ilusionista", 14), tags: ["Con una ilusión de espacio activa"],
    text: "Haces real durante 1 minuto un objeto inanimado y no mágico de la ilusión. No puede hacer daño ni imponer estados." },
];

// ——— Enfoque del monje: las técnicas de data/focus.ts como acciones ———

const FOCUS_KIND: Record<string, ActionKind> = { rafaga: "bonus", defensa: "bonus", viento: "bonus", desviar: "reaction", caida: "reaction", aturdidor: "other" };
const focusActions = (c: Character): CombatAction[] =>
  c.classId !== "monje" ? [] : techniquesFor(c).map((t) => ({
    id: `enfoque:${t.id}`, name: t.name, kind: FOCUS_KIND[t.id] ?? "other", source: clsSrc("monje", t.level),
    tags: t.tags.slice(1), stats: t.stats(c), text: t.text(c), uses: t.uses,
  }));

// ——— Objetos del inventario ———

/** Objetos que se usan en combate: los que dicen qué parte del turno consumen, y las pociones (acción adicional en 2024). */
const itemActions = (c: Character): CombatAction[] =>
  c.inventory.items.flatMap((it): CombatAction[] => {
    const turn = it.use ?? (it.icon === "potion" ? "bonus" : undefined);
    if (!turn) return [];
    const left = it.control === "counter" ? `${it.quantity ?? 0}` : it.control === "charges" && it.charges ? `${it.charges.current} / ${it.charges.max} cargas` : undefined;
    const spends = it.control === "counter" || it.control === "charges";
    return [{
      id: `objeto:${it.id}`, name: it.name, kind: turn, source: "Objeto", tags: [],
      stats: left ? [[it.control === "counter" ? "Quedan" : "Cargas", left]] : [],
      text: it.text.split(/\n{2,}/)[0],
      uses: [{ label: `Usar · marca ${TURN_NAME[turn]}${spends ? (it.control === "counter" ? " y gasta uno" : " y gasta una carga") : ""}`, turn, ...(spends ? { item: it.id } : {}) }],
    }];
  });

// ——— Resolución ———

const resolve = (d: Def, c: Character): CombatAction => ({
  id: d.id,
  name: d.name,
  kind: d.kind,
  source: txt(d.source, c),
  tags: d.tags ?? [],
  stats: d.stats?.(c) ?? [],
  text: txt(d.text, c),
  uses: (typeof d.uses === "function" ? d.uses(c) : d.uses) ?? (d.kind === "other" ? [] : [mark(d.kind)]),
});

/** Orden: Atacar, lo de la clase, lo del origen y las dotes, armas y objetos, y al final las acciones de cualquiera. */
export function combatActions(c: Character): CombatAction[] {
  const pick = (defs: Def[]) => defs.filter((d) => d.has(c)).map((d) => resolve(d, c));
  return [
    resolve(attackDef, c),
    ...focusActions(c),
    ...pick(classDefs),
    ...pick(speciesDefs),
    ...pick(featDefs),
    ...pick(weaponDefs),
    ...itemActions(c),
    ...pick(ruleDefs),
    ...pick(otherBasics),
  ];
}

/** Recursos que gastan las acciones del personaje (para el resumen de arriba), en orden de aparición. */
export const actionResources = (actions: CombatAction[]) =>
  [...new Set(actions.flatMap((a) => a.uses.flatMap((u) => costsOf(u).map((x) => x.key))))];
