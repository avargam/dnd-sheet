export type DieType = "d4" | "d6" | "d8" | "d10" | "d12" | "d20" | "d100";
export const DICE_TYPES: DieType[];
export const DIE_LOOK: Record<string, { bg: string; bg2: string; tx: string; R: number }>;

export interface DieFaceView { o: string; i: string; ns: string; t: string }
export interface DieView { id: number; faces: DieFaceView[]; style: string; shadow: string }
export interface RollResult { type: DieType; key: string; v: number }
export interface RollSummary { total: number; parts: { label: string; text: string }[] }

export class DiceSim {
  spawn(counts: Partial<Record<DieType, number>>, throwIt: boolean): void;
  /** Avanza la física dt segundos. Devuelve true cuando todos los dados se asentaron. */
  step(dt: number): boolean;
  /** Fuerza el estado final (cara elegida hacia arriba). */
  finish(): void;
  views(): DieView[];
  results(): RollResult[];
}
export function summarize(res: RollResult[], mod: number, mode?: "adv" | "dis" | "" | null): RollSummary;
