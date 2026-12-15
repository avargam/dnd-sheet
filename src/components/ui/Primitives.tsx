import type { ReactNode } from "react";

export const Tile = ({ children, className = "", style }: { children: ReactNode; className?: string; style?: React.CSSProperties }) => (
  <div className={`tile ${className}`} style={style}>{children}</div>
);
export const Label = ({ children }: { children: ReactNode }) => <span className="label">{children}</span>;

export const Pips = ({ current, max, onToggle }: { current: number; max: number; onToggle?: (i: number) => void }) => (
  <div className="pips">
    {Array.from({ length: max }, (_, i) => (
      <button key={i} className={`pip ${i < current ? "on" : ""}`} aria-label={`Uso ${i + 1}`} onClick={() => onToggle?.(i)} />
    ))}
  </div>
);

export const Gems = ({ current, max, small }: { current: number; max: number; small?: boolean }) => (
  <div className={`row ${small ? "gems-small" : ""}`} style={{ gap: 0 }}>{Array.from({ length: max }, (_, i) => <span key={i} className={`gem ${i < current ? "on" : ""}`} />)}</div>
);
