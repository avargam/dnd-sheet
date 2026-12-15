export type Tab = "hoja" | "conjuros" | "objetos" | "reglas" | "dados";
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "hoja", label: "Hoja", icon: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>' },
  { id: "conjuros", label: "Conjuros", icon: '<path d="M12 3l2.2 5.6L20 9.5l-4.4 3.8L17 19l-5-3-5 3 1.4-5.7L4 9.5l5.8-.9z"/>' },
  { id: "objetos", label: "Objetos", icon: '<rect x="5" y="8" width="14" height="13" rx="3"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>' },
  { id: "reglas", label: "Reglas", icon: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M8 17h10"/>' },
  { id: "dados", label: "Dados", icon: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 8l4 7H8z"/>' },
];

/** Icono yin-yang para la pestaña «Enfoque» del monje, que sustituye a Conjuros. */
const FOCUS_TAB = { label: "Enfoque", icon: '<circle cx="12" cy="12" r="9"/><path d="M12 3a4.5 4.5 0 0 1 0 9 4.5 4.5 0 0 0 0 9"/><circle cx="12" cy="7.5" r="1"/><circle cx="12" cy="16.5" r="1"/>' };

export function Nav({ tab, onChange, focus }: { tab: Tab; onChange: (t: Tab) => void; focus?: boolean }) {
  const tabs = TABS.map((t) => (focus && t.id === "conjuros" ? { ...t, ...FOCUS_TAB } : t));
  return (
    <nav className="nav" aria-label="Secciones">
      {tabs.map((t) => (
        <button key={t.id} aria-current={tab === t.id ? "page" : undefined} onClick={() => onChange(t.id)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden dangerouslySetInnerHTML={{ __html: t.icon }} />
          {t.label}
        </button>
      ))}
    </nav>
  );
}
