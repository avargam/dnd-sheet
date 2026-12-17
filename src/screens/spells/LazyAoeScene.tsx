import { Suspense, lazy, useState } from "react";
import { areaDimension, areaLabel, type AoeShape } from "../../lib/aoe";

// three.js pesa ~500 kB: la escena se carga aparte la primera vez que se ve un conjuro con área.
const AoeScene = lazy(() => import("./AoeScene").then((m) => ({ default: m.AoeScene })));

/**
 * Escena 3D del área de efecto, cargada bajo demanda y acotada con su medida principal.
 * Si el conjuro admite otra forma (`alt`: muro recto o en anillo, o cúpula), unos chips dejan cambiar entre ambas.
 */
export function LazyAoeScene({ shape, alt, from, lang = "es" }: { shape: AoeShape; alt?: AoeShape; from?: "self" | "point"; lang?: "es" | "en" }) {
  // Se guarda la forma elegida (no un booleano): al pasar a otro conjuro vuelve sola a la principal.
  const [picked, setPicked] = useState<AoeShape>();
  const current = alt && picked === alt ? alt : shape;
  return (
    <div className="aoe-wrap">
      {alt && (
        <div className="row aoe-variants" role="group" aria-label={lang === "en" ? "Area shape" : "Forma del área"}>
          {[shape, alt].map((s, i) => (
            <button key={i} className="chip-filter" aria-pressed={current === s} onClick={() => setPicked(s)}>{areaLabel(s, lang)}</button>
          ))}
        </div>
      )}
      <Suspense fallback={<div className="aoe-scene" aria-hidden />}>
        <AoeScene shape={current} from={from} label={areaDimension(current)} />
      </Suspense>
    </div>
  );
}
