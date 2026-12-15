import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DiceSim, summarize, type DieType, type DieView, type RollResult } from "./diceEngine";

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
 * El total se recalcula si se cambia el modificador o la ventaja después de tirar.
 * Referencia aprobada: docs/design-refs/screens/DadosBandeja.dc.html
 */
export function useDiceTray(initial: Partial<Record<DieType, number>> = { d20: 1 }) {
  const sim = useRef<DiceSim>();
  if (!sim.current) { sim.current = new DiceSim(); sim.current.spawn(initial, false); }
  const [counts, setCounts] = useState(initial);
  const [mod, setMod] = useState(0);
  const [modeRaw, setMode] = useState<AdvMode>("");
  const [rolling, setRolling] = useState(false);
  const [rolled, setRolled] = useState<RollResult[] | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [, setTick] = useState(0);
  const raf = useRef(0);
  const last = useRef(0);

  // Ventaja y desventaja solo tienen sentido con dos d20 o más.
  const mode: AdvMode = (counts.d20 ?? 0) >= 2 ? modeRaw : "";
  const result = useMemo(() => (rolled ? summarize(rolled, mod, mode) : null), [rolled, mod, mode]);
  const settings = useRef({ mod, mode });
  settings.current = { mod, mode };

  const total = (c: typeof counts) => Object.entries(c).reduce((n, [t, v]) => n + (v ?? 0) * (t === "d100" ? 2 : 1), 0);

  const apply = useCallback((c: typeof counts) => {
    sim.current!.spawn(c, false);
    setCounts(c); setRolled(null); setTick((t) => t + 1);
  }, []);
  const add = (t: DieType) => { if (!rolling && total(counts) + (t === "d100" ? 2 : 1) <= MAX_DICE) apply({ ...counts, [t]: (counts[t] ?? 0) + 1 }); };
  const sub = (t: DieType) => { if (!rolling && (counts[t] ?? 0) > 0) apply({ ...counts, [t]: (counts[t] ?? 0) - 1 }); };
  const clear = () => { if (!rolling) apply({}); };

  const loop = useCallback((ts: number) => {
    if (!last.current) last.current = ts;
    // Hasta 0,25 s por fotograma: en un equipo lento la tirada se ve a saltos, pero dura lo mismo.
    const dt = Math.min((ts - last.current) / 1000, 0.25);
    last.current = ts;
    const done = sim.current!.step(dt);
    setTick((t) => t + 1);
    if (!done) { raf.current = requestAnimationFrame(loop); return; }
    const res = sim.current!.results();
    const { mod: m, mode: md } = settings.current;
    const r = summarize(res, m, md);
    setRolled(res); setRolling(false);
    setHistory((h) => [`${r.total} (${r.parts.map((p) => p.label).join(" + ")})`, ...h].slice(0, 3));
  }, []);

  const roll = () => {
    if (rolling || total(counts) === 0) return;
    setRolling(true); setRolled(null);
    // La simulación completa se calcula antes de animar; se cede un fotograma para que se vea «Lanzando…».
    requestAnimationFrame(() => {
      sim.current!.spawn(counts, true);
      last.current = 0;
      raf.current = requestAnimationFrame(loop);
    });
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const views: DieView[] = sim.current.views();
  return { counts, add, sub, clear, roll, rolling, result, history, mod, setMod, mode, setMode, views, count: total(counts) };
}
