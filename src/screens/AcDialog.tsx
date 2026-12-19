import { BottomSheet } from "../components/ui/BottomSheet";
import { Stepper } from "../components/ui/Controls";
import { Label, Tile } from "../components/ui/Primitives";
import { fmt } from "../lib/calc";
import { effectiveAc } from "../lib/hp";
import { acFormula, baseArmorClass, computeArmorClass } from "../lib/ac";
import { useStore } from "../state/store";

/** Efectos habituales que cambian la AC un rato. */
const PRESETS: { label: string; bonus: number }[] = [
  { label: "Escudo", bonus: 5 },
  { label: "Escudo de la fe", bonus: 2 },
  { label: "Cobertura media", bonus: 2 },
  { label: "Cobertura de tres cuartos", bonus: 5 },
];

/**
 * Ajuste temporal de la AC desde la hoja (al tocar AC). La AC base se cambia en el editor de personaje;
 * esto se suma encima hasta quitarlo o hasta el siguiente descanso largo.
 */
export function AcDialog({ onClose }: { onClose: () => void }) {
  const { active: c, update } = useStore();
  const bonus = c.acBonus ?? 0;
  const setBonus = (n: number) => update((x) => ({ ...x, acBonus: n || undefined }));

  return (
    <BottomSheet title="Clase de armadura" onClose={onClose}>
      <p className="hint" style={{ margin: 0, fontStyle: "normal" }}>
        Para efectos que duran poco. Se quita al tocar «Quitar» o al terminar un descanso largo; la AC base se cambia en el editor.
      </p>
      <Tile>
        <div className="row between">
          <Label>AC</Label>
          <span><span style={{ color: "var(--muted)" }}>{baseArmorClass(c)} base {bonus ? `${fmt(bonus)} ` : ""}= </span><b className="num" style={{ fontSize: 22 }}>{effectiveAc(c)}</b></span>
        </div>
        <span className="hint">
          {c.acAuto ? `Base: ${acFormula(computeArmorClass(c))}. Cambia sola al equipar armadura o escudo en Objetos.` : "Base fijada a mano en el editor."}
        </span>
        <div className="row between">
          <span>Modificador temporal</span>
          <Stepper value={bonus} min={-10} max={10} label="modificador temporal de AC" onStep={(d) => setBonus(Math.max(-10, Math.min(10, bonus + d)))} />
        </div>
        <div className="tag-pick" role="group" aria-label="Sumar un efecto">
          {PRESETS.map((p) => (
            <button key={p.label} className="chip-filter" onClick={() => setBonus(Math.min(10, bonus + p.bonus))}>{p.label} {fmt(p.bonus)}</button>
          ))}
        </div>
      </Tile>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 8 }}>
        <button className="btn" disabled={!bonus} onClick={() => setBonus(0)}>Quitar</button>
        <button className="btn primary" onClick={onClose}>Listo</button>
      </div>
    </BottomSheet>
  );
}
