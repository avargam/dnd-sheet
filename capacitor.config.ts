import type { CapacitorConfig } from "@capacitor/cli";

/** Empaquetado nativo (Android) con Capacitor: envuelve el build web de `dist/`. */
const config: CapacitorConfig = {
  appId: "app.dndsheet.hoja",
  appName: "Hoja D&D",
  webDir: "dist",
  android: { backgroundColor: "#F1E7CC" },
  plugins: {
    // Pantalla de borde a borde: la web recibe las zonas seguras como --safe-area-inset-* (ver tokens.css).
    // Iconos oscuros en las barras del sistema, sobre el pergamino claro.
    SystemBars: { insetsHandling: "css", initialViewportFitValueHint: "cover", style: "LIGHT" },
  },
};

export default config;
