import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Baraja horizontal con «snap» y puntos de navegación (Conjuros y Enfoque).
 * `resetKey` devuelve la baraja a la primera tarjeta cuando cambia (filtro, personaje…).
 */
export function Deck<T extends { id: string }>({ items, label, resetKey, renderCard }: {
  items: T[];
  label: string;
  resetKey: string;
  renderCard: (item: T, active: boolean, position: string) => ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const deck = useRef<HTMLDivElement>(null);

  useEffect(() => { setIndex(0); deck.current?.scrollTo({ left: 0 }); }, [resetKey]);

  const onScroll = () => {
    const el = deck.current;
    if (!el || !el.firstElementChild) return;
    const step = (el.firstElementChild as HTMLElement).offsetWidth + 10;
    setIndex(Math.max(0, Math.min(items.length - 1, Math.round(el.scrollLeft / step))));
  };
  const goTo = (i: number) => {
    const el = deck.current;
    const card = el?.children[i] as HTMLElement | undefined;
    if (el && card) el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: "smooth" });
  };

  return (
    <>
      <div className="deck" ref={deck} onScroll={onScroll} aria-label={label}>
        {items.map((it, i) => <div key={it.id} className="deck-slot">{renderCard(it, i === index, `${i + 1} de ${items.length}`)}</div>)}
      </div>
      {items.length > 1 && (
        <div className="deck-dots" role="group" aria-label="Ir a la tarjeta">
          {items.map((it, i) => (
            <button key={it.id} className="deck-dot" aria-current={i === index} aria-label={`Tarjeta ${i + 1}`} onClick={() => goTo(i)}><span /></button>
          ))}
        </div>
      )}
    </>
  );
}
