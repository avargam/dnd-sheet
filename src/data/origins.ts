import type { ClassId } from "../types/character";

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
