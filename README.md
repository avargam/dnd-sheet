# dnd-sheet

Hoja de personaje de **D&D 2024** para uso personal, pensada para móvil. Este repositorio es el **esqueleto** surgido de la fase de prototipado: estructura, tokens de diseño, assets, motor de dados y referencias de los diseños aprobados. Nada está terminado ni pulido.

## Stack (propuesta, fácil de cambiar)

- Vite + React 18 + TypeScript (PWA/web móvil; se puede empaquetar con Capacitor más adelante)
- `three` ya listado para la visualización 3D de áreas de efecto (aún sin escena)
- Fuentes: Cinzel (títulos) e Inter (texto) vía `@fontsource`
- Tests con Vitest

## Empezar

```bash
npm install
npm run dev        # http://localhost:5173 (también accesible desde el móvil en la red local)
npm run typecheck
npm test
npm run build
```

## App Android (Capacitor)

La app web se empaqueta para Android con Capacitor 8 (`capacitor.config.ts`, proyecto nativo en `android/`).
Hace falta Java 21 y el SDK de Android (`ANDROID_HOME`).

```bash
npm run android:apk   # build web + cap sync + APK de depuración
# → android/app/build/outputs/apk/debug/app-debug.apk
npm run android:sync  # solo copia el build web al proyecto nativo (p. ej. antes de abrirlo en Android Studio)
```

El icono sale de `assets/` (`npx @capacitor/assets generate --android`). En la app nativa, exportar abre el menú
de compartir del sistema y el botón «atrás» cierra paneles y vuelve a la hoja (`src/lib/native.ts`).

## Estructura

```
docs/
  DESIGN.md            decisiones de diseño y alcance de la app (leer primero)
  ROADMAP.md           qué falta, por pestaña
  design-refs/         diseños aprobados (HTML del prototipo + capturas)
src/
  assets/
    parchment.svg      fondo de pergamino (textura generada con filtros SVG)
    flourishes/*.svg   una floritura por clase (12)
  styles/              tokens.css (paleta) y global.css
  types/character.ts   modelo del personaje
  data/
    classes.ts         las 12 clases base 2024 y sus dos paneles de clase
    sampleCharacters.ts  12 personajes de ejemplo (nivel 5, inventados) para las pruebas y las capturas; la app empieza sin personajes
    rules.ts           reglas de ejemplo (texto propio)
    spells.ts          conjuros escritos a mano + catálogo; spellsSrd.ts se genera con scripts/srd/gen.py
    origins.ts         subclases, especies y sus rasgos, trasfondos, dotes de origen, idiomas, competencias
  lib/
    calc.ts            modificadores, competencia, CD, agarrar…
    aoe.ts             geometría de áreas de efecto (cono, esfera, cubo, línea…)
    dice/              motor de dados 3D (CSS 3D + física) y hook de React
  state/store.tsx      estado + persistencia en localStorage
  components/          Nav (5 pestañas), Parchment, primitivas UI
  screens/             Hoja (implementada), Dados (implementada), Reglas (mínima),
                       Conjuros y Objetos (pendientes)
```

## Estado

| Pestaña | Estado |
|---|---|
| Hoja | Layout único implementado con datos de ejemplo; PG, recursos y turno son interactivos |
| Dados | Funcional: selección múltiple, física 3D, ventaja/desventaja en el motor |
| Reglas | Búsqueda simple; falta categorías y detalle |
| Conjuros | Pendiente (ver ROADMAP) |
| Objetos | Pendiente (ver ROADMAP) |

## Licencias

Los textos de reglas incluidos son paráfrasis propias.

Los conjuros incluyen material del System Reference Document 5.2 ("SRD 5.2") de Wizards of the Coast LLC, disponible en https://www.dndbeyond.com/srd y publicado bajo la licencia Creative Commons Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/legalcode). Los datos se obtuvieron de la API de Open5e; los nombres y resúmenes en español son traducción propia y no la oficial.

Esta app es para uso personal y no está afiliada a Wizards of the Coast.
