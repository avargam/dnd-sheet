import { Label, Tile } from "../components/ui/Primitives";
import { useStore } from "../state/store";
import type { Character } from "../types/character";
import { Icon } from "../components/ui/Icon";

type Kind = "successes" | "failures";

/**
 * Salvaciones contra muerte (D&D 2024). Se muestra con 0 HP. La app no tira dados:
 * el jugador marca el resultado de su tirada física. 3 éxitos = estable, 3 fracasos = muerto.
 */
export function DeathSaves({ c }: { c: Character }) {
  const { update } = useStore();
  const { successes, failures } = c.deathSaves;
  const set = (k: Kind, n: number) => update((x) => ({ ...x, deathSaves: { ...x.deathSaves, [k]: n } }));
  // Tocar una marca llena hasta ahí o vacía desde ahí (igual que los pips de recursos).
  const toggle = (k: Kind, i: number) => set(k, i < c.deathSaves[k] ? i : i + 1);

  const status = failures >= 3 ? "dead" : successes >= 3 ? "stable" : "dying";
  const marks = (k: Kind, current: number, label: string) => (
    <div className="row between">
      <span className="meta-strong">{label}</span>
      <div className="death-marks" role="group" aria-label={label}>
        {[0, 1, 2].map((i) => (
          <button key={i} className={`death-mark ${k} ${i < current ? "on" : ""}`} aria-pressed={i < current} aria-label={`${label} ${i + 1}`} onClick={() => toggle(k, i)}>{i < current && <Icon name={k === "successes" ? "check" : "close"} size={16} />}</button>
        ))}
      </div>
    </div>
  );

  return (
    <Tile className={`death-saves ${status}`}>
      <div className="row between">
        <Label>Salvaciones contra muerte</Label>
        {(successes > 0 || failures > 0) && (
          <button className="text-btn" onClick={() => update((x) => ({ ...x, deathSaves: { successes: 0, failures: 0 } }))}>Reiniciar</button>
        )}
      </div>
      {marks("successes", successes, "Éxitos")}
      {marks("failures", failures, "Fracasos")}
      <span className="death-status" role="status">
        {status === "stable" && <><b className="death-verdict">Estable</b> Inconsciente; recuperas 1 HP en 1d4 horas.</>}
        {status === "dead" && <b className="death-verdict">Muerto</b>}
        {status === "dying" && "DC 10 al inicio de tu turno. Con un 20 natural recuperas 1 HP; con un 1 natural, dos fracasos. Recibir daño a 0 HP es un fracaso (dos si es crítico)."}
      </span>
    </Tile>
  );
}
