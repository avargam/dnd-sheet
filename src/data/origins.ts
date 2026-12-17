import type { AbilityKey, ClassId, SkillName } from "../types/character";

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

/** Dotes de origen y qué hacen, en corto. «Iniciado en la magia (Mago)» usa el texto de «Iniciado en la magia». */
export const ORIGIN_FEATS: Record<string, string> = {
  "Alerta": "Sumas tu bonificador de competencia a la iniciativa y puedes intercambiarla con un aliado al tirarla.",
  "Afortunado": "Tienes tantos puntos de suerte como tu bonificador de competencia: gastas uno para tener ventaja en una tirada d20 o desventaja en un ataque contra ti. Se recuperan con un descanso largo.",
  "Artesano": "Competencia con tres herramientas de artesano, 20 % de descuento en objetos no mágicos y fabricas rápido.",
  "Atacante salvaje": "Una vez por turno, al acertar con un arma, tiras dos veces los dados de daño y usas el mejor.",
  "Bravucón de taberna": "Tu golpe sin armas hace 1d4 + STR, repites los 1 de daño sin armas, mejoras al improvisar y puedes empujar 5 ft una vez por turno.",
  "Curandero": "Con un equipo de curandero estabilizas y curas (gastando un dado de golpe del herido); repites los 1 al curar.",
  "Duro": "Tus HP máximos aumentan en 2 por cada nivel de personaje.",
  "Hábil": "Competencia en tres habilidades o herramientas a elección. Se puede tomar varias veces.",
  "Iniciado en la magia": "Aprendes dos trucos y un conjuro de nivel 1 de la lista de clérigo, druida o mago. Ese conjuro está siempre preparado y lo lanzas gratis una vez por descanso largo.",
  "Músico": "Competencia con tres instrumentos. Tras un descanso, das Inspiración heroica a tantos aliados como tu bonificador de competencia.",
};
export const featText = (feat: string) => ORIGIN_FEATS[feat] ?? ORIGIN_FEATS[feat.replace(/\s*\(.*\)$/, "")];

export interface SpeciesInfo { size: string; speed: number; traits: { name: string; text: string }[] }
const DV = (ft: number) => ({ name: "Visión en la oscuridad", text: `Ves en la penumbra a ${ft} ft como con luz brillante, y en la oscuridad como en penumbra (sin colores).` });

export const SPECIES_INFO: Record<string, SpeciesInfo> = {
  Aasimar: { size: "Mediano o Pequeño", speed: 30, traits: [
    { name: "Resistencia celestial", text: "Resistencia al daño necrótico y radiante." }, DV(60),
    { name: "Manos curativas", text: "Acción mágica: tocas a una criatura y recupera tantos d4 como tu bonificador de competencia. Una vez por descanso largo." },
    { name: "Portador de la luz", text: "Conoces el truco Luz (CHA)." },
    { name: "Revelación celestial", text: "Desde nivel 3, acción adicional: te transformas 1 minuto (alas, sudario necrótico o radiancia) y haces daño extra. Una vez por descanso largo." } ] },
  "Dracónido": { size: "Mediano", speed: 30, traits: [
    { name: "Ascendencia dracónica", text: "Eliges un tipo de dragón: define el daño de tu aliento y tu resistencia." },
    { name: "Arma de aliento", text: "En lugar de un ataque: cono de 15 ft o línea de 30 ft, salvación de DEX (DC 8 + CON + PB), 1d10 (2d10 a nivel 5, 3d10 a 11, 4d10 a 17). Usos: tu PB por descanso largo." },
    { name: "Resistencia al daño", text: "Resistencia al tipo de daño de tu ascendencia." }, DV(60),
    { name: "Vuelo dracónico", text: "Desde nivel 5, acción adicional: alas espectrales y velocidad de vuelo durante 10 minutos. Una vez por descanso largo." } ] },
  Elfo: { size: "Mediano", speed: 30, traits: [
    DV(60), { name: "Linaje élfico", text: "Drow, alto elfo o silvano: un truco y conjuros a nivel 3 y 5, que lanzas gratis una vez por descanso largo." },
    { name: "Ascendencia feérica", text: "Ventaja en salvaciones para evitar o terminar el estado encantado." },
    { name: "Sentidos agudos", text: "Competencia en Perspicacia, Percepción o Supervivencia." },
    { name: "Trance", text: "Completas un descanso largo en 4 horas de meditación, consciente." } ] },
  Enano: { size: "Mediano", speed: 30, traits: [
    DV(120), { name: "Resistencia enana", text: "Resistencia al daño de veneno y ventaja en salvaciones contra envenenado." },
    { name: "Robustez enana", text: "Tus HP máximos aumentan en 1 por nivel." },
    { name: "Conocimiento de la piedra", text: "Acción adicional: sentido de temblores de 60 ft sobre piedra durante 10 minutos. Usos: tu PB por descanso largo." } ] },
  Gnomo: { size: "Pequeño", speed: 30, traits: [
    DV(60), { name: "Astucia gnoma", text: "Ventaja en salvaciones de INT, WIS y CHA." },
    { name: "Linaje gnomo", text: "De bosque (Ilusión menor y Hablar con los animales) o de roca (Reparar, Prestidigitación y pequeños mecanismos)." } ] },
  Goliat: { size: "Mediano", speed: 35, traits: [
    { name: "Ascendencia gigante", text: "Un don de gigante (nube, fuego, escarcha, colina, piedra o tormenta). Usos: tu PB por descanso largo." },
    { name: "Forma grande", text: "Desde nivel 5, acción adicional: pasas a Grande 10 minutos, con ventaja en pruebas de STR y +10 ft de velocidad. Una vez por descanso largo." },
    { name: "Constitución poderosa", text: "Ventaja para terminar el estado agarrado y cuentas como una talla mayor para cargar." } ] },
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
    DV(60), { name: "Legado infernal", text: "Abisal, ctónico o infernal: una resistencia, un truco y conjuros a nivel 3 y 5, que lanzas gratis una vez por descanso largo." },
    { name: "Presencia sobrenatural", text: "Conoces el truco Taumaturgia." } ] },
};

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
export const WEAPON_OPTIONS = ["Sencillas", "Marciales", "Marciales ligeras", "Marciales sutiles o ligeras"];
