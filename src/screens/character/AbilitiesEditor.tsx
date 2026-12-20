import type { CSSProperties } from "react";
import { Label, Tile } from "../../components/ui/Primitives";
import { Stepper } from "../../components/ui/Controls";
import { CLASSES } from "../../data/classes";
import { backgroundOf } from "../../data/origins";
import {
  POINT_BUDGET, backgroundBoostValid, baseScores, boostParts, boostTotal, featBoostChoice, featBoostSlots, fitsPointBuy, isStandardArray,
  pointsSpent, setBoost, setFeatBoost, splitOf, stepBase, withBase, type BaseMethod, type Boost,
} from "../../lib/abilities";
import { abilityMod, fmt } from "../../lib/calc";
import { standardAbilities } from "../../lib/character";
import { ABILITIES, type AbilityKey, type Character } from "../../types/character";

const METHODS: { id: BaseMethod; label: string; hint: string }[] = [
  { id: "standard", label: "Matriz estándar", hint: "15, 14, 13, 12, 10 y 8: con − y + intercambias el valor con la que tenga el siguiente." },
  { id: "pointbuy", label: "Compra por puntos", hint: "Todas empiezan en 8 y llegan hasta 15. Subir a 14 y a 15 cuesta 2 puntos." },
  { id: "free", label: "Libre", hint: "Escribe tus tiradas o las puntuaciones que ya tengas." },
];

/** Botones de una sola elección (características). */
function AbilityChips({ label, options, value, onChange, disabled }: {
  label: string; options: AbilityKey[]; value?: AbilityKey; onChange: (a: AbilityKey) => void; disabled?: (a: AbilityKey) => boolean;
}) {
  return (
    <div className="boost-row">
      <span className="boost-row-label">{label}</span>
      <div className="choice-grid" role="radiogroup" aria-label={label} style={{ "--cols": options.length, "--cols-wide": options.length } as CSSProperties}>
        {options.map((a) => (
          <button key={a} role="radio" className="chip-filter" aria-checked={value === a} disabled={disabled?.(a)} onClick={() => onChange(a)}>{a}</button>
        ))}
      </div>
    </div>
  );
}

/**
 * Atributos del editor: la puntuación base según el método (al crear), y los aumentos del trasfondo y de las dotes,
 * que se suman solos. Cada atributo muestra su desglose. `declared`: aumentos que ya estaban sumados a mano en un
 * personaje guardado (al elegirlos solo se anotan).
 */
export function AbilitiesEditor({ d, set, isNew, method, onMethod, onTouch, declared, legacyBackground }: {
  d: Character; set: (patch: Partial<Character>) => void; isNew: boolean;
  method: BaseMethod; onMethod: (m: BaseMethod) => void; onTouch: () => void; declared: string[];
  /** Trasfondo anterior cuyo aumento estaba sumado a mano (no se puede quitar solo). */
  legacyBackground?: string;
}) {
  const base = baseScores(d);
  const bg = backgroundOf(d.background);
  const bgBoost = d.abilityBoosts?.background;
  const step = (a: AbilityKey, s: number) => {
    const next = stepBase(base, a, s, method, boostTotal(d, a));
    if (!next) return;
    onTouch();
    set({ abilities: withBase(d, next) });
  };
  const changeMethod = (m: BaseMethod) => {
    // Lo que no cabe en el método nuevo vuelve a la matriz estándar repartida según la clase (cuesta justo 27 puntos).
    const fits = m === "free" || (m === "standard" ? isStandardArray(base) : ABILITIES.every((a) => base[a] >= 8 && base[a] <= 15) && fitsPointBuy(base));
    onMethod(m);
    if (!fits) set({ abilities: withBase(d, standardAbilities(d.classId)) });
  };
  const declare = (key: string) => declared.includes(key);
  // Lo ya sumado a mano solo se describe: cambiar el reparto mueve la base, no la puntuación final.
  const setBg = (b: Boost) => set(setBoost(d, "background", b, { declare: declare("background") }));

  // Reparto del trasfondo: +2 a una y +1 a otra, o +1 a las tres.
  const split = bgBoost ? splitOf(bgBoost) : "2-1";
  const plus = (n: number) => Object.keys(bgBoost ?? {}).find((a) => bgBoost![a as AbilityKey] === n) as AbilityKey | undefined;
  const pickTwo = (a: AbilityKey) => {
    const one = plus(1) !== a ? plus(1) : bg!.abilities.find((x) => x !== a);
    setBg({ [a]: 2, ...(one ? { [one]: 1 } : {}) });
  };
  const pickOne = (a: AbilityKey) => setBg({ ...(plus(2) && plus(2) !== a ? { [plus(2)!]: 2 } : {}), [a]: 1 });

  return (
    <Tile>
      <Label>Atributos</Label>
      {isNew && (
        <>
          <div className="seg-tabs three" role="tablist" aria-label="Cómo se generan los atributos">
            {METHODS.map((m) => <button key={m.id} role="tab" aria-selected={method === m.id} onClick={() => changeMethod(m.id)}>{m.label}</button>)}
          </div>
          <span className="hint">
            {METHODS.find((m) => m.id === method)!.hint}
            {method === "pointbuy" && <> <b className={pointsSpent(base) < POINT_BUDGET ? "pending" : undefined}>{pointsSpent(base)} de {POINT_BUDGET} puntos.</b></>}
          </span>
        </>
      )}
      <div className="ability-grid">
        {ABILITIES.map((a) => {
          const parts = boostParts(d, a);
          const canDown = !!stepBase(base, a, -1, method, boostTotal(d, a));
          const canUp = !!stepBase(base, a, 1, method, boostTotal(d, a));
          return (
            <div key={a} className={`ability-edit ${a === CLASSES[d.classId].highlight ? "key" : ""}`}>
              <span className="ability-edit-name"><b>{a}</b> <span className="digits">{fmt(abilityMod(d.abilities[a]))}</span></span>
              <Stepper value={d.abilities[a]} min={canDown ? -Infinity : d.abilities[a]} max={canUp ? Infinity : d.abilities[a]} label={a} onStep={(s) => step(a, s)} />
              <small className="hint ability-parts">{parts.length ? `${base[a]} base ${parts.map((p) => `+${p.amount} ${p.label}`).join(" ")}` : " "}</small>
            </div>
          );
        })}
      </div>

      {bg && (
        <div className="field-wrap boost-group">
          <div className="row between">
            <span className="heading">Trasfondo<span className="label-value">{bg.name}</span></span>
            <span className={`hint ${backgroundBoostValid(bg, bgBoost) || declare("background") ? "" : "pending"}`}>{bg.abilities.join(", ")}</span>
          </div>
          <div className="seg-tabs" role="tablist" aria-label="Reparto del trasfondo">
            <button role="tab" aria-selected={split === "2-1"} onClick={() => split !== "2-1" && setBg({ [bg.abilities[0]]: 2, [bg.abilities[1]]: 1 })}>+2 y +1</button>
            <button role="tab" aria-selected={split === "1-1-1"} onClick={() => split !== "1-1-1" && setBg(Object.fromEntries(bg.abilities.map((a) => [a, 1])))}>+1 a las tres</button>
          </div>
          {split === "2-1" && (
            <>
              <AbilityChips label="+2" options={bg.abilities} value={plus(2)} onChange={pickTwo} />
              <AbilityChips label="+1" options={bg.abilities} value={plus(1)} onChange={pickOne} disabled={(a) => a === plus(2)} />
            </>
          )}
          <span className="hint">
            {declare("background")
              ? "Tus atributos guardados ya incluyen este aumento: indica cómo lo repartiste para verlo desglosado (no se vuelve a sumar)."
              : "Se suma solo (máximo 20). Cambiar de trasfondo lo quita y aplica el del nuevo."}
          </span>
          {legacyBackground && <span className="hint pending">El aumento de {legacyBackground} estaba sumado a mano: réstalo con − si hace falta.</span>}
        </div>
      )}

      {featBoostSlots(d).map((slot) => {
        const chosen = featBoostChoice(d, slot);
        // Resiliente: solo características cuya salvación no tengas (o la que ya eligió).
        const options = slot.feat === "Resiliente" ? slot.options.filter((a) => a === chosen || !d.saveProficiencies.includes(a)) : slot.options;
        return (
          <div key={slot.key} className="field-wrap boost-group">
            <div className="row between">
              <span className="heading">Dote<span className="label-value">{slot.feat}</span></span>
              <span className={`hint ${chosen || declare(slot.key) ? "" : "pending"}`}>+1{chosen ? ` a ${chosen}` : ": elige"}</span>
            </div>
            <AbilityChips label="+1" options={options} value={chosen} onChange={(a) => set(setFeatBoost(d, slot, a, { declare: declare(slot.key) }))} />
            {declare(slot.key) && <span className="hint">Ya estaba sumado en tus atributos: al elegirlo solo se anota.</span>}
            {slot.feat === "Resiliente" && <span className="hint">También da competencia en esa salvación.</span>}
          </div>
        );
      })}
    </Tile>
  );
}
