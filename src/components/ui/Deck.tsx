import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMediaQuery, WIDE } from "../../lib/useMediaQuery";

/**
 * Baraja horizontal con «snap» y puntos de navegación (Acciones y Conjuros).
 * `resetKey` devuelve la baraja a la primera tarjeta cuando cambia (filtro, personaje…).
 * En tablet vertical se ven dos tarjetas a la vez y ambas cuentan como activas (escena 3D, opacidad completa).
 */
export function Deck<T extends { id: string }>({ items, label, resetKey, renderCard }: {
  items: T[];
  label: string;
  resetKey: string;
  renderCard: (item: T, active: boolean, position: string) => ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const deck = useRef<HTMLDivElement>(null);
  const perView = useMediaQuery(WIDE) ? 2 : 1;

  useEffect(() => { setIndex(0); deck.current?.scrollTo({ left: 0 }); }, [resetKey]);

  const onScroll = () => {
    const el = deck.current;
    if (!el || !el.firstElementChild) return;
    const step = (el.firstElementChild as HTMLElement).offsetWidth + 10;
    setIndex(Math.max(0, Math.min(items.length - 1, Math.round(el.scrollLeft / step))));
    // Con dos por vista, al llegar al final la primera visible es la penúltima aunque el scroll no alcance su paso.
    if (perView > 1 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 2) setIndex(Math.max(0, items.length - perView));
  };
  const goTo = (i: number) => {
    const el = deck.current;
    const card = el?.children[i] as HTMLElement | undefined;
    if (!el || !card) return;
    const left = perView > 1 ? card.offsetLeft - parseFloat(getComputedStyle(el).scrollPaddingLeft || "0") : card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2;
    el.scrollTo({ left, behavior: "smooth" });
  };

  // En tablet los puntos van arriba: la baraja mide lo que la tarjeta más alta y abajo quedarían lejos.
  const nav = items.length > perView && (
    <div className="deck-dots" role="group" aria-label="Ir a la tarjeta">
      {items.map((it, i) => (
        <button key={it.id} className="deck-dot" aria-current={i >= index && i < index + perView} aria-label={`Tarjeta ${i + 1}`} onClick={() => goTo(i)}><span /></button>
      ))}
    </div>
  );

  return (
    <>
      {perView > 1 && nav}
      <div className="deck" ref={deck} onScroll={onScroll} aria-label={label}>
        {items.map((it, i) => <div key={it.id} className="deck-slot">{renderCard(it, i >= index && i < index + perView, `${i + 1} de ${items.length}`)}</div>)}
      </div>
      {perView === 1 && nav}
    </>
  );
}
