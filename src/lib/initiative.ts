import { allFeats } from "../data/feats";
import type { Character } from "../types/character";
import { abilityMod, proficiencyBonus } from "./calc";

/** Un sumando o una fuente de ventaja de la iniciativa, con de dónde sale. */
export interface InitiativePart { label: string; source: string; value: number }
export interface InitiativeSource { label: string; source: string }

export interface Initiative {
  /** Bono total a la tirada de iniciativa. */
  bonus: number;
  /** De qué se compone el bono (el primero siempre es la DEX). */
  parts: InitiativePart[];
  /** Rasgos y objetos que dan ventaja siempre (vacío si no hay). */
  advantage: InitiativeSource[];
  /** Lo que pasa al tirar iniciativa y no cambia el número (recuperar usos, turnos extra…). */
  onRoll: InitiativeSource[];
}

const isSub = (c: Character, classId: Character["classId"], subclass: string, level: number) =>
  c.classId === classId && c.subclass === subclass && c.level >= level;

/**
 * Iniciativa (D&D 2024): prueba de DEX, más lo que sumen dotes y rasgos. Aprendiz de mucho (bardo) no se aplica: en
 * 2024 solo cuenta en pruebas que usan una habilidad, y la iniciativa no usa ninguna.
 */
export function initiative(c: Character): Initiative {
  const pb = proficiencyBonus(c.level);
  const parts: InitiativePart[] = [{ label: "DEX", source: "Modificador de destreza", value: abilityMod(c.abilities.DEX) }];
  if (allFeats(c).includes("Alerta")) parts.push({ label: "Competencia", source: "Alerta (dote)", value: pb });
  if (isSub(c, "explorador", "Acechador en la Penumbra", 3)) {
    parts.push({ label: "WIS", source: "Emboscador temible (Acechador en la Penumbra)", value: abilityMod(c.abilities.WIS) });
  }

  const advantage: InitiativeSource[] = [];
  if (c.classId === "barbaro" && c.level >= 7) advantage.push({ label: "Instinto salvaje", source: "Bárbaro 7" });
  if (isSub(c, "guerrero", "Campeón", 3)) advantage.push({ label: "Atleta extraordinario", source: "Campeón 3" });
  if (isSub(c, "picaro", "Asesino", 3)) advantage.push({ label: "Asesinar", source: "Asesino 3" });
  for (const it of c.inventory.items) {
    // Arma de advertencia: basta con tenerla al alcance y estar sintonizado (también da ventaja a los aliados a 30 ft).
    if (it.srd?.startsWith("weapon-of-warning") && it.attuned) advantage.push({ label: it.name, source: "Objeto sintonizado; también a aliados a 30 ft" });
  }

  const onRoll: InitiativeSource[] = [];
  if (allFeats(c).includes("Alerta")) onRoll.push({ label: "Alerta", source: "Justo después de tirar, puedes intercambiar tu iniciativa con un aliado voluntario." });
  if (isSub(c, "bardo", "Colegio de la Danza", 6)) {
    onRoll.push({ label: "Pasos en tándem", source: "Gasta una inspiración bárdica: tú y los aliados a 30 ft sumáis el dado a la iniciativa." });
  }
  if (c.classId === "bardo" && c.level >= 18) onRoll.push({ label: "Inspiración superior", source: "Si te quedan menos de dos inspiraciones bárdicas, recuperas hasta tener dos." });
  if (c.classId === "barbaro" && c.level >= 15) onRoll.push({ label: "Furia persistente", source: "Puedes recuperar todos los usos de furia (una vez por descanso largo)." });
  if (c.classId === "monje" && c.level >= 2) onRoll.push({ label: "Metabolismo asombroso", source: "Puedes recuperar todos los puntos de enfoque y curarte (una vez por descanso largo)." });
  if (c.classId === "monje" && c.level >= 15) onRoll.push({ label: "Concentración perfecta", source: "Sin usar Metabolismo asombroso, si tienes 3 puntos o menos, recuperas hasta tener 4." });
  if (c.classId === "druida" && c.level >= 20) onRoll.push({ label: "Forma salvaje perenne", source: "Si no te quedan usos de Forma salvaje, recuperas uno." });
  if (isSub(c, "picaro", "Ladrón", 17)) onRoll.push({ label: "Reflejos de ladrón", source: "En la primera ronda tienes dos turnos: el segundo con tu iniciativa − 10." });

  return { bonus: parts.reduce((s, p) => s + p.value, 0), parts, advantage, onRoll };
}
