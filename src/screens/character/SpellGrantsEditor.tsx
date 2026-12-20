import { Label, Tile } from "../../components/ui/Primitives";
import { ChipWithInfo } from "../../components/ui/Pickers";
import { useInfoSheet } from "../InfoSheets";
import { SPELLS_BY_ID } from "../../data/spells";
import { pickOptions, picked, spellGrants, type SpellPick } from "../../lib/grants";
import type { Character } from "../../types/character";

/**
 * Conjuros de la especie, las dotes y la opción de clase (lib/grants.ts): los fijos se muestran y los que hay que elegir
 * se marcan aquí, hasta su número. Quedan siempre preparados (los trucos, siempre sabidos) y no cuentan para la clase.
 */
export function SpellGrantsEditor({ d, set, embedded }: {
  d: Character; set: (patch: Partial<Character>) => void;
  /** Dentro de otra tarjeta que ya lleva el título (Subir de nivel). */
  embedded?: boolean;
}) {
  const grants = spellGrants(d);
  const info = useInfoSheet();
  if (!grants.length) return null;

  /** Dónde más lo tiene (sus conjuros de clase, lo fijo u otra elección), para no elegirlo dos veces. */
  const elsewhere = (key: string, id: string): string | undefined => {
    if (d.spells.known.includes(id)) return "de clase";
    for (const g of grants) {
      if (g.fixed.includes(id)) return g.source;
      for (const p of g.picks) if (p.key !== key && picked(d, p).includes(id)) return g.source;
    }
    return undefined;
  };

  const toggle = (p: SpellPick, id: string) => {
    const cur = picked(d, p);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < p.count ? [...cur, id] : p.count === 1 ? [id] : cur;
    set({ spells: { ...d.spells, picks: { ...d.spells.picks, [p.key]: next } } });
  };

  return (
    <Tile>
      {!embedded && <Label>Conjuros de tu origen</Label>}
      <span className="hint">Por tu especie, tus dotes o tu clase. Quedan siempre preparados y no cuentan para tus trucos ni tus preparados de clase.</span>
      {grants.map((g) => (
        <div key={g.source} className="spell-pick-group">
          <span className="label">
            {g.source}
            {g.free && <span className="hint">. Los de nivel 1+, {g.free === "pb" ? "tantas veces como tu PB" : "una vez"} por descanso largo sin <i>slot</i></span>}
          </span>
          {g.fixed.length > 0 && (
            <div className="spell-pick">
              {g.fixed.map((id) => (
                <ChipWithInfo key={id} name={SPELLS_BY_ID[id]?.name ?? id} pressed disabled onToggle={() => {}} onInfo={() => info.showSpell(id)}>{SPELLS_BY_ID[id]?.name ?? id}</ChipWithInfo>
              ))}
            </div>
          )}
          {g.picks.map((p) => {
            const cur = picked(d, p);
            return (
              <div key={p.key} className="field-wrap">
                <span className="hint">{p.label}: <b className="digits">{cur.length}</b> de {p.count}</span>
                <div className="spell-pick" role="group" aria-label={`${g.source}: ${p.label}`}>
                  {pickOptions(p).map((s) => {
                    const on = cur.includes(s.id);
                    const other = on ? undefined : elsewhere(p.key, s.id);
                    return (
                      <ChipWithInfo key={s.id} name={s.name} pressed={on} disabled={!!other || (!on && cur.length >= p.count && p.count > 1)}
                        onToggle={() => toggle(p, s.id)} onInfo={() => info.showSpell(s.id)}>{s.name}{other ? ` (ya lo tienes por ${other})` : ""}</ChipWithInfo>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ))}
      {info.sheet}
    </Tile>
  );
}
