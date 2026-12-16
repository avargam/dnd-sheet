import type { ClassId } from "../types/character";

/** Origen de los personajes de ejemplo (trasfondo, dotes además de la del trasfondo e idiomas). */
export const SAMPLE_ORIGINS: Partial<Record<ClassId, { background: string; feats?: string[]; languages: string[] }>> = {
  barbaro: { background: "Soldado", languages: ["Común", "Orco", "Gigante"] },
  bardo: { background: "Animador", languages: ["Común", "Mediano", "Élfico"] },
  clerigo: { background: "Acólito", languages: ["Común", "Enano", "Celestial"] },
  druida: { background: "Guía", languages: ["Común", "Élfico", "Druídico"] },
  guerrero: { background: "Soldado", feats: ["Duro"], languages: ["Común", "Enano", "Orco"] },
  monje: { background: "Ermitaño", feats: ["Alerta"], languages: ["Común", "Élfico", "Primordial"] },
  paladin: { background: "Noble", languages: ["Común", "Élfico", "Celestial"] },
  explorador: { background: "Vagabundo", feats: ["Hábil"], languages: ["Común", "Silvano", "Goblin"] },
  picaro: { background: "Criminal", languages: ["Común", "Infernal", "Jerga de ladrones"] },
  hechicero: { background: "Charlatán", languages: ["Común", "Infernal", "Dracónico"] },
  brujo: { background: "Sabio", feats: ["Afortunado"], languages: ["Común", "Abisal", "Dracónico"] },
  mago: { background: "Sabio", feats: ["Alerta"], languages: ["Común", "Élfico", "Dracónico"] },
};
