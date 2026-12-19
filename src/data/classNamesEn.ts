// Nombres originales en inglés (Manual del Jugador 2024) de las clases y subclases, para los títulos del compendio
// cuando se lee en inglés.
import type { ClassId } from "../types/character";

export const CLASS_NAMES_EN: Record<ClassId, string> = {
  barbaro: "Barbarian", bardo: "Bard", clerigo: "Cleric", druida: "Druid", guerrero: "Fighter", monje: "Monk",
  paladin: "Paladin", explorador: "Ranger", picaro: "Rogue", hechicero: "Sorcerer", brujo: "Warlock", mago: "Wizard",
};

/** Por nombre en español (el de data/origins.ts SUBCLASSES). */
export const SUBCLASS_NAMES_EN: Record<string, string> = {
  "Senda del Berserker": "Path of the Berserker", "Senda del Corazón Salvaje": "Path of the Wild Heart",
  "Senda del Árbol del Mundo": "Path of the World Tree", "Senda del Fanático": "Path of the Zealot",
  "Colegio de la Danza": "College of Dance", "Colegio del Glamour": "College of Glamour",
  "Colegio del Conocimiento": "College of Lore", "Colegio del Valor": "College of Valor",
  "Dominio de la Vida": "Life Domain", "Dominio de la Luz": "Light Domain",
  "Dominio del Engaño": "Trickery Domain", "Dominio de la Guerra": "War Domain",
  "Círculo de la Tierra": "Circle of the Land", "Círculo de la Luna": "Circle of the Moon",
  "Círculo del Mar": "Circle of the Sea", "Círculo de las Estrellas": "Circle of the Stars",
  "Maestro de Batalla": "Battle Master", "Campeón": "Champion", "Caballero Arcano": "Eldritch Knight", "Guerrero Psiónico": "Psi Warrior",
  "Mano Abierta": "Warrior of the Open Hand", "Guerrero de la Misericordia": "Warrior of Mercy",
  "Guerrero de la Sombra": "Warrior of Shadow", "Guerrero de los Elementos": "Warrior of the Elements",
  "Juramento de Devoción": "Oath of Devotion", "Juramento de la Gloria": "Oath of Glory",
  "Juramento de los Antiguos": "Oath of the Ancients", "Juramento de Venganza": "Oath of Vengeance",
  "Cazador": "Hunter", "Señor de las Bestias": "Beast Master", "Errante Feérico": "Fey Wanderer", "Acechador en la Penumbra": "Gloom Stalker",
  "Ladrón": "Thief", "Asesino": "Assassin", "Embaucador Arcano": "Arcane Trickster", "Alma Afilada": "Soulknife",
  "Hechicería Dracónica": "Draconic Sorcery", "Hechicería Aberrante": "Aberrant Sorcery",
  "Hechicería Mecánica": "Clockwork Sorcery", "Magia Salvaje": "Wild Magic Sorcery",
  "Patrón Archifata": "Archfey Patron", "Patrón Celestial": "Celestial Patron",
  "Patrón Infernal": "Fiend Patron", "Patrón Primigenio": "Great Old One Patron",
  "Evocador": "Evoker", "Abjurador": "Abjurer", "Adivino": "Diviner", "Ilusionista": "Illusionist",
};
