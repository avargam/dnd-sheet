import type { Character, ClassId } from "../types/character";

type SpellBook = Character["spells"];
const book = (cantrips: string[], prepared: string[], unprepared: string[] = []): SpellBook => ({
  known: [...cantrips, ...prepared, ...unprepared],
  prepared,
});

/** Conjuros de los personajes de ejemplo (nivel 5). Los trucos siempre están disponibles; `prepared` lista solo los de nivel 1+. */
export const SAMPLE_SPELLS: Partial<Record<ClassId, SpellBook>> = {
  bardo: book(["burla-cruel", "mano-mago"], ["palabra-curativa", "susurros-disonantes", "fuego-feerico", "inmovilizar-persona", "romper", "patron-hipnotico"]),
  clerigo: book(["llama-sagrada", "luz"], ["bendecir", "curar-heridas", "escudo-fe", "saeta-guia", "arma-espiritual", "ayuda", "espiritus-guardianes"]),
  druida: book(["latigo-espinas", "crear-llama"], ["enmaranar", "curar-heridas", "fuego-feerico", "onda-atronadora", "rayo-luna"], ["nube-niebla"]),
  paladin: book([], ["castigo-divino", "bendecir", "curar-heridas", "escudo-fe", "ayuda"]),
  explorador: book([], ["marca-cazador", "curar-heridas", "enmaranar", "nube-niebla"]),
  hechicero: book(["rayo-fuego", "mano-mago", "luz"], ["escudo", "manos-ardientes", "proyectil-magico", "paso-brumoso", "rayo-abrasador", "bola-fuego"]),
  brujo: book(["descarga-sobrenatural", "mano-mago"], ["maleficio", "paso-brumoso", "inmovilizar-persona", "contrahechizo"]),
  mago: book(
    ["rayo-fuego", "mano-mago", "luz"],
    ["armadura-mago", "escudo", "manos-ardientes", "proyectil-magico", "paso-brumoso", "telarana", "bola-fuego", "contrahechizo"],
    ["detectar-magia", "onda-atronadora", "rayo-abrasador", "relampago"],
  ),
};

export const emptySpells = (): SpellBook => ({ known: [], prepared: [] });
