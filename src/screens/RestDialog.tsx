import { useState } from "react";
import { Inline } from "../components/RichText";
import { BottomSheet } from "../components/ui/BottomSheet";
import { Stepper } from "../components/ui/Controls";
import { Label, Tile } from "../components/ui/Primitives";
import { abilityMod, fmt } from "../lib/calc";
import { changeHp } from "../lib/hp";
import { rollRecharges } from "../lib/items";
import { HIT_DIE } from "../lib/resources";
import { inspirationTrait, longRest, restPreview, shortRest, spendHitDie, type RestKind } from "../lib/rest";
import { useHoldRepeat } from "../lib/useHoldRepeat";
import { useStore } from "../state/store";
import { lookupSpell } from "../lib/spells";
import { Icon } from "../components/ui/Icon";

const TITLES: Record<RestKind, string> = { short: "Descanso corto", long: "Descanso largo" };
const NOTES: Record<RestKind, string> = {
  short: "1 hora. Puedes gastar dados de golpe para curarte: tíralos y suma el resultado a tus HP.",
  long: "8 horas; solo uno cada 24 horas. Recuperas todos los HP, los dados de golpe y los recursos.",
};

/** Confirma un descanso mostrando qué se recupera. En el corto permite gastar dados de golpe. */
export function RestDialog({ kind, onClose }: { kind: RestKind; onClose: () => void }) {
  const { active: c, update } = useStore();
  const changes = restPreview(c, kind);
  // Ingenioso (humano): Inspiración heroica al terminar el descanso largo, si no la tiene ya.
  const inspiration = kind === "long" && !c.heroicInspiration ? inspirationTrait(c) : undefined;
  const hd = c.resources.dadosGolpe;
  const con = abilityMod(c.abilities.CON);
  const hpDown = useHoldRepeat(() => update((x) => changeHp(x, -1)));
  const hpUp = useHoldRepeat(() => update((x) => changeHp(x, 1)));

  // Objetos que recuperan cargas tirando dados: el jugador tira y anota cuántas recupera.
  const rolls = rollRecharges(c.inventory, kind);
  const [rolled, setRolled] = useState<Record<string, number>>({});

  const rest = () => {
    update((x) => (kind === "short" ? shortRest(x, rolled) : longRest(x, rolled)));
    onClose();
  };

  return (
    <BottomSheet title={TITLES[kind]} onClose={onClose}>
      <p className="intro">{NOTES[kind]}</p>

      {kind === "short" && hd && (
        <Tile>
          <div className="row between">
            <Label>Dados de golpe</Label>
            <span className="meta-strong">{hd.current} / {hd.max} · d{HIT_DIE[c.classId]} {fmt(con)}</span>
          </div>
          <div className="row between">
            <span className="num fig">{c.hp.current}<span className="unit"> / {c.hp.max} HP</span></span>
            <span className="row gap-3">
              <button className="btn icon" {...hpDown} aria-label="Quitar 1 HP"><Icon name="minus" size={18} /></button>
              <button className="btn icon" {...hpUp} aria-label="Sumar 1 HP"><Icon name="plus" size={18} /></button>
            </span>
          </div>
          <button className="btn" disabled={hd.current === 0 || c.hp.current === c.hp.max} onClick={() => update(spendHitDie)}>Gastar un dado de golpe</button>
          <span className="hint">Por cada dado: tira 1d{HIT_DIE[c.classId]} {fmt(con)} y suma el resultado con +.</span>
        </Tile>
      )}

      <Tile>
        <Label>Se recupera</Label>
        {changes.length === 0 && !inspiration && <span className="hint">Nada: ya está todo al máximo.</span>}
        {changes.map((ch) => (
          <div key={ch.key} className="row between list-line">
            <span><Inline text={ch.label} /></span>
            <span><span className="muted">{ch.from} → </span><b>{ch.to}</b><span className="muted"> / {ch.max}</span></span>
          </div>
        ))}
        {inspiration && (
          <div className="row between list-line">
            <span>Inspiración heroica <span className="muted">({inspiration})</span></span>
            <span><span className="muted">No → </span><b>Sí</b></span>
          </div>
        )}
      </Tile>

      {kind === "long" && c.concentration && (
        <span className="hint" role="status">Termina tu concentración en {lookupSpell(c, c.concentration)?.name ?? "el conjuro"}.</span>
      )}

      {rolls.length > 0 && (
        <Tile>
          <Label>Cargas de objetos</Label>
          <span className="hint">Tira lo que indica cada objeto y anota cuántas cargas recupera.</span>
          {rolls.map((it) => {
            const ch = it.charges!;
            const gain = rolled[it.id] ?? 0;
            const room = ch.max - ch.current;
            return (
              <div key={it.id} className="row between list-line">
                <span className="grow">{it.name}<br /><span className="muted">{ch.current} → <b className="ink">{ch.current + gain}</b> / {ch.max} · tira {ch.recharge}</span></span>
                <Stepper value={gain} max={room} label={`cargas que recupera ${it.name}`} onStep={(d) => setRolled((r) => ({ ...r, [it.id]: Math.max(0, Math.min(room, (r[it.id] ?? 0) + d)) }))} />
              </div>
            );
          })}
        </Tile>
      )}

      <div className="dialog-actions">
        <button className="btn" onClick={onClose}>Cancelar</button>
        <button className="btn primary" onClick={rest}>Descansar</button>
      </div>
    </BottomSheet>
  );
}
