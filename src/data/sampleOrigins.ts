import type { ClassId, SkillName } from "../types/character";

/**
 * Origen de los personajes de ejemplo (trasfondo, dotes además de la del trasfondo e idiomas). Los humanos y los elfos
 * llevan también la habilidad de Hábil o de Sentidos agudos (una que ya tienen).
 */
export const SAMPLE_ORIGINS: Partial<Record<ClassId, { background: string; feats?: string[]; languages: string[]; speciesSkill?: SkillName }>> = {
  barbaro: { background: "Soldado", languages: ["Común", "Orco", "Gigante"] },
  bardo: { background: "Animador", languages: ["Común", "Mediano", "Élfico"] },
  clerigo: { background: "Acólito", languages: ["Común", "Enano", "Celestial"] },
  druida: { background: "Guía", languages: ["Común", "Élfico", "Druídico"], speciesSkill: "Percepción" },
  guerrero: { background: "Soldado", feats: ["Duro"], languages: ["Común", "Enano", "Orco"], speciesSkill: "Percepción" },
  monje: { background: "Ermitaño", feats: ["Alerta"], languages: ["Común", "Élfico", "Primordial"], speciesSkill: "Percepción" },
  paladin: { background: "Noble", languages: ["Común", "Élfico", "Celestial"] },
  explorador: { background: "Vagabundo", feats: ["Hábil"], languages: ["Común", "Silvano", "Goblin"], speciesSkill: "Naturaleza" },
  picaro: { background: "Criminal", languages: ["Común", "Infernal", "Jerga de ladrones"] },
  hechicero: { background: "Charlatán", languages: ["Común", "Infernal", "Dracónico"] },
  brujo: { background: "Sabio", feats: ["Afortunado"], languages: ["Común", "Abisal", "Dracónico"], speciesSkill: "Intimidación" },
  mago: { background: "Sabio", feats: ["Alerta"], languages: ["Común", "Élfico", "Dracónico"], speciesSkill: "Perspicacia" },
};
