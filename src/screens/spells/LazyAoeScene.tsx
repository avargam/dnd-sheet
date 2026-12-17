import { Suspense, lazy } from "react";
import { areaDimension, type AoeShape } from "../../lib/aoe";

// three.js pesa ~500 kB: la escena se carga aparte la primera vez que se ve un conjuro con área.
const AoeScene = lazy(() => import("./AoeScene").then((m) => ({ default: m.AoeScene })));

/** Escena 3D del área de efecto, cargada bajo demanda y acotada con su medida principal. */
export function LazyAoeScene({ shape, from }: { shape: AoeShape; from?: "self" | "point" }) {
  return (
    <Suspense fallback={<div className="aoe-scene" aria-hidden />}>
      <AoeScene shape={shape} from={from} label={areaDimension(shape)} />
    </Suspense>
  );
}
