import { Label, Tile } from "../components/ui/Primitives";
import { abilityCheckBonus, fmt, skillBonus, skillTraining, skillsFor, type SkillTraining } from "../lib/calc";
import { SKILL_NAMES, SKILLS, type AbilityKey, type Character } from "../types/character";

const MARK: Record<SkillTraining, { glyph: string; label: string }> = {
  none: { glyph: "○", label: "sin competencia" },
  half: { glyph: "◐", label: "Polivalencia (mitad de competencia)" },
  proficient: { glyph: "●", label: "competente" },
  expertise: { glyph: "◆", label: "pericia (doble competencia)" },
};

const Row = ({ name, bonus, training, muted, picked }: { name: string; bonus: number; training?: SkillTraining; muted?: boolean; picked?: boolean }) => (
  <div className={`row between skill-row ${picked ? "picked" : ""}`} style={{ color: muted ? "var(--muted)" : undefined }}>
    <span>
      {training && <span className="skill-mark" title={MARK[training].label} aria-label={MARK[training].label}>{MARK[training].glyph}</span>}
      {name}
    </span>
    <b>{fmt(bonus)}</b>
  </div>
);

/**
 * Panel de habilidades de la hoja.
 * Sin atributo seleccionado muestra las habilidades con competencia; al tocar un atributo
 * despliega todas las que usan ese atributo (más la prueba de característica a secas).
 */
export function SkillsPanel({ c, ability, onClear, all }: { c: Character; ability: AbilityKey | null; onClear: () => void; all?: boolean }) {
  if (all) return <AllSkills c={c} ability={ability} onClear={onClear} />;
  if (!ability) {
    const trained = SKILL_NAMES.filter((n) => ["proficient", "expertise"].includes(skillTraining(c, n)));
    return (
      <Tile>
        <Label>Habilidades</Label>
        {trained.map((n) => <Row key={n} name={n} bonus={skillBonus(c, n)} training={skillTraining(c, n)} />)}
        <span className="hint">Toca un atributo para ver todas sus habilidades</span>
      </Tile>
    );
  }

  const skills = skillsFor(ability);
  return (
    <Tile className="skills-open">
      <div className="row between">
        <Label>Habilidades · {ability}</Label>
        <button className="tile-close" onClick={onClear} aria-label="Cerrar habilidades del atributo">×</button>
      </div>
      <Row name={`Prueba de ${ability}`} bonus={abilityCheckBonus(c, ability)} muted />
      {skills.map((n) => <Row key={n} name={n} bonus={skillBonus(c, n)} training={skillTraining(c, n)} />)}
      {skills.length === 0 && <span className="hint">Ninguna habilidad usa {ability}</span>}
    </Tile>
  );
}

/**
 * Variante de tablet: hay espacio para las 18 habilidades a la vez (en columnas).
 * Tocar un atributo resalta sus habilidades y muestra su prueba de característica en la cabecera.
 */
function AllSkills({ c, ability, onClear }: { c: Character; ability: AbilityKey | null; onClear: () => void }) {
  return (
    <Tile className={ability ? "skills-open" : undefined}>
      <div className="row between">
        <Label>Habilidades{ability && ` · prueba de ${ability} ${fmt(abilityCheckBonus(c, ability))}`}</Label>
        {ability
          ? <button className="tile-close" onClick={onClear} aria-label="Quitar el resaltado del atributo">×</button>
          : <span className="hint">Toca un atributo para resaltar sus habilidades</span>}
      </div>
      <div className="skills-columns">
        {SKILL_NAMES.map((n) => <Row key={n} name={n} bonus={skillBonus(c, n)} training={skillTraining(c, n)} picked={SKILLS[n] === ability} />)}
      </div>
    </Tile>
  );
}
