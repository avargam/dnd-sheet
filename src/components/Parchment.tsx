import type { ReactNode } from "react";

// Cada clase tiene su floritura (variante C + esquina A del prototipo aprobado).
const flourishes = import.meta.glob("../assets/flourishes/*.svg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
export const flourishUrl = (id: string) => flourishes[`../assets/flourishes/${id}.svg`];

export function Parchment({ flourish, children }: { flourish: string; children: ReactNode }) {
  return (
    <>
      <div className="parchment" aria-hidden />
      <img className="flourish" src={flourishUrl(flourish)} alt="" />
      {children}
    </>
  );
}
