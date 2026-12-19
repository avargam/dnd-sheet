import { SKILL_NAMES, type AbilityKey, type ClassId, type SkillName } from "../types/character";
import { featOf } from "./feats";

/** Subclases del Manual del Jugador 2024. Se eligen a nivel 3. */
export const SUBCLASSES: Record<ClassId, string[]> = {
  barbaro: ["Senda del Berserker", "Senda del Corazón Salvaje", "Senda del Árbol del Mundo", "Senda del Fanático"],
  bardo: ["Colegio de la Danza", "Colegio del Glamour", "Colegio del Conocimiento", "Colegio del Valor"],
  clerigo: ["Dominio de la Vida", "Dominio de la Luz", "Dominio del Engaño", "Dominio de la Guerra"],
  druida: ["Círculo de la Tierra", "Círculo de la Luna", "Círculo del Mar", "Círculo de las Estrellas"],
  guerrero: ["Maestro de Batalla", "Campeón", "Caballero Arcano", "Guerrero Psiónico"],
  monje: ["Mano Abierta", "Guerrero de la Misericordia", "Guerrero de la Sombra", "Guerrero de los Elementos"],
  paladin: ["Juramento de Devoción", "Juramento de la Gloria", "Juramento de los Antiguos", "Juramento de Venganza"],
  explorador: ["Cazador", "Señor de las Bestias", "Errante Feérico", "Acechador en la Penumbra"],
  picaro: ["Ladrón", "Asesino", "Embaucador Arcano", "Alma Afilada"],
  hechicero: ["Hechicería Dracónica", "Hechicería Aberrante", "Hechicería Mecánica", "Magia Salvaje"],
  brujo: ["Patrón Archifata", "Patrón Celestial", "Patrón Infernal", "Patrón Primigenio"],
  mago: ["Evocador", "Abjurador", "Adivino", "Ilusionista"],
};
export const SUBCLASS_LEVEL = 3;

/** Especies del Manual del Jugador 2024. */
export const SPECIES = ["Aasimar", "Dracónido", "Elfo", "Enano", "Gnomo", "Goliat", "Humano", "Mediano", "Orco", "Tiefling"];

const key = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
/** Nombres de versiones anteriores o en femenino → nombre de la lista. */
const ALIASES: Record<string, string> = {
  draconiana: "Hechicería Dracónica", draconica: "Hechicería Dracónica", evocacion: "Evocador", "escuela de evocacion": "Evocador",
  elfa: "Elfo", enana: "Enano", humana: "Humano", mediana: "Mediano", draconida: "Dracónido", semielfo: "Elfo", semielfa: "Elfo",
};
const pick = (list: string[], value: string) => {
  const k = key(value);
  if (!k) return "";
  return list.find((x) => key(x) === k) ?? list.find((x) => key(x) === key(ALIASES[k] ?? "")) ?? "";
};

/** Subclase válida para la clase y el nivel, o "" si no corresponde a ninguna de la lista. */
export const normalizeSubclass = (classId: ClassId, level: number, value: string) =>
  level < SUBCLASS_LEVEL ? "" : pick(SUBCLASSES[classId], value);
export const normalizeSpecies = (value: string) => pick(SPECIES, value);

// ——— Trasfondos, rasgos de especie, dotes de origen, idiomas y competencias (Manual del Jugador 2024) ———
// Textos resumidos y parafraseados: la app recuerda qué hace cada rasgo, no reproduce el libro.


export interface Background {
  name: string;
  /** Atributos entre los que se reparten +2/+1 o +1/+1/+1 (el jugador los suma en Atributos). */
  abilities: [AbilityKey, AbilityKey, AbilityKey];
  skills: [SkillName, SkillName];
  tool: string;
  /** Dote de origen que da. */
  feat: string;
}

export const BACKGROUNDS: Background[] = [
  { name: "Acólito", abilities: ["INT", "WIS", "CHA"], skills: ["Perspicacia", "Religión"], tool: "Útiles de caligrafía", feat: "Iniciado en la magia (Clérigo)" },
  { name: "Animador", abilities: ["STR", "DEX", "CHA"], skills: ["Acrobacias", "Interpretación"], tool: "Un instrumento musical", feat: "Músico" },
  { name: "Artesano", abilities: ["STR", "DEX", "INT"], skills: ["Investigación", "Persuasión"], tool: "Herramientas de artesano (unas)", feat: "Artesano" },
  { name: "Charlatán", abilities: ["DEX", "CON", "CHA"], skills: ["Engaño", "Juego de manos"], tool: "Útiles de falsificación", feat: "Hábil" },
  { name: "Criminal", abilities: ["DEX", "CON", "INT"], skills: ["Juego de manos", "Sigilo"], tool: "Herramientas de ladrón", feat: "Alerta" },
  { name: "Ermitaño", abilities: ["CON", "WIS", "CHA"], skills: ["Medicina", "Religión"], tool: "Útiles de herborista", feat: "Curandero" },
  { name: "Escriba", abilities: ["DEX", "INT", "WIS"], skills: ["Investigación", "Percepción"], tool: "Útiles de caligrafía", feat: "Hábil" },
  { name: "Granjero", abilities: ["STR", "CON", "WIS"], skills: ["Trato con animales", "Naturaleza"], tool: "Herramientas de carpintero", feat: "Duro" },
  { name: "Guardia", abilities: ["STR", "INT", "WIS"], skills: ["Atletismo", "Percepción"], tool: "Un juego", feat: "Alerta" },
  { name: "Guía", abilities: ["DEX", "CON", "WIS"], skills: ["Sigilo", "Supervivencia"], tool: "Herramientas de cartógrafo", feat: "Iniciado en la magia (Druida)" },
  { name: "Marinero", abilities: ["STR", "DEX", "WIS"], skills: ["Acrobacias", "Percepción"], tool: "Herramientas de navegante", feat: "Bravucón de taberna" },
  { name: "Mercader", abilities: ["CON", "INT", "CHA"], skills: ["Trato con animales", "Persuasión"], tool: "Herramientas de navegante", feat: "Afortunado" },
  { name: "Noble", abilities: ["STR", "INT", "CHA"], skills: ["Historia", "Persuasión"], tool: "Un juego", feat: "Hábil" },
  { name: "Sabio", abilities: ["CON", "INT", "WIS"], skills: ["Arcanos", "Historia"], tool: "Útiles de caligrafía", feat: "Iniciado en la magia (Mago)" },
  { name: "Soldado", abilities: ["STR", "DEX", "CON"], skills: ["Atletismo", "Intimidación"], tool: "Un juego", feat: "Atacante salvaje" },
  { name: "Vagabundo", abilities: ["DEX", "WIS", "CHA"], skills: ["Perspicacia", "Sigilo"], tool: "Herramientas de ladrón", feat: "Afortunado" },
];
export const backgroundOf = (name: string) => BACKGROUNDS.find((b) => b.name === name);

/** Resumen de una dote por nombre (data/feats.ts). «Iniciado en la magia (Mago)» usa el de «Iniciado en la magia». */
export const featText = (feat: string) => featOf(feat)?.text;

/** Conjuro que da una opción de especie, desde el nivel de personaje indicado. */
export interface GrantedSpell { id: string; level: number }
/** Una opción de especie: linaje, legado, ascendencia o don. */
export interface SpeciesOption {
  name: string;
  /** Qué da, resumido (se ve en Rasgos y en el compendio). */
  text: string;
  /** Velocidad si la cambia (elfo silvano: 35). */
  speed?: number;
  /** Conjuros que da (trucos a nivel 1; los de nivel 3 y 5 siempre preparados, una vez por descanso largo sin slot). */
  spells?: GrantedSpell[];
  /** Usos gratis de los conjuros de nivel 1+: «pb» (gnomo del bosque) o uno por descanso largo. */
  freeUses?: "pb";
  /** El alto elfo puede cambiar su truco por otro de mago: se elige de esa lista (por defecto, el que da). */
  cantripFrom?: "mago";
}
/** Texto original en inglés de una especie o un trasfondo (data/originsEn.ts, generado, se carga aparte). */
export interface OriginEn {
  name: string;
  /** Datos del encabezado: «Creature Type», «Size», «Speed» o «Ability Scores», «Feat», «Equipment»… */
  rows: [string, string][];
  /** Rasgos de la especie o descripción del trasfondo (Markdown simple). */
  text: string;
}

export interface SpeciesInfo {
  size: string;
  speed: number;
  traits: { name: string; text: string }[];
  /** Opción que se elige al crear el personaje. */
  options?: {
    label: string;
    choices: SpeciesOption[];
    /** Sus conjuros usan INT, WIS o CHA, a elección. */
    ability?: boolean;
  };
  /** Conjuros que da la especie sea cual sea la opción (Aasimar: Luz; tiefling: Taumaturgia). */
  spells?: GrantedSpell[];
}
const DV = (ft: number) => ({ name: "Visión en la oscuridad", text: `Ves en la penumbra a ${ft} ft como con luz brillante, y en la oscuridad como en penumbra (sin colores).` });

export const SPECIES_INFO: Record<string, SpeciesInfo> = {
  Aasimar: { size: "Mediano o Pequeño", speed: 30, traits: [
    { name: "Resistencia celestial", text: "Resistencia al daño necrótico y radiante." }, DV(60),
    { name: "Manos curativas", text: "Acción mágica: tocas a una criatura y recupera tantos d4 como tu bonificador de competencia. Una vez por descanso largo." },
    { name: "Portador de la luz", text: "Conoces el truco Luz (CHA)." },
    { name: "Revelación celestial", text: "Desde nivel 3, acción adicional: te transformas 1 minuto (eliges la forma cada vez). Una vez por turno, al dañar a un objetivo con un ataque o un conjuro, +PB de daño (necrótico con el sudario necrótico, radiante con las otras). Una vez por descanso largo.\n\n- **Alas celestiales:** velocidad de vuelo igual a tu velocidad.\n- **Radiancia interior:** luz brillante en 10 ft y tenue 10 ft más; al final de cada uno de tus turnos, cada criatura a 10 ft sufre tu PB de daño radiante.\n- **Sudario necrótico:** las criaturas que no sean aliadas a 10 ft hacen una salvación de CHA (DC 8 + CHA + PB) o quedan asustadas hasta el final de tu siguiente turno." } ],
    spells: [{ id: "luz", level: 1 }] },
  "Dracónido": { size: "Mediano", speed: 30, traits: [
    { name: "Ascendencia dracónica", text: "Tu tipo de dragón define el daño de tu aliento y tu resistencia." },
    { name: "Arma de aliento", text: "En lugar de un ataque: cono de 15 ft o línea de 30 ft, salvación de DEX (DC 8 + CON + PB), 1d10 (2d10 a nivel 5, 3d10 a 11, 4d10 a 17). Usos: tu PB por descanso largo." },
    { name: "Resistencia al daño", text: "Resistencia al tipo de daño de tu ascendencia." }, DV(60),
    { name: "Vuelo dracónico", text: "Desde nivel 5, acción adicional: alas espectrales y velocidad de vuelo durante 10 minutos. Una vez por descanso largo." } ],
    options: { label: "Ascendencia dracónica", choices: [
      ["Negro", "ácido"], ["Azul", "relámpago"], ["Latón", "fuego"], ["Bronce", "relámpago"], ["Cobre", "ácido"],
      ["Oro", "fuego"], ["Verde", "veneno"], ["Rojo", "fuego"], ["Plata", "frío"], ["Blanco", "frío"],
    ].map(([name, dmg]) => ({ name, text: `Dragón ${name.toLowerCase()}: tu aliento hace daño de ${dmg} y tienes resistencia al ${dmg}.` })) } },
  Elfo: { size: "Mediano", speed: 30, traits: [
    DV(60), { name: "Linaje élfico", text: "Un truco y conjuros a nivel 3 y 5, siempre preparados, que lanzas gratis una vez por descanso largo (o con tus *slots*). Usan INT, WIS o CHA, a elección." },
    { name: "Ascendencia feérica", text: "Ventaja en salvaciones para evitar o terminar el estado encantado." },
    { name: "Sentidos agudos", text: "Competencia en Perspicacia, Percepción o Supervivencia." },
    { name: "Trance", text: "Completas un descanso largo en 4 horas de meditación, consciente." } ],
    options: { label: "Linaje élfico", ability: true, choices: [
      { name: "Drow", text: "Visión en la oscuridad 120 ft. Truco *Luces danzantes*; *Fuego feérico* a nivel 3 y *Oscuridad* a nivel 5.",
        spells: [{ id: "luces-danzantes", level: 1 }, { id: "fuego-feerico", level: 3 }, { id: "oscuridad", level: 5 }] },
      { name: "Alto elfo", text: "Truco *Prestidigitación* (tras cada descanso largo puedes cambiarlo por otro truco de mago); *Detectar magia* a nivel 3 y *Paso brumoso* a nivel 5.",
        spells: [{ id: "detectar-magia", level: 3 }, { id: "paso-brumoso", level: 5 }], cantripFrom: "mago" },
      { name: "Elfo silvano", text: "Velocidad 35 ft. Truco *Druidismo*; *Zancada prodigiosa* a nivel 3 y *Pasar sin dejar rastro* a nivel 5.", speed: 35,
        spells: [{ id: "druidismo", level: 1 }, { id: "zancada-prodigiosa", level: 3 }, { id: "pasar-sin-dejar-rastro", level: 5 }] },
    ] } },
  Enano: { size: "Mediano", speed: 30, traits: [
    DV(120), { name: "Resistencia enana", text: "Resistencia al daño de veneno y ventaja en salvaciones contra envenenado." },
    { name: "Robustez enana", text: "Tus HP máximos aumentan en 1 por nivel." },
    { name: "Conocimiento de la piedra", text: "Acción adicional: sentido de temblores de 60 ft sobre piedra durante 10 minutos. Usos: tu PB por descanso largo." } ] },
  Gnomo: { size: "Pequeño", speed: 30, traits: [
    DV(60), { name: "Astucia gnoma", text: "Ventaja en salvaciones de INT, WIS y CHA." },
    { name: "Linaje gnomo", text: "Sus conjuros usan INT, WIS o CHA, a elección." } ],
    options: { label: "Linaje gnomo", ability: true, choices: [
      { name: "Gnomo del bosque", text: "Truco *Ilusión menor*. Siempre tienes preparado *Hablar con los animales* y lo lanzas sin *slot* tantas veces como tu PB por descanso largo.",
        spells: [{ id: "ilusion-menor", level: 1 }, { id: "hablar-con-los-animales", level: 1 }], freeUses: "pb" },
      { name: "Gnomo de las rocas", text: "Trucos *Reparar* y *Prestidigitación*. Lanzando *Prestidigitación* durante 10 minutos creas un mecanismo Diminuto (AC 5, 1 HP: un juguete, un encendedor, una caja de música…) que reproduce uno de sus efectos cuando alguien lo activa al tocarlo como acción adicional. Puedes tener tres a la vez; cada uno se deshace a las 8 horas o cuando lo desmontas (acción de Utilizar).",
        spells: [{ id: "reparar", level: 1 }, { id: "prestidigitacion", level: 1 }] },
    ] } },
  Goliat: { size: "Mediano", speed: 35, traits: [
    { name: "Ascendencia gigante", text: "Tu don de gigante se usa tantas veces como tu PB por descanso largo." },
    { name: "Forma grande", text: "Desde nivel 5, acción adicional: pasas a Grande 10 minutos, con ventaja en pruebas de STR y +10 ft de velocidad. Una vez por descanso largo." },
    { name: "Constitución poderosa", text: "Ventaja para terminar el estado agarrado y cuentas como una talla mayor para cargar." } ],
    options: { label: "Ascendencia gigante", choices: [
      { name: "Gigante de las nubes", text: "Salto de las nubes: acción adicional, te teletransportas hasta 30 ft a un espacio libre que veas." },
      { name: "Gigante de fuego", text: "Quemadura de fuego: al impactar con una tirada de ataque y hacer daño, +1d10 de daño de fuego." },
      { name: "Gigante de escarcha", text: "Escalofrío de escarcha: al impactar con una tirada de ataque y hacer daño, +1d6 de daño de frío y su velocidad baja 10 ft hasta el inicio de tu siguiente turno." },
      { name: "Gigante de las colinas", text: "Caída de las colinas: al impactar a una criatura Grande o menor con una tirada de ataque y hacerle daño, puedes derribarla." },
      { name: "Gigante de piedra", text: "Aguante de piedra: al recibir daño, como reacción tiras 1d12 + tu mod. de CON y reduces el daño en ese total." },
      { name: "Gigante de las tormentas", text: "Trueno de tormenta: al recibir daño de una criatura a 60 ft, como reacción le haces 1d8 de daño de trueno." },
    ] } },
  Humano: { size: "Mediano o Pequeño", speed: 30, traits: [
    { name: "Ingenioso", text: "Ganas Inspiración heroica al terminar un descanso largo." },
    { name: "Hábil", text: "Competencia en una habilidad a elección." },
    { name: "Versátil", text: "Una dote de origen a elección." } ] },
  Mediano: { size: "Pequeño", speed: 30, traits: [
    { name: "Valiente", text: "Ventaja en salvaciones para evitar o terminar el estado asustado." },
    { name: "Agilidad mediana", text: "Puedes moverte por el espacio de criaturas de una talla mayor que la tuya." },
    { name: "Suerte", text: "Si sacas un 1 en una tirada d20, puedes repetirla y usar el nuevo resultado." },
    { name: "Sigilo natural", text: "Puedes esconderte detrás de una criatura de una talla mayor que la tuya." } ] },
  Orco: { size: "Mediano", speed: 30, traits: [
    { name: "Impulso de adrenalina", text: "Correr como acción adicional y ganas HP temporales iguales a tu PB. Usos: tu PB por descanso corto o largo." },
    DV(120), { name: "Aguante incansable", text: "Al caer a 0 HP sin morir, quedas a 1 HP. Una vez por descanso largo." } ] },
  Tiefling: { size: "Mediano o Pequeño", speed: 30, traits: [
    DV(60), { name: "Legado infernal", text: "Una resistencia, un truco y conjuros a nivel 3 y 5, siempre preparados, que lanzas gratis una vez por descanso largo (o con tus *slots*). Usan INT, WIS o CHA, a elección." },
    { name: "Presencia sobrenatural", text: "Conoces el truco *Taumaturgia*, con la misma característica que tu legado." } ],
    spells: [{ id: "taumaturgia", level: 1 }],
    options: { label: "Legado infernal", ability: true, choices: [
      { name: "Abisal", text: "Resistencia al daño de veneno. Truco *Rociada venenosa*; *Rayo nauseabundo* a nivel 3 e *Inmovilizar persona* a nivel 5.",
        spells: [{ id: "rociada-venenosa", level: 1 }, { id: "rayo-nauseabundo", level: 3 }, { id: "inmovilizar-persona", level: 5 }] },
      { name: "Ctónico", text: "Resistencia al daño necrótico. Truco *Toque helado*; *Falsa vida* a nivel 3 y *Rayo debilitador* a nivel 5.",
        spells: [{ id: "toque-helado", level: 1 }, { id: "falsa-vida", level: 3 }, { id: "rayo-debilitador", level: 5 }] },
      { name: "Infernal", text: "Resistencia al daño de fuego. Truco *Rayo de fuego*; *Represión infernal* a nivel 3 y *Oscuridad* a nivel 5.",
        spells: [{ id: "rayo-fuego", level: 1 }, { id: "represion-infernal", level: 3 }, { id: "oscuridad", level: 5 }] },
    ] } },
};

/**
 * Especies que dan una habilidad a elección: el humano (Hábil, cualquiera) y el elfo (Sentidos agudos, una de tres).
 * `trait` es el nombre del rasgo, para decir de dónde viene.
 */
export const SPECIES_SKILL: Record<string, { trait: string; options: SkillName[] }> = {
  Humano: { trait: "Hábil", options: [...SKILL_NAMES] },
  Elfo: { trait: "Sentidos agudos", options: ["Perspicacia", "Percepción", "Supervivencia"] },
};
export const speciesGivesSkill = (species: string) => species in SPECIES_SKILL;

/** La opción de especie elegida, si es de la lista. */

export const speciesOptionOf = (species: string, option?: string) => SPECIES_INFO[species]?.options?.choices.find((o) => o.name === option);

// ——— Opciones de clase de nivel 1–2 que dan trucos ———

export interface ClassOption { name: string; text: string; /** Trucos de más de la propia clase. */ extraCantrips?: number; /** Trucos de otra lista. */ cantrips?: { count: number; list: ClassId } }
/** Orden divina, Orden primigenia y el Estilo de combate del paladín y del explorador: lo que se elige y cambia los trucos. */
export const CLASS_OPTIONS: Partial<Record<ClassId, { label: string; level: number; choices: ClassOption[] }>> = {
  clerigo: { label: "Orden divina", level: 1, choices: [
    { name: "Protector", text: "Competencia con armas marciales y armadura pesada." },
    { name: "Taumaturgo", text: "Un truco de clérigo más, y sumas tu mod. de WIS (mín. +1) a las pruebas de INT (Arcanos o Religión).", extraCantrips: 1 },
  ] },
  druida: { label: "Orden primigenia", level: 1, choices: [
    { name: "Mago", text: "Un truco de druida más, y sumas tu mod. de WIS (mín. +1) a las pruebas de INT (Arcanos o Naturaleza).", extraCantrips: 1 },
    { name: "Guardián", text: "Competencia con armas marciales y armadura media." },
  ] },
  paladin: { label: "Estilo de combate", level: 2, choices: [
    { name: "Dote de estilo de combate", text: "Una dote de estilo de combate, que se añade en Dotes." },
    { name: "Guerrero bendecido", text: "Dos trucos de clérigo, que usan CHA. Al subir de nivel en paladín puedes cambiar uno por otro de clérigo.", cantrips: { count: 2, list: "clerigo" } },
  ] },
  explorador: { label: "Estilo de combate", level: 2, choices: [
    { name: "Dote de estilo de combate", text: "Una dote de estilo de combate, que se añade en Dotes." },
    { name: "Guerrero druídico", text: "Dos trucos de druida, que usan WIS. Al subir de nivel en explorador puedes cambiar uno por otro de druida.", cantrips: { count: 2, list: "druida" } },
  ] },
};
export const classOptionOf = (classId: ClassId, option?: string) => CLASS_OPTIONS[classId]?.choices.find((o) => o.name === option);

export const STANDARD_LANGUAGES = ["Común", "Lengua de signos común", "Dracónico", "Enano", "Élfico", "Gigante", "Gnomo", "Goblin", "Mediano", "Orco"];
export const RARE_LANGUAGES = ["Abisal", "Celestial", "Druídico", "Infernal", "Infracomún", "Jerga de ladrones", "Primordial", "Profundo", "Silvano"];

export const ARMOR_OPTIONS = ["Ligeras", "Medias", "Pesadas", "Escudos"];
/** Competencias con armaduras y armas de cada clase (2024). */
export const CLASS_PROFICIENCIES: Record<ClassId, { armor: string[]; weapons: string[] }> = {
  barbaro: { armor: ["Ligeras", "Medias", "Escudos"], weapons: ["Sencillas", "Marciales"] },
  bardo: { armor: ["Ligeras"], weapons: ["Sencillas"] },
  clerigo: { armor: ["Ligeras", "Medias", "Escudos"], weapons: ["Sencillas"] },
  druida: { armor: ["Ligeras", "Escudos"], weapons: ["Sencillas"] },
  guerrero: { armor: ["Ligeras", "Medias", "Pesadas", "Escudos"], weapons: ["Sencillas", "Marciales"] },
  monje: { armor: [], weapons: ["Sencillas", "Marciales ligeras"] },
  paladin: { armor: ["Ligeras", "Medias", "Pesadas", "Escudos"], weapons: ["Sencillas", "Marciales"] },
  explorador: { armor: ["Ligeras", "Medias", "Escudos"], weapons: ["Sencillas", "Marciales"] },
  picaro: { armor: ["Ligeras"], weapons: ["Sencillas", "Marciales sutiles o ligeras"] },
  hechicero: { armor: [], weapons: ["Sencillas"] },
  brujo: { armor: ["Ligeras"], weapons: ["Sencillas"] },
  mago: { armor: [], weapons: ["Sencillas"] },
};
/**
 * Competencias en habilidades de cada clase a nivel 1 (2024): cuántas se eligen y de qué lista. El bardo, de todas.
 */
export const CLASS_SKILLS: Record<ClassId, { count: number; options: SkillName[] }> = {
  barbaro: { count: 2, options: ["Trato con animales", "Atletismo", "Intimidación", "Naturaleza", "Percepción", "Supervivencia"] },
  bardo: { count: 3, options: [...SKILL_NAMES] },
  clerigo: { count: 2, options: ["Historia", "Perspicacia", "Medicina", "Persuasión", "Religión"] },
  druida: { count: 2, options: ["Arcanos", "Trato con animales", "Perspicacia", "Medicina", "Naturaleza", "Percepción", "Religión", "Supervivencia"] },
  guerrero: { count: 2, options: ["Acrobacias", "Trato con animales", "Atletismo", "Historia", "Perspicacia", "Intimidación", "Persuasión", "Percepción", "Supervivencia"] },
  monje: { count: 2, options: ["Acrobacias", "Atletismo", "Historia", "Perspicacia", "Religión", "Sigilo"] },
  paladin: { count: 2, options: ["Atletismo", "Perspicacia", "Intimidación", "Medicina", "Persuasión", "Religión"] },
  explorador: { count: 3, options: ["Trato con animales", "Atletismo", "Perspicacia", "Investigación", "Naturaleza", "Percepción", "Sigilo", "Supervivencia"] },
  picaro: { count: 4, options: ["Acrobacias", "Atletismo", "Engaño", "Perspicacia", "Intimidación", "Investigación", "Percepción", "Persuasión", "Juego de manos", "Sigilo"] },
  hechicero: { count: 2, options: ["Arcanos", "Engaño", "Perspicacia", "Intimidación", "Persuasión", "Religión"] },
  brujo: { count: 2, options: ["Arcanos", "Engaño", "Historia", "Intimidación", "Investigación", "Naturaleza", "Religión"] },
  mago: { count: 2, options: ["Arcanos", "Historia", "Perspicacia", "Investigación", "Medicina", "Naturaleza", "Religión"] },
};

export const WEAPON_OPTIONS = ["Sencillas", "Marciales", "Marciales ligeras", "Marciales sutiles o ligeras"];
