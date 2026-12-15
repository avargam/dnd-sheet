import { useCallback, useEffect, useRef, useState } from "react";
import { DiceSim, summarize, type DieType, type DieView, type RollSummary } from "./diceEngine";

export const MAX_DICE = 12;
export type AdvMode = "" | "adv" | "dis";

/** "a:b;c:d" -> { a: "b", c: "d" } para usar el CSS generado por el motor como style de React. */
export const cssToObject = (css: string): React.CSSProperties => {
  const out: Record<string, string> = {};
  css.split(";").forEach((decl) => {
    const i = decl.indexOf(":");
    if (i < 0) return;
    const k = decl.slice(0, i).trim().replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
    out[k] = decl.slice(i + 1).trim();
  });
  return out as React.CSSProperties;
};

/**
 * Bandeja de dados: selección múltiple de tipos, lanzamiento con física y resumen.
 * Los dados NO están conectados al resto de la hoja (decisión de diseño).
 * Referencia aprobada: docs/design-refs/screens/DadosBandeja.dc.html
 */
export function useDiceTray(initial: Partial<Record<DieType, number>> = { d20: 1 }) {
  const sim = useRef<DiceSim>();
  if (!sim.current) { sim.current = new DiceSim(); sim.current.spawn(initial, false); }
  const [counts, setCounts] = useState(initial);
  const [mod, setMod] = useState(0);
  const [mode, setMode] = useState<AdvMode>("");
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState<RollSummary | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [, setTick] = useState(0);
  const raf = useRef(0);
  const last = useRef(0);

  const total = (c: typeof counts) => Object.entries(c).reduce((n, [t, v]) => n + (v ?? 0) * (t === "d100" ? 2 : 1), 0);

  const apply = useCallback((c: typeof counts) => {
    sim.current!.spawn(c, false);
    setCounts(c); setResult(null); setTick((t) => t + 1);
  }, []);
  const add = (t: DieType) => { if (!rolling && total(counts) + (t === "d100" ? 2 : 1) <= MAX_DICE) apply({ ...counts, [t]: (counts[t] ?? 0) + 1 }); };
  const sub = (t: DieType) => { if (!rolling && (counts[t] ?? 0) > 0) apply({ ...counts, [t]: (counts[t] ?? 0) - 1 }); };
  const clear = () => { if (!rolling) apply({}); };

  const loop = useCallback((ts: number) => {
    if (!last.current) last.current = ts;
    let rem = Math.min((ts - last.current) / 1000, 0.12); last.current = ts;
    let done = false;
    while (rem > 1e-6 && !done) { const h = Math.min(rem, 1 / 60); done = sim.current!.step(h); rem -= h; }
    if (done) {
      sim.current!.finish();
      const r = summarize(sim.current!.results(), mod, mode);
      setResult(r); setRolling(false);
      setHistory((h) => [`${r.total}  (${r.parts.map((p) => p.label).join(" + ")})`, ...h].slice(0, 3));
      setTick((t) => t + 1);
      return;
    }
    setTick((t) => t + 1);
    raf.current = requestAnimationFrame(loop);
  }, [mod, mode]);

  const roll = () => {
    if (rolling || total(counts) === 0) return;
    sim.current!.spawn(counts, true);
    setRolling(true); setResult(null); last.current = 0;
    raf.current = requestAnimationFrame(loop);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const views: DieView[] = sim.current.views();
  return { counts, add, sub, clear, roll, rolling, result, history, mod, setMod, mode, setMode, views, count: total(counts) };
}
