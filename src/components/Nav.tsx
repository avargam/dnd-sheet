export type Tab = "hoja" | "acciones" | "objetos" | "reglas" | "dados";
/* Iconos con aire de grabado: contorno de 1,8 y trama fina (.h, 1 px) para el sombreado. */
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "hoja", label: "Hoja", icon: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path class="h" d="M9 10.5h7M9 13.5h7M9 16.5h4.5"/>' },
  { id: "acciones", label: "Acciones", icon: '<path d="M4 4l9.5 9.5M4 4v3.5l8 8M4 4h3.5l8 8"/><path d="M20 4l-9.5 9.5M20 4v3.5M20 4h-3.5"/><path d="M14 16l4 4M10 16l-4 4M16.5 13.5l-3 3M7.5 13.5l3 3"/><path class="h" d="M6 5.5l7 7M18 5.5l-3 3"/>' },
  { id: "objetos", label: "Objetos", icon: '<path d="M8 7h8l1.5 2.5c2 3 2.5 6 1.5 9a3 3 0 0 1-3 2.5H8a3 3 0 0 1-3-2.5c-1-3-.5-6 1.5-9z"/><path d="M9 4l3 3 3-3"/><path class="h" d="M7.6 12c2.8 1 6 1 8.8 0M7 15.6c3.2 1.2 6.8 1.2 10 0"/>' },
  { id: "reglas", label: "Reglas", icon: '<path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15H7.5A2.5 2.5 0 0 0 5 20.5z"/><path d="M5 20.5A.5.5 0 0 0 7.5 21H19v-3"/><path d="M14 3v6l1.5-1.2L17 9V3"/><path class="h" d="M8.5 7h3.5M8.5 10h7M8.5 13h7"/>' },
  { id: "dados", label: "Dados", icon: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 8l4 7H8z"/><path class="h" d="M12 3v5M4 7.5L8 15M20 7.5L16 15M8 15l-4 1.5M16 15l4 1.5M8 15l4 6M16 15l-4 6"/>' },
];

export function Nav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="nav" aria-label="Secciones">
      {TABS.map((t) => (
        <button key={t.id} aria-current={tab === t.id ? "page" : undefined} onClick={() => onChange(t.id)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden dangerouslySetInnerHTML={{ __html: t.icon }} />
          {t.label}
        </button>
      ))}
    </nav>
  );
}
