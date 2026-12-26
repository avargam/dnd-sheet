import { useState } from "react";
import { Inline, plain } from "../../components/RichText";
import { BottomSheet } from "../../components/ui/BottomSheet";
import { CardGrid, MiniCard } from "../../components/ui/CardGrid";
import { KIND_LABEL, type CombatAction } from "../../data/actions";
import { canUse } from "../../lib/actions";
import { useStore } from "../../state/store";
import { ACTION_BADGE, ActionCardBody, blockedReason } from "./ActionCard";

/**
 * Acciones en fichas (la otra vista de la baraja): al tocar una se abre la tarjeta completa en una hoja, y usarla
 * desde ahí cierra la hoja.
 */
export function ActionGrid({ actions }: { actions: CombatAction[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = actions.find((a) => a.id === openId);
  const close = () => setOpenId(null);

  return (
    <>
      <CardGrid items={actions} label="Fichas de acciones" renderTile={(a) => <ActionTile action={a} onOpen={() => setOpenId(a.id)} />} />
      {open && (
        <BottomSheet title={plain(open.name)} icon={<span className="spell-level num" aria-hidden>{ACTION_BADGE[open.kind]}</span>} onClose={close}>
          <div className="spell-detail">
            <div className="spell-sub">{open.source}, {KIND_LABEL[open.kind].toLowerCase()}</div>
            <ActionCardBody action={open} open onUse={close} />
          </div>
        </BottomSheet>
      )}
    </>
  );
}

/**
 * Ficha de una acción: de dónde sale, su dato principal con su rótulo (el primero que es una tirada del personaje, o
 * el primero), el disparador y si ya no se puede usar. Sin datos, la primera frase de lo que hace.
 */
function ActionTile({ action: a, onOpen }: { action: CombatAction; onOpen: () => void }) {
  const { active: c } = useStore();
  // Sin botones es un recordatorio: nunca se apaga. Con botones, se apaga si ninguno se puede usar.
  const blocked = a.uses.length > 0 && a.uses.every((u) => !canUse(c, u));
  const why = blocked ? blockedReason(c, a.uses[0]) : undefined;
  const stat = a.stats.find((s) => s[2]) ?? a.stats[0];
  const gist = stat ? undefined : plain(a.text.split(/\n/)[0]).split(/(?<=[.;:])\s/)[0];

  return (
    <MiniCard
      title={<Inline text={a.name} />} label={plain(a.name)} badge={<span className="spell-level num small" aria-hidden>{ACTION_BADGE[a.kind]}</span>}
      sub={a.source}
      note={gist} main={stat?.[1]} accent={!!stat?.[2]}
      meta={[stat?.[0], ...a.tags.map(plain)].filter(Boolean).join(", ")}
      tag={blocked ? (why?.startsWith("Ya usaste") ? "Usada" : "Agotada") : undefined} muted={blocked} onOpen={onOpen} />
  );
}
