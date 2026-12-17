import { useState } from "react";
import { BottomSheet } from "../components/ui/BottomSheet";
import { payCoins, receiveCoins } from "../lib/items";
import { useStore } from "../state/store";
import type { Coins } from "../types/items";

const COIN_NAMES: { key: keyof Coins; name: string }[] = [
  { key: "po", name: "Oro" },
  { key: "pp", name: "Plata" },
  { key: "pc", name: "Cobre" },
];

/** Cantidad entera de un campo; vacío o inválido = 0. */
const whole = (s: string) => {
  const n = Math.floor(Number(s));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/**
 * Recibir o pagar monedas escribiendo la cantidad (un botín, una compra), en lugar de tocar + y − muchas veces.
 * Al pagar se cambian monedas si hace falta (ver payCoins).
 */
export function CoinsForm({ onClose }: { onClose: () => void }) {
  const { active: c, update } = useStore();
  const [text, setText] = useState<Record<keyof Coins, string>>({ po: "", pp: "", pc: "" });
  const amount: Coins = { po: whole(text.po), pp: whole(text.pp), pc: whole(text.pc) };
  const any = amount.po + amount.pp + amount.pc > 0;
  const paid = any ? payCoins(c.inventory.coins, amount) : null;

  const apply = (coins: Coins) => {
    update((x) => ({ ...x, inventory: { ...x.inventory, coins } }));
    onClose();
  };

  return (
    <BottomSheet title="Recibir o pagar" onClose={onClose}>
      <div className="coin-inputs">
        {COIN_NAMES.map(({ key, name }) => (
          <label key={key} className="coin-input">
            <span className={`coin ${key}`} aria-hidden>{key}</span>
            <span className="label">{name}</span>
            <input
              className="field num" inputMode="numeric" pattern="[0-9]*" placeholder="0" value={text[key]} aria-label={`Piezas de ${name.toLowerCase()}`}
              onChange={(e) => setText((t) => ({ ...t, [key]: e.target.value.replace(/\D/g, "") }))}
            />
          </label>
        ))}
      </div>
      <span className="hint" role="status">
        Tienes {c.inventory.coins.po} po, {c.inventory.coins.pp} pp y {c.inventory.coins.pc} pc.
        {any && !paid && " No te alcanza para pagar eso."}
        {paid && (paid.po !== c.inventory.coins.po - amount.po || paid.pp !== c.inventory.coins.pp - amount.pp) && ` Al pagar se cambian monedas: quedarías con ${paid.po} po, ${paid.pp} pp y ${paid.pc} pc.`}
      </span>
      <div className="char-io">
        <button className="btn primary" disabled={!any} onClick={() => apply(receiveCoins(c.inventory.coins, amount))}>Recibir</button>
        <button className="btn" disabled={!paid} onClick={() => paid && apply(paid)}>Pagar</button>
      </div>
    </BottomSheet>
  );
}
