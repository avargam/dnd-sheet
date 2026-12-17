/**
 * Simulación: sube cada clase (con cada subclase) de 1 a 20 resolviendo las decisiones como lo haría la pantalla,
 * y revisa que nunca se quede trabada y que los números cuadren en cada nivel.
 */
import { describe, expect, it } from "vitest";
import { CLASS_OPTIONS, SUBCLASSES } from "../data/origins";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { migrateCharacter } from "../state/migrate";
import type { AbilityKey, Character, ClassId } from "../types/character";
import { SKILL_NAMES } from "../types/character";
import { applyEdit, newCharacter } from "./character";
import { proficiencyBonus } from "./calc";
import { pickOptions, picked, spellGrants } from "./grants";
import {
  applyLevelUp, autoChanges, bookOptions, cantripOptions, compose, decisions, expertiseOptions, featAbilityBoost, hitDie, hpGain,
  improvementAt, improvementFeats, newBookSpells, pending, startLevelUp, undoLevelUp,
  type HpChoice, type ImprovementChoice, type LevelUpState,
} from "./levelUp";

const CLASSES = Object.keys(SUBCLASSES) as ClassId[];
const ABILITIES: AbilityKey[] = ["STR", "DEX", "CON", "INT", "WIS", "CHA"];

type Strategy = { subclass: string; mejora: "two" | "split" | "feat"; hp: (lvl: number, die: number) => HpChoice };

/** Personaje de nivel 1 listo para jugar: con competencias en habilidades y la opción de clase de nivel 1 elegida. */
function fresh(classId: ClassId, patch: Partial<Character> = {}): Character {
  const c = newCharacter(classId);
  const co = CLASS_OPTIONS[classId];
  return applyEdit(c, {
    ...c, name: `Prueba ${classId}`,
    skills: SKILL_NAMES.slice(0, 5).map((name) => ({ name, proficient: true, expertise: false })) as Character["skills"],
    classOption: co && co.level <= 1 ? co.choices[0].name : c.classOption,
    ...patch,
  });
}

const firstNew = (ids: string[], have: string[], n: number) => ids.filter((id) => !have.includes(id)).slice(0, n);

/** Resuelve todo lo obligatorio (y llena lo de preparar) como lo haría el jugador en la pantalla. */
function resolve(before: Character, st: Strategy): LevelUpState {
  let s = startLevelUp(before);
  const setDraft = (patch: Partial<Character>) => { s = { ...s, draft: { ...s.draft, ...patch } }; };
  const lvl = s.draft.level;
  for (let guard = 0; guard < 12; guard++) {
    const open = decisions(before, s).filter((d) => !d.done && (d.required || d.id === "origen"));
    if (!open.length) break;
    const d = open[0];
    const after = compose(before, s);
    const known = s.draft.spells.known;
    const where = `${before.classId}/${st.subclass} ${before.level}→${lvl}, ${d.id}`;
    switch (d.id) {
      case "hp": s = { ...s, hp: st.hp(lvl, hitDie(after)) }; break;
      case "subclase": setDraft({ subclass: st.subclass }); break;
      case "opcionClase": setDraft({ classOption: CLASS_OPTIONS[after.classId]!.choices[CLASS_OPTIONS[after.classId]!.choices.length - 1].name }); break;
      case "mejora": s = { ...s, improvement: pickImprovement(before, st, improvementAt(after.classId, lvl)!) }; break;
      case "trucos": {
        const opts = firstNew(cantripOptions(after).map((x) => x.id), known, d.count!);
        expect(opts.length, `${where}: no quedan trucos para elegir`).toBe(d.count);
        setDraft({ spells: { ...s.draft.spells, known: [...known, ...opts] } });
        break;
      }
      case "libro": {
        const need = 2 - newBookSpells(before, after).length;
        const opts = firstNew(bookOptions(after).map((x) => x.id).reverse(), known, need);
        expect(opts.length, `${where}: no quedan conjuros para el libro`).toBe(need);
        setDraft({ spells: { ...s.draft.spells, known: [...known, ...opts] } });
        break;
      }
      case "pericia": {
        const opts = expertiseOptions(before, after).slice(0, d.count!);
        expect(opts.length, `${where}: no hay habilidades para pericia`).toBe(d.count);
        setDraft({ skills: s.draft.skills.map((k) => (opts.includes(k.name) ? { ...k, expertise: true } : k)) });
        break;
      }
      case "origen": {
        const picks = { ...(s.draft.spells.picks ?? {}) };
        for (const g of spellGrants(after)) {
          for (const p of g.picks) {
            const have = picked(after, p);
            if (have.length >= p.count) continue;
            const add = firstNew(pickOptions(p).map((x) => x.id), have, p.count - have.length);
            expect(add.length, `${where}: faltan opciones para «${p.label}»`).toBe(p.count - have.length);
            picks[p.key] = [...have, ...add];
          }
        }
        setDraft({ spells: { ...s.draft.spells, picks } });
        break;
      }
      default: throw new Error(`${where}: decisión sin resolver`);
    }
  }
  return s;
}

function pickImprovement(before: Character, st: Strategy, kind: "asi" | "epic"): ImprovementChoice {
  // La característica principal suele estar ya en 20 a niveles altos: así se prueba el tope.
  const top = ABILITIES.reduce((a, b) => (before.abilities[b] > before.abilities[a] ? b : a));
  if (kind === "asi" && st.mejora === "two") return { mode: "two", abilities: [top] };
  if (kind === "asi" && st.mejora === "split") return { mode: "split", abilities: [top, "CON"] };
  const feats = improvementFeats(before, kind).filter((f) => f.available && (kind === "asi" || f.category === "epica"));
  expect(feats.length, `${before.classId} ${before.level}: no hay dotes disponibles`).toBeGreaterThan(0);
  // Rota entre las dotes disponibles para cubrir muchas.
  const feat = feats[(before.level * 7 + before.classId.length) % feats.length];
  const boost = featAbilityBoost(feat.name, before);
  return { mode: "feat", abilities: [], feat: feat.name, featAbility: boost?.options[0] };
}

/** Sube un nivel con todas las comprobaciones; devuelve el personaje nuevo. */
function step(before: Character, st: Strategy): Character {
  const s = resolve(before, st);
  const where = `${before.classId}/${st.subclass} ${before.level}→${before.level + 1}`;
  expect(pending(before, s), where).toEqual([]);

  const ids = decisions(before, s).map((d) => d.id);
  expect(new Set(ids).size, `${where}: decisiones repetidas ${ids}`).toBe(ids.length);

  const after = compose(before, s);
  const gain = hpGain(before, after, s.hp)!;
  expect(gain, where).toBeGreaterThanOrEqual(1);

  const changes = autoChanges(before, s, []);
  for (const c of changes) expect(`${c.label} ${c.from} ${c.to} ${c.note ?? ""}`, where).not.toMatch(/NaN|undefined|null|Infinity/);
  expect(changes.find((c) => c.label === "Nivel")?.to ?? String(before.level + 1), where).toContain(String(before.level + 1));

  const up = applyLevelUp(before, s);
  expect(up.level, where).toBe(before.level + 1);
  expect(up.hp.max, where).toBe(before.hp.max + gain);
  expect(up.hp.current, where).toBe(Math.min(up.hp.max, before.hp.current + gain));
  expect(proficiencyBonus(up.level), where).toBe(Math.ceil(up.level / 4) + 1);
  for (const a of ABILITIES) {
    expect(up.abilities[a], `${where}: ${a}`).toBeGreaterThanOrEqual(before.abilities[a]);
    expect(up.abilities[a], `${where}: ${a}`).toBeLessThanOrEqual(Math.max(before.abilities[a], improvementAt(up.classId, up.level) === "epic" ? 30 : 20));
  }
  for (const [k, r] of Object.entries(up.resources)) {
    expect(Number.isFinite(r.max) && r.max >= 0, `${where}: recurso ${k} max=${r.max}`).toBe(true);
    expect(r.current >= 0 && r.current <= r.max, `${where}: recurso ${k} ${r.current}/${r.max}`).toBe(true);
  }
  expect(new Set(up.spells.known).size, `${where}: conjuros repetidos`).toBe(up.spells.known.length);
  if (up.level >= 3) expect(up.subclass, where).toBe(st.subclass);

  // Deshacer deja todo como estaba (lo que toca el asistente) y se puede volver a subir igual.
  const back = undoLevelUp(up);
  expect(back.level, where).toBe(before.level);
  expect(back.hp.max, where).toBe(before.hp.max);
  expect(back.abilities, where).toEqual(before.abilities);
  expect(back.feats, where).toEqual(before.feats);
  expect(back.saveProficiencies, where).toEqual(before.saveProficiencies);
  expect(back.spells, where).toEqual(before.spells);
  expect(back.skills, where).toEqual(before.skills);
  expect(back.subclass, where).toBe(before.subclass);
  expect(back.levelUndo, where).toBeUndefined();
  expect(applyLevelUp(back, s).hp.max, where).toBe(up.hp.max);
  return up;
}

const STRATS = (classId: ClassId): Strategy[] =>
  SUBCLASSES[classId].map((subclass, i) => ({
    subclass,
    mejora: (["two", "split", "feat"] as const)[i % 3],
    // Mezcla promedio, tirada máxima y tirada de 1.
    hp: (lvl, die) => (lvl % 3 === 0 ? { mode: "avg" } : { mode: "roll", roll: lvl % 3 === 1 ? die : 1 }),
  }));

describe("subir de nivel: simulación 1 → 20", () => {
  for (const classId of CLASSES) {
    for (const st of STRATS(classId)) {
      it(`${classId} · ${st.subclass} (${st.mejora})`, () => {
        let c = fresh(classId);
        while (c.level < 20) c = step(c, st);
        expect(c.level).toBe(20);
      });
    }
  }

  it("enano con CON 8: la CON negativa nunca deja ganar menos de 1 HP", () => {
    let c = fresh("mago", { species: "Enano", abilities: { STR: 8, DEX: 14, CON: 3, INT: 15, WIS: 12, CHA: 10 } });
    const st: Strategy = { subclass: SUBCLASSES.mago[0], mejora: "two", hp: () => ({ mode: "roll", roll: 1 }) };
    while (c.level < 20) c = step(c, st);
  });

  it("dotes del 19 en adelante: el don épico deja elegir cualquier característica", () => {
    const c = fresh("guerrero", { level: 18 });
    for (const f of improvementFeats(c, "epic").filter((x) => x.category === "epica")) {
      const boost = featAbilityBoost(f.name, c);
      if (boost) expect(boost.options.length, f.name).toBeGreaterThan(0);
    }
    expect(featAbilityBoost("Don de destreza en combate")).toEqual({ options: ABILITIES, max: 30 });
  });

  it("Resiliente: solo características sin salvación, y da la competencia (y deshacer la quita)", () => {
    const c = fresh("mago", { level: 3 }); // salvaciones de INT y WIS
    expect(featAbilityBoost("Resiliente", c)?.options).toEqual(["STR", "DEX", "CON", "CHA"]);
    const s = { ...startLevelUp(c), hp: { mode: "avg" } as HpChoice, improvement: { mode: "feat", abilities: [], feat: "Resiliente", featAbility: "CON" } as ImprovementChoice };
    expect(pending(c, s)).not.toContain("mejora de característica o dote");
    const up = applyLevelUp(c, s);
    expect(up.saveProficiencies).toContain("CON");
    expect(undoLevelUp(up).saveProficiencies).toEqual(c.saveProficiencies);
  });

  it("Iniciado en la magia se repite con otra lista y pide sus propios conjuros", () => {
    const c = fresh("guerrero", { level: 3, subclass: SUBCLASSES.guerrero[0], feats: ["Iniciado en la magia (Mago)"],
      spells: { ...newCharacter("guerrero").spells, picks: { "dote:Iniciado en la magia (Mago):trucos": ["luz", "mano-mago"], "dote:Iniciado en la magia (Mago):nivel1": ["escudo"] } } });
    const opts = improvementFeats(c, "asi").filter((f) => f.name.startsWith("Iniciado"));
    expect(opts.map((f) => `${f.name}:${f.available}`)).toEqual(["Iniciado en la magia (Clérigo):true", "Iniciado en la magia (Druida):true", "Iniciado en la magia (Mago):false"]);
    const s = { ...startLevelUp(c), hp: { mode: "avg" } as HpChoice, improvement: { mode: "feat", abilities: [], feat: "Iniciado en la magia (Clérigo)" } as ImprovementChoice };
    expect(decisions(c, s).find((d) => d.id === "origen")?.required).toBe(true);
    const up = step(c, { subclass: SUBCLASSES.guerrero[0], mejora: "feat", hp: () => ({ mode: "avg" }) });
    expect(up.level).toBe(4);
  });

  it("Lanzador de rituales: cuando sube el PB pide un ritual más", () => {
    const c = fresh("guerrero", { level: 4, subclass: SUBCLASSES.guerrero[0], feats: ["Lanzador de rituales"] });
    const g = spellGrants(c).find((x) => x.source === "Lanzador de rituales")!;
    const filled = applyEdit(c, { ...c, spells: { ...c.spells, picks: { [g.picks[0].key]: pickOptions(g.picks[0]).slice(0, 2).map((x) => x.id) } } });
    const s = { ...startLevelUp(filled), hp: { mode: "avg" } as HpChoice };
    expect(decisions(filled, s).find((d) => d.id === "origen")?.required).toBe(true);
    expect(step(filled, { subclass: SUBCLASSES.guerrero[0], mejora: "two", hp: () => ({ mode: "avg" }) }).level).toBe(5);
  });

  for (const sample of SAMPLE_CHARACTERS) {
    it(`personaje de ejemplo: ${sample.classId} desde nivel ${sample.level}`, () => {
      let c = migrateCharacter(structuredClone(sample));
      const st: Strategy = { subclass: c.subclass || SUBCLASSES[c.classId][0], mejora: "feat", hp: () => ({ mode: "avg" }) };
      while (c.level < 20) c = step(c, st);
    });
  }
});
