import { Capacitor } from "@capacitor/core";

/** true dentro de la app empaquetada (Android); false en el navegador. */
export const isNative = () => Capacitor.isNativePlatform();

/**
 * Guarda un JSON para el usuario. En el navegador lo descarga; en la app nativa el WebView no descarga
 * archivos, así que lo escribe en la caché y abre el menú de compartir (guardar en Drive, enviar, etc.).
 */
export async function saveJson(name: string, text: string) {
  if (!isNative()) {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    return;
  }
  const { Filesystem, Directory, Encoding } = await import("@capacitor/filesystem");
  const { Share } = await import("@capacitor/share");
  const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
  await Share.share({ title: name, files: [uri] });
}

/**
 * Botón «atrás» de Android. `handler` devuelve true si lo usó (cerrar un panel, volver a la hoja…);
 * si no, la app se minimiza en lugar de cerrarse. Devuelve la función para quitar el listener.
 */
export function onBackButton(handler: () => boolean): () => void {
  if (!isNative()) return () => {};
  let remove = () => {};
  let cancelled = false;
  import("@capacitor/app").then(({ App }) =>
    App.addListener("backButton", () => { if (!handler()) App.minimizeApp(); }).then((h) => {
      if (cancelled) h.remove();
      else remove = () => h.remove();
    }),
  );
  return () => { cancelled = true; remove(); };
}
