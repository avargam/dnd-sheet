import { useState } from "react";
import { BottomSheet } from "../../components/ui/BottomSheet";
import { CardGrid, MiniCard } from "../../components/ui/CardGrid";
import { areaWithAlt } from "../../lib/aoe";
import { TIME_LABEL, castOptions, damageText, effectEn, healText, isPrepared, rollText } from "../../lib/spells";
import { useStore } from "../../state/store";
import type { Spell, SpellEn } from "../../types/spells";
import { SpellCardBody, SpellLevel, spellName, spellSubtitle } from "./SpellCard";

/**
 * Conjuros en fichas (la otra vista de la baraja): cada ficha resume el conjuro con tus stats y al tocarla se abre
 * la tarjeta completa en una hoja, como en el compendio. Lanzar desde ahí cierra la hoja.
 */
export function SpellGrid({ spells, en }: { spells: Spell[]; en?: Record<string, SpellEn> }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = spells.find((s) => s.id === openId);
  const close = () => setOpenId(null);

  return (
    <>
      <CardGrid items={spells} label="Fichas de conjuros" renderTile={(s) => <SpellTile spell={s} en={en?.[s.id]} onOpen={() => setOpenId(s.id)} />} />
      {open && (
        <BottomSheet title={spellName(open, en?.[open.id])} icon={<SpellLevel level={open.level} />} onClose={close}>
          <div className="spell-detail" lang={en?.[open.id] ? "en" : undefined}>
            <div className="spell-sub">{spellSubtitle(open, en?.[open.id])}</div>
            <SpellCardBody spell={open} en={en?.[open.id]} active open onCast={close} />
          </div>
        </BottomSheet>
      )}
    </>
  );
}

/** Ficha de un conjuro: tiempo, efecto (o tirada), alcance o área y por qué no se puede lanzar ahora, si es el caso. */
function SpellTile({ spell: s, en, onOpen }: { spell: Spell; en?: SpellEn; onOpen: () => void }) {
  const { active: c } = useStore();
  const roll = rollText(c, s);
  const effect = damageText(c, s, s.level) ?? healText(c, s, s.level);
  const prepared = s.level === 0 || isPrepared(c, s);
  const turnUsed = s.time !== "minute" && c.turn[s.time];
  const noSlot = s.level > 0 && !castOptions(c, s).some((o) => o.current > 0);
  const where = s.area ? areaWithAlt(s.area, s.areaAlt, en ? "en" : undefined) : en?.range ?? s.range;
  const duration = en ? en.duration : s.duration;
  const tag = !prepared ? "No preparado" : turnUsed ? "Usada" : noSlot ? "Sin slots" : s.concentration ? "Conc." : s.ritual ? "Ritual" : undefined;

  return (
    <MiniCard
      title={spellName(s, en)} label={spellName(s, en)} badge={<SpellLevel level={s.level} small />}
      sub={en ? en.time : s.castTime ?? TIME_LABEL[s.time]}
      main={effect ? (en ? effectEn(effect) : effect) : roll ?? duration} accent={!effect && !!roll}
      meta={[effect ? roll : undefined, where].filter(Boolean).join(", ")}
      tag={tag} muted={!prepared || turnUsed || noSlot} lang={en ? "en" : undefined} onOpen={onOpen} />
  );
}
