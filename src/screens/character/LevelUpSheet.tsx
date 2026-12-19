import { useState, type CSSProperties, type ReactNode } from "react";
import { BottomSheet } from "../../components/ui/BottomSheet";
import { Inline, RichText } from "../../components/RichText";
import { CLASS_OPTIONS, SUBCLASSES } from "../../data/origins";
import { FEAT_CATEGORIES } from "../../data/feats";
import { fmt } from "../../lib/calc";
import { useClassFeatures } from "../../lib/classFeatures";
import {
  applyLevelUp, autoChanges, bookOptions, cantripOptions, compose, decisions, expertiseOptions, featAbilityBoost, hitDie, hpAverage, hpBonus, hpGain, newBookSpells, skillOptions,
  improvementAt, improvementFeats, pending, prepareOptions, startLevelUp, undoLevelUp, type Decision, type ImprovementChoice, type LevelUpState,
} from "../../lib/levelUp";
import { lookupSpell, ord, togglePrepared } from "../../lib/spells";
import { useMediaQuery, WIDE } from "../../lib/useMediaQuery";
import { useStore } from "../../state/store";
import { ABILITIES, type AbilityKey, type Character, type SkillName } from "../../types/character";
import { SpellGrantsEditor } from "./SpellGrantsEditor";
import { ChipWithInfo } from "../../components/ui/Pickers";
import { useInfoSheet } from "../InfoSheets";

/**
 * Subir de nivel (propuesta aprobada, artefacto «Subir de nivel — propuesta»). En tablet, dos columnas: lo que cambia
 * solo a la izquierda y lo que hay que elegir a la derecha; en teléfono, una columna con lo automático plegado.
 * Los HP se eligen como promedio o anotando la tirada del jugador: la app muestra el dado y el bonus, no tira.
 */
export function LevelUpSheet({ onClose }: { onClose: () => void }) {
  const { active: before, update } = useStore();
  const wide = useMediaQuery(WIDE);
  const { features } = useClassFeatures();
  const [s, setS] = useState<LevelUpState>(() => startLevelUp(before));
  const [confirmUndo, setConfirmUndo] = useState(false);

  const undo = before.levelUndo && (
    <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
      <span className="hint" style={{ flex: 1 }}>¿Te equivocaste? Puedes volver a nivel {before.levelUndo.level} con lo que tenías.</span>
      <button className={`btn ${confirmUndo ? "primary" : ""}`} onClick={() => {
        if (!confirmUndo) return setConfirmUndo(true);
        update(undoLevelUp);
        onClose();
      }}>{confirmUndo ? `Sí, volver a nivel ${before.levelUndo.level}` : "Deshacer la subida"}</button>
    </div>
  );

  if (before.level >= 20) {
    return (
      <BottomSheet title="Subir de nivel" onClose={onClose} wide>
        <p className="hint" style={{ margin: 0 }}>{before.name} ya está en el nivel máximo.</p>
        {undo}
      </BottomSheet>
    );
  }

  const after = compose(before, s);
  const list = decisions(before, s);
  const missing = pending(before, s);
  const changes = autoChanges(before, s, features ?? []);
  const setDraft = (patch: Partial<Character>) => setS((x) => ({ ...x, draft: { ...x.draft, ...patch } }));
  const confirm = () => { update(() => applyLevelUp(before, s)); onClose(); };

  const auto = (
    <div className="tile levelup-changes">
      {changes.map((c, i) => (
        <div key={`${c.label}-${i}`} className={`levelup-change ${c.feature ? "feature" : ""}`}>
          <div className="row between" style={{ alignItems: "baseline" }}>
            <b><Inline text={c.label} /></b>
            <span className="num levelup-value">{c.from ? `${c.from} → ${c.to}` : c.to}</span>
          </div>
          {c.note && <span className="hint">{c.note}</span>}
        </div>
      ))}
    </div>
  );

  return (
    <BottomSheet title={`Subir a nivel ${after.level}`} onClose={onClose} wide>
      <div className="levelup">
        <div className="levelup-grid">
          <section className="levelup-col" aria-label="Se aplica solo">
            {wide ? (
              <>
                <div className="row between"><span className="label">Se aplica solo</span><span className="hint">{changes.length} cambios</span></div>
                {auto}
              </>
            ) : (
              <details className="levelup-details">
                <summary className="label">Se aplica solo · {changes.length} cambios</summary>
                {auto}
              </details>
            )}
            <span className="hint">Los recursos suben su máximo y ganas la diferencia; lo gastado sigue gastado.</span>
          </section>

          <section className="levelup-col" aria-label="Tus decisiones">
            <div className="row between">
              <span className="label">Tus decisiones</span>
              <span className="hint">{list.filter((d) => d.required && d.done).length} de {list.filter((d) => d.required).length} obligatorias</span>
            </div>
            {list.map((d) => (
              <DecisionCard key={d.id} d={d}>
                <DecisionBody d={d} before={before} after={after} s={s} setS={setS} setDraft={setDraft} />
              </DecisionCard>
            ))}
          </section>
        </div>
        {undo}
        <footer className="levelup-foot">
          <span className={missing.length ? "levelup-missing" : "hint"}>
            {missing.length ? `Falta elegir: ${missing.join(", ")}.` : "Todo listo."}
          </span>
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn primary" disabled={missing.length > 0} onClick={confirm}>Subir a nivel {after.level}</button>
        </footer>
      </div>
    </BottomSheet>
  );
}

function DecisionCard({ d, children }: { d: Decision; children: ReactNode }) {
  const status = !d.required ? "Opcional" : d.done ? "Hecho" : "Pendiente";
  return (
    <div className={`tile levelup-decision ${d.required ? "" : "optional"}`}>
      <div className="row between">
        <b>{d.label}</b>
        <span className={`prep-badge ${d.done ? "done" : ""}`}>{status}</span>
      </div>
      {children}
    </div>
  );
}

type Setter = (f: (x: LevelUpState) => LevelUpState) => void;

/** Botones de radio con el estilo de las opciones del editor. */
function Radios({ label, options, value, onChange, columns = 2 }: {
  label: string; options: { value: string; label: string }[]; value?: string; onChange: (v: string) => void; columns?: number;
}) {
  return (
    <div className="choice-grid" role="radiogroup" aria-label={label} style={{ "--cols": columns, "--cols-wide": columns } as CSSProperties}>
      {options.map((o) => <button key={o.value} role="radio" aria-checked={o.value === value} className="chip-filter" onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  );
}

/** Chips que se marcan hasta `max`; los de `locked` vienen marcados y no se tocan. Con `spells`, cada uno lleva su explicación. */
function PickChips({ label, options, picked, locked = [], max, onToggle, spells }: {
  label: string; options: { id: string; name: string }[]; picked: string[]; locked?: string[]; max: number; onToggle: (id: string) => void;
  spells?: boolean;
}) {
  const fresh = picked.filter((id) => !locked.includes(id));
  const info = useInfoSheet();
  return (
    <div className="spell-pick" role="group" aria-label={label}>
      {options.map((o) => {
        const lock = locked.includes(o.id);
        const on = lock || picked.includes(o.id);
        const text = <>{o.name}{lock ? " · ya lo tienes" : ""}</>;
        return spells
          ? <ChipWithInfo key={o.id} name={o.name} pressed={on} disabled={lock || (!on && fresh.length >= max)} onToggle={() => onToggle(o.id)} onInfo={() => info.showSpell(o.id)}>{text}</ChipWithInfo>
          : (
            <button key={o.id} className="chip-filter" aria-pressed={on} disabled={lock || (!on && fresh.length >= max)} onClick={() => onToggle(o.id)}>{text}</button>
          );
      })}
      {info.sheet}
    </div>
  );
}

function DecisionBody({ d, before, after, s, setS, setDraft }: {
  d: Decision; before: Character; after: Character; s: LevelUpState; setS: Setter; setDraft: (patch: Partial<Character>) => void;
}) {
  const known = s.draft.spells.known;
  const toggleKnown = (id: string) => setDraft({ spells: { ...s.draft.spells, known: known.includes(id) ? known.filter((x) => x !== id) : [...known, id], prepared: s.draft.spells.prepared.filter((x) => x !== id || !known.includes(id)) } });

  switch (d.id) {
    case "hp": {
      const die = hitDie(after);
      const bonus = hpBonus(after);
      const gain = hpGain(before, after, s.hp);
      const roll = s.hp?.mode === "roll" ? s.hp.roll : null;
      const badRoll = s.hp?.mode === "roll" && roll != null && gain == null;
      return (
        <>
          <div className="spell-pick" role="radiogroup" aria-label="Cómo subir los HP">
            <button role="radio" className="chip-filter" aria-checked={s.hp?.mode === "avg"} aria-pressed={s.hp?.mode === "avg"} onClick={() => setS((x) => ({ ...x, hp: { mode: "avg" } }))}>
              Promedio · {fmt(Math.max(1, hpAverage(after) + bonus))}
            </button>
            <button role="radio" className="chip-filter" aria-checked={s.hp?.mode === "roll"} aria-pressed={s.hp?.mode === "roll"} onClick={() => setS((x) => ({ ...x, hp: { mode: "roll", roll } }))}>
              Mi tirada · 1d{die} {fmt(bonus)}
            </button>
          </div>
          {s.hp?.mode === "roll" && (
            <label className="row levelup-roll">
              <span>Resultado del d{die}</span>
              <input className="field" type="number" inputMode="numeric" min={1} max={die} value={roll ?? ""} aria-invalid={badRoll}
                onChange={(e) => setS((x) => ({ ...x, hp: { mode: "roll", roll: e.target.value === "" ? null : Number(e.target.value) } }))} />
              <span className="hint" style={{ fontStyle: "normal" }}>{fmt(bonus)} =</span>
              <b className="num levelup-value">{gain == null ? "—" : fmt(gain)}</b>
            </label>
          )}
          <span className={badRoll ? "form-error" : "hint"}>
            {badRoll ? `El resultado debe estar entre 1 y ${die}.` : "Tira tu dado y anota el resultado, o toma el promedio. También suben tus HP actuales."}
          </span>
        </>
      );
    }
    case "subclase":
      return <Radios label="Subclase" options={SUBCLASSES[after.classId].map((x) => ({ value: x, label: x }))} value={s.draft.subclass} onChange={(v) => setDraft({ subclass: v })} />;
    case "opcionClase": {
      const co = CLASS_OPTIONS[after.classId]!;
      return (
        <>
          <Radios label={co.label} options={co.choices.map((x) => ({ value: x.name, label: x.name }))} value={s.draft.classOption} onChange={(v) => setDraft({ classOption: v })} />
          {s.draft.classOption && <span className="hint">{co.choices.find((x) => x.name === s.draft.classOption)?.text}</span>}
        </>
      );
    }
    case "mejora":
      return <ImprovementPicker before={before} s={s} setS={setS} />;
    case "origen":
      return <SpellGrantsEditor d={after} set={(patch) => setDraft(patch)} embedded />;
    case "trucos": {
      const mine = before.spells.known.filter((id) => lookupSpell(before, id)?.level === 0);
      return <PickChips spells label="Trucos nuevos" options={cantripOptions(after)} picked={known.filter((id) => lookupSpell(after, id)?.level === 0)} locked={mine} max={d.count ?? 1} onToggle={toggleKnown} />;
    }
    case "libro": {
      const opts = bookOptions(after).filter((x) => !before.spells.known.includes(x.id));
      // Primero los del nivel más alto: los recién desbloqueados.
      const levels = [...new Set(opts.map((x) => x.level))].sort((a, b) => b - a);
      return (
        <>
          <span className="hint">De mago, de nivel 1 a {Math.max(...levels)}. Puedes copiar más pagando su coste en la mesa.</span>
          {levels.map((l) => (
            <div key={l} className="spell-pick-group">
              <span className="label">{ord(l)} nivel</span>
              <PickChips spells label={`Conjuros de nivel ${l}`} options={opts.filter((x) => x.level === l)} picked={newBookSpells(before, after)} max={2}
                onToggle={toggleKnown} />
            </div>
          ))}
        </>
      );
    }
    case "habilidades": {
      const was = (name: string) => !!before.skills.find((x) => x.name === name)?.proficient;
      const picked = s.draft.skills.filter((x) => x.proficient && !was(x.name)).map((x) => x.name);
      const toggle = (name: SkillName) => {
        const on = picked.includes(name);
        // Quitar una recién elegida también quita la pericia que se le hubiera puesto ahora.
        const skills = s.draft.skills.some((x) => x.name === name)
          ? s.draft.skills.map((x) => (x.name === name ? { ...x, proficient: !on, expertise: on ? undefined : x.expertise } : x))
          : [...s.draft.skills, { name, proficient: true }];
        setDraft({ skills });
      };
      return (
        <>
          <PickChips label="Habilidades" options={skillOptions(before).map((n) => ({ id: n, name: n }))} picked={picked} max={d.count ?? 1} onToggle={(id) => toggle(id as SkillName)} />
          {s.improvement?.feat === "Hábil" && <span className="hint">Si prefieres herramientas, anótalas después en el editor.</span>}
        </>
      );
    }
    case "pericia": {
      const already = before.skills.filter((x) => x.expertise).map((x) => x.name);
      const picked = s.draft.skills.filter((x) => x.expertise && !already.includes(x.name)).map((x) => x.name);
      const toggle = (name: string) => setDraft({ skills: s.draft.skills.map((x) => (x.name === name ? { ...x, expertise: !x.expertise || undefined } : x)) });
      const opts = expertiseOptions(before, after);
      return opts.length
        ? <PickChips label="Pericia" options={opts.map((n: SkillName) => ({ id: n, name: n }))} picked={picked} max={d.count ?? 2} onToggle={toggle} />
        : <span className="hint">No tienes habilidades con competencia sin pericia: márcalas en el editor.</span>;
    }
    case "preparar": {
      const opts = prepareOptions(after).filter((x) => !before.spells.prepared.includes(x.id));
      return (
        <>
          <span className="hint">Puedes hacerlo ahora o después desde Conjuros › Preparar.</span>
          <PickChips spells label="Preparar" options={opts} picked={s.draft.spells.prepared.filter((id) => !before.spells.prepared.includes(id))} max={d.count ?? 1}
            onToggle={(id) => setS((x) => ({ ...x, draft: togglePrepared(x.draft, id) }))} />
        </>
      );
    }
  }
}

function ImprovementPicker({ before, s, setS }: { before: Character; s: LevelUpState; setS: Setter }) {
  const kind = improvementAt(s.draft.classId, s.draft.level)!;
  const imp: ImprovementChoice = s.improvement ?? { mode: "two", abilities: [] };
  const set = (next: ImprovementChoice) => setS((x) => ({ ...x, improvement: next }));
  const step = imp.mode === "two" ? 2 : 1;
  const max = imp.mode === "two" ? 1 : 2;
  const feats = improvementFeats(before, kind);
  const chosen = feats.find((f) => f.name === imp.feat);
  const info = useInfoSheet();
  const boost = imp.feat ? featAbilityBoost(imp.feat, before) : undefined;
  const toggleAbility = (a: AbilityKey) => {
    const cur = imp.abilities;
    set({ ...imp, abilities: cur.includes(a) ? cur.filter((x) => x !== a) : max === 1 ? [a] : cur.length < max ? [...cur, a] : cur });
  };

  return (
    <>
      <div className="seg-tabs three" role="tablist" aria-label="Tipo de mejora">
        {(["two", "split", "feat"] as const).map((m) => (
          <button key={m} role="tab" aria-selected={imp.mode === m} onClick={() => set({ mode: m, abilities: [] })}>
            {{ two: "+2 a una", split: "+1 a dos", feat: kind === "epic" ? "Otra dote o don" : "Otra dote" }[m]}
          </button>
        ))}
      </div>
      {imp.mode !== "feat" ? (
        <div className="choice-grid levelup-abilities" role="group" aria-label="Características" style={{ "--cols": 3, "--cols-wide": 6 } as CSSProperties}>
          {ABILITIES.map((a) => {
            const on = imp.abilities.includes(a);
            const base = before.abilities[a];
            return (
              <button key={a} className="chip-filter" aria-pressed={on} disabled={base >= 20 || (!on && imp.abilities.length >= max && max > 1)} onClick={() => toggleAbility(a)}
                aria-label={`${a} ${base}${on ? ` → ${Math.min(20, base + step)}` : ""}`}>
                <span className="label" style={{ color: "inherit" }}>{a}</span>
                <span className="num">{on ? Math.min(20, base + step) : base}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <>
          {FEAT_CATEGORIES.map((cat) => {
            const inCat = feats.filter((f) => f.category === cat.id);
            if (!inCat.length) return null;
            return (
              <div key={cat.id} className="spell-pick-group">
                <span className="label">{cat.label}</span>
                <div className="spell-pick" role="radiogroup" aria-label={cat.label}>
                  {inCat.map((f) => (
                    <ChipWithInfo key={f.name} role="radio" name={f.name} pressed={imp.feat === f.name} disabled={!f.available}
                      onToggle={() => set({ mode: "feat", abilities: [], feat: f.name })} onInfo={() => info.showFeat(f.name)}>{f.name}</ChipWithInfo>
                  ))}
                </div>
              </div>
            );
          })}
          {info.sheet}
          {chosen && (
            <div className="levelup-feat">
              {chosen.prereq && <span className="hint">Requisito: {chosen.prereq}</span>}
              <RichText text={chosen.text} className="feature-text" />
              {boost && (
                <Radios label="Característica que sube" columns={Math.min(boost.options.length, 3)} options={boost.options.map((a) => ({ value: a, label: `${a} ${before.abilities[a]} → ${Math.min(boost.max, before.abilities[a] + 1)}` }))}
                  value={imp.featAbility} onChange={(v) => set({ ...imp, featAbility: v as AbilityKey })} />
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}
