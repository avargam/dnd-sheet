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
      <p className="hint" style={{ margin: 0, fontStyle: "normal" }}>{NOTES[kind]}</p>

      {kind === "short" && hd && (
        <Tile>
          <div className="row between">
            <Label>Dados de golpe</Label>
            <span style={{ fontSize: 12, fontWeight: 700 }}>{hd.current} / {hd.max} · d{HIT_DIE[c.classId]} {fmt(con)}</span>
          </div>
          <div className="row between">
            <span className="num" style={{ fontSize: 22 }}>{c.hp.current}<span style={{ fontSize: 12, color: "var(--muted)" }}> / {c.hp.max} HP</span></span>
            <span className="row" style={{ gap: 6 }}>
              <button className="btn icon" {...hpDown} aria-label="Quitar 1 HP">−</button>
              <button className="btn icon" {...hpUp} aria-label="Sumar 1 HP">+</button>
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
          <div key={ch.key} className="row between" style={{ fontSize: 13 }}>
            <span><Inline text={ch.label} /></span>
            <span><span style={{ color: "var(--muted)" }}>{ch.from} → </span><b>{ch.to}</b><span style={{ color: "var(--muted)" }}> / {ch.max}</span></span>
          </div>
        ))}
        {inspiration && (
          <div className="row between" style={{ fontSize: 13 }}>
            <span>Inspiración heroica <span style={{ color: "var(--muted)" }}>({inspiration})</span></span>
            <span><span style={{ color: "var(--muted)" }}>No → </span><b>Sí</b></span>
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
              <div key={it.id} className="row between" style={{ fontSize: 13, gap: 8 }}>
                <span style={{ minWidth: 0 }}>{it.name}<br /><span style={{ color: "var(--muted)" }}>{ch.current} → <b style={{ color: "var(--ink)" }}>{ch.current + gain}</b> / {ch.max} · tira {ch.recharge}</span></span>
                <Stepper value={gain} max={room} label={`cargas que recupera ${it.name}`} onStep={(d) => setRolled((r) => ({ ...r, [it.id]: Math.max(0, Math.min(room, (r[it.id] ?? 0) + d)) }))} />
              </div>
            );
          })}
        </Tile>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 8 }}>
        <button className="btn" onClick={onClose}>Cancelar</button>
        <button className="btn primary" onClick={rest}>Descansar</button>
      </div>
    </BottomSheet>
  );
}
