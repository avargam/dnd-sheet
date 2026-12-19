export type Tab = "hoja" | "acciones" | "objetos" | "reglas" | "dados";
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "hoja", label: "Hoja", icon: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>' },
  { id: "acciones", label: "Acciones", icon: '<path d="M4 4l9.5 9.5M4 4v3.5l8 8M4 4h3.5l8 8"/><path d="M20 4l-9.5 9.5M20 4v3.5M20 4h-3.5"/><path d="M14 16l4 4M10 16l-4 4M16.5 13.5l-3 3M7.5 13.5l3 3"/>' },
  { id: "objetos", label: "Objetos", icon: '<rect x="5" y="8" width="14" height="13" rx="3"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>' },
  { id: "reglas", label: "Reglas", icon: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M8 17h10"/>' },
  { id: "dados", label: "Dados", icon: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 8l4 7H8z"/>' },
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
