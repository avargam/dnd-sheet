# Plan: calidad de interfaz y estética

Pasada de calidad visual sobre la app. Rama: `feat/calidad-ui`.
Estado: **todas las fases hechas** (0 a 6).

## Objetivos

1. Reducir los rasgos típicos de una interfaz diseñada con IA.
2. Consistencia de tamaños de letra, espaciado y bordes, también al cambiar de idioma.
3. Que los títulos de sección no se solapen con las florituras ni pierdan contraste.
4. Espaciado coherente entre botones y renglones.
5. Teléfono normal (no tablet): lanzar los dados sin desplazar la pantalla.
6. Florituras que acompañen a las páginas altas (compendio).
7. Color de acento elegible por personaje, dentro de una paleta fija.
8. Pulir los gráficos: contenedores, botones, florituras, iconos.

Lo que **no** cambia: el layout único de la hoja, el tema «Manuscrito iluminado», las abreviaturas en inglés y las decisiones de alcance de `DESIGN.md`.

## Diagnóstico

Medido sobre `src/styles/global.css`, `tokens.css` y los componentes, con capturas a 360×740, 390×844 y 800×1232.

### Escalas sin sistema
- **Tamaños de letra**: 20 valores en el CSS (10, 11, 11.5, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 26, 30, 34, 40, 48 px) y 7 más inline (11, 12, 13, 14, 17, 20, 22). Los más usados: 12 (32 veces), 13 (26), 14 (21), 11 (15).
- **`gap`**: 14 valores en el CSS (1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 14, 16, 20, 28) y 8 inline.
- **Radios**: 1, 3, 4, 6, 8, 10, 12, 14, 20 y 999 px; `--radius` (8) se usa solo en 10 de ~40 casos.
- **Alturas de fila y control**: 20, 24, 26, 30, 32, 36, 40, 44, 52 px.
- **Estilos inline**: ~120 `style={{…}}`. Los que más: `SheetScreen.tsx` (16), `RestDialog.tsx` (12), `LevelUpSheet.tsx` (8), `ItemsScreen.tsx` y `ClassPanel.tsx` (7).
- **Márgenes negativos para cuadrar**: `.text-btn` (`margin: -14px -4px`), `.tile-close` (`-14px -12px 14px 0`), `.char-switch .chev` (`margin-bottom: 18px`), `.prep-open` (`margin-bottom: -4px`), `.link-btn` (`margin-bottom: -8px`), `.concentration .text-btn` (`-8px -4px`), fila de inspiración (`marginBottom: -4`). Son la causa de los descuadres entre botones y renglones: el área de toque de 44 px se «esconde» con márgenes y cada sitio lo compensa distinto.
- **Toques bajo 44 px** (incumplen `DESIGN.md`): `.prep-open` y `.compendium-act` (36), `.link-btn` (36), `.info-btn` y `.chip-info` (34), `.aoe-variants .chip-filter` (32), `.deck-dot` (32 de alto), `.tag-pick .chip-filter` (36), `.train-btn` (40), `.select-option` (40), `.seg-tabs button` (40).
- **Tablet**: ~40 ajustes sueltos dentro de los `@media (min-width: 600px)` (cada tamaño se sube a mano), más `!important` en `.sg-stats`, `.slots-row` y `.turn-btn`.

### Tipografía y color
- **Georgia** se usa para los números (9 sitios: `.digits`, `.dice-total-num`, `.slot-lvl`, `.spell-level`, `.char-lvl`, motor de dados…) porque en Cinzel el «1» parece una «I». **Android no trae Georgia**: en el teléfono sale Noto Serif. La app no se ve igual en el escritorio que en el equipo.
- **Dorado como texto**: `#A97A1F` sobre la vitela `#F1E7CC` da ~3.1:1, bajo el 4.5:1 que pide el texto pequeño. Se usa en `.select-group`, `.prep-count.full` y el chevrón del nombre.
- **Acento disperso**: `--lapis` y `--lapis-text` (iguales), 10 `rgba(39, 64, 122, …)`, `#1F3466` (pulsado, 3 veces), `#30498A` (degradado del primario), `#2A4580` y `rgba(222, 184, 98, .8)` (filete), inline en `ClassPanel.tsx` y `SheetScreen.tsx`, y `0x27407a` en `AoeScene.tsx`.
- **Rojos y ocres sueltos**: `#8A2318` (5), `#8A2A1A` (4), `#7A5410` (5), `#6E1B12`, `#F6E3D6`, `#D9A58C`. Son dos rojos casi iguales y ningún token.

### Florituras
- `Parchment.tsx` pinta cada SVG (390×784) en 4 trozos recortados con `clip-path`: izquierda arriba (0–55 %), izquierda abajo (45–100 %), derecha arriba (0–70 %), derecha abajo (70–100 %). Arriba quedan anclados arriba y abajo, abajo. En una página de más de ~800 px **el centro queda vacío**. En el compendio de conjuros (~7000 px) solo hay ~430 px decorados en cada extremo.
- El nudo superior izquierdo pasa por detrás de los títulos (`ACCIONES`, `REGLAS`, `EDITAR PERSONAJE`) y del nombre del personaje.
- Los contenedores son 48 % opacos (`--container`) y el margen lateral del teléfono es de 16 px. Las enredaderas laterales (x ≈ 6–40) se ven a través de los recuadros y bajo los `h2` de sección.
- En las esquinas superiores hay **puntos azules sueltos** (círculos del SVG).
- Los SVG son polilíneas muestreadas de ondas (el tallo izquierdo oscila entre x ≈ 6 y 17 con un periodo de ~42 px), 134 `path`, 42 `circle` y 148 `g`. El generador no está en el repo.

### Dados
- A 360×740 **Lanzar** queda ~130 px bajo el borde. Alto útil: 740 − 60 (barra) = 680. Se suman: margen 26, cabecera ~56, bandeja 270 (fija), resultado 84, modos 44, aviso ~20, dos filas de dados ~190, Lanzar 52 y los `gap`.
- El modificador está en la tarjeta del resultado: hay que bajar a la rejilla, volver a subir para el modificador y volver a bajar para lanzar.

### Rasgos de «hecho con IA»
Lo que más citan las guías y aparece aquí:
- **Inter** en todo el texto.
- **Todo es un recuadro** con el mismo borde dorado de 1 px, y hay recuadros dentro de recuadros (`.rule-stat` dentro de `.tile`, `.spell-text` dentro de `.spell-card`, `.levelup-decision .tile`).
- **MAYÚSCULAS espaciadas** en todas las etiquetas, botones y cabeceras (`.label`, `.btn`, `.text-btn`, `h1`, `h2`).
- **Píldoras** para todos los filtros y opciones.
- **Degradado** en el botón principal.
- **Iconos de trazo genéricos** en la barra inferior y glifos Unicode para el estado (● ○ ◆ ◐ ✓ ✕ ▾ ▴ ×).

### Idioma
- El selector ES/EN va dentro de la fila de filtros, que se desplaza en horizontal: cambia de sitio según la pestaña y queda cortado (Reglas a 390 px).
- Las 5 pestañas de Reglas bajan a 11.5 px y sin espaciado para que «Orígenes» quepa a 360 px.
- En inglés los títulos en Cinzel son más largos y cortan en mal sitio. Los bloques `lang="en"` no tienen `hyphens`.
- **Error encontrado** (fuera de este plan): en Hoja › Clase en inglés, el texto del mago muestra Markdown sin interpretar (`> ### Expanding and Replacing a Spellbook`, líneas `>` sueltas). `RichText` no reconoce citas ni encabezados dentro de citas.

## Fase 0 · Capturas para comparar ✅

`scripts/shots.mjs` (Playwright 1.62.1 como dependencia de desarrollo, con la versión fijada para usar el Chromium ya descargado).

- `npm run shots -- <tanda>` captura todo en `shots/<tanda>/` (ignorado por git). Tarda ~5 min.
- `npm run shots -- <tanda> --only <texto>` captura solo los archivos que contienen el texto (`--only dados`, `--only _s`, `--only compendio`).
- `npm run shots -- --compare antes despues` genera `shots/comparar.html`, con las dos tandas lado a lado.
- Tamaños: `s` 360×740 (teléfono pequeño, el caso más justo), `m` 390×844, `t` 800×1232. Escala 2×.
- Casos: hoja (combate, rasgos y clase), acciones, objetos, reglas, los 4 compendios, dados, lista de personajes y editor. La hoja y las acciones van con 3 clases (bárbaro, mago, monje). Los compendios y Hoja › Clase también en inglés.
- Las páginas largas se capturan enteras (hasta 8000 px de CSS) para ver las florituras a lo largo.
- Determinismo: personaje e idioma fijados en `localStorage`, animaciones y transiciones desactivadas, `reducedMotion`, espera a las fuentes. Los dados se capturan sin lanzar.
- Tanda de referencia: `shots/antes/` (78 capturas, hecha antes de tocar nada).

Uso en cada fase: tanda `fase-N` al terminar, `--compare` contra la anterior y revisión a mano de las diferencias.

## Fase 1 · Tokens y limpieza ✅

Objetivo: que toda medida salga de una escala con nombre. Visualmente se ve casi igual; los cambios visibles son los redondeos de la escala de letra y los arreglos de toque.

Decisiones tomadas (revisión del 20-12-2026):
1. **Tres tamaños de letra como máximo** para el texto. Las cifras grandes en serif (HP, AC, atributos, total de los dados) no son texto corrido y van en su propia escala de dos pasos.
2. **Tablet**: se mantienen los `@media` para reorganizar el layout y los ajustes a mano donde hagan falta, pero siempre con tokens (un `@media` elige otro token, no escribe un número).
3. **`--lapis` → `--accent`** en esta fase.
4. **Un solo componente de cabecera** (`<SectionHeader>`) para pantallas, secciones, paneles y hojas inferiores.
5. **Todos los estilos inline pasan a clases**, salvo los justificados (valores calculados en tiempo de ejecución).
6. **Test de tokens**: sí.
7. **Opacidad de los contenedores**: en la fase 3.

### 1.1 Escalas en `tokens.css`

| Grupo | Tokens | Valores actuales que absorben |
|---|---|---|
| Letra (texto) | `--fs-sm 12`, `--fs-md 14`, `--fs-lg 18` | 10, 11, 11.5, 12 → sm · 13, 14, 15 → md · 16–21 → lg |
| Cifras (serif) | `--fs-fig 22` (tablet 30), `--fs-fig-xl 40` (tablet 48) | 22, 24, 26 → fig · 30, 34 (tablet) → fig · 40, 48 → fig-xl |
| Espaciado | `--s1 2`, `--s2 4`, `--s3 6`, `--s4 8`, `--s5 12`, `--s6 16`, `--s7 24`, `--s8 32` | 1 → 2 · 3 → 4 · 5 → 6 · 9, 10 → 8 o 12 · 14 → 12 o 16 · 18, 20, 22, 26, 28 → 16 o 24 · 30 → 32 |
| Radios | `--r-xs 4`, `--r-sm 6`, `--r 8`, `--r-lg 12`, `--r-pill`, `--r-round 50%` | 1, 3 → xs · 10 → r · 14 → lg · la bandeja de dados (20) queda como token propio |
| Alturas | `--touch 44`, `--row-lg 52` | los controles de 32–40 px pasan a 44 de toque |

Los títulos (pantalla, sección, panel, hoja inferior y nombre de tarjeta) van todos a `--fs-lg`: la jerarquía la dan Cinzel, las mayúsculas y el filete, no el tamaño.

### 1.2 Tablet
- Los `@media (min-width: 600px)` quedan para el layout (rejillas, columnas, paneles fijos).
- Los ajustes de tamaño que siguen haciendo falta en tablet eligen otro token (`.save-row { font-size: var(--fs-md) }`), sin números.
- Las cifras crecen en tablet redefiniendo `--fs-fig` y `--fs-fig-xl` en el `@media` de `tokens.css`.
- Fuera los `!important` de `.sg-stats`, `.slots-row` y `.turn-btn`.

### 1.3 Ritmo y botones en renglón
- Espaciado solo con `--s1…--s8`, también en `padding` y `margin`. El margen lateral de la pantalla es un token (`--pad-x`), y lo que sangra hasta el borde (baraja, chips) lo usa en vez de repetir `-16px`.
- **Botones de texto** (`.text-btn`, `.tile-close`, `.link-btn`): el toque de 44 px se logra con un `::before` absoluto que amplía el área tocable, sin márgenes negativos. El renglón mide lo que mide su texto.
- **`<SectionHeader>`** (`src/components/ui/SectionHeader.tsx`): título (`h1` o `h2`), icono opcional y acciones a la derecha, centradas en vertical, con el filete doble debajo. Sustituye a `.screen-header`, `.section-header`, `.pane-header` y a la cabecera de `BottomSheet`. La hoja usa su variante con el selector de personaje como título.

### 1.4 Estilos inline a clases
- Todos pasan a clases. Utilidades nuevas para lo que se repetía: `.grow` (`flex: 1; min-width: 0`), `.wrap`, `.gap-*` sobre `.row`, `.empty` (aviso centrado de lista vacía), `.flush` (sin margen).
- Barras de progreso (HP, recursos de clase, preparar) → componente `<Bar value max>`.
- Chips de `ClassPanel` → `.tag`.
- Excepciones justificadas, que se quedan inline:
  - la imagen de la floritura (depende de la clase),
  - las transformaciones del motor de dados (calculadas en cada fotograma),
  - el ancho de las barras de progreso,
  - la posición de la lista desplegable (`Pickers`),
  - las columnas de `.choice-grid` (variables CSS `--cols`).
- `Tile` deja de aceptar `style`.

### 1.5 Color con nombre de función
- Acento: `--accent`, `--accent-strong` (pulsado), `--accent-hi` (parte alta del degradado; se va en la fase 5), `--accent-soft` (fondo tenue), `--accent-line` (borde tenue), `--accent-text`, `--on-accent`, `--accent-rule` (filete interior del botón). Sustituye a `--lapis`, `--lapis-text`, `--on-lapis`, `--track`, `--btn-rule-lapis` y a todos los hex y `rgba` del azul.
- Estados: `--danger`, `--danger-strong`, `--danger-soft`, `--danger-line`, `--on-danger` (unifica `#8A2318` y `#8A2A1A`).
- Oro: `--gold`, `--gold-hi`, `--gold-line`, `--gold-border`, `--gold-text` (`#7A5410`, ~5.5:1 sobre la vitela; sustituye al dorado como texto y al ocre de insignias y avisos), `--rule-soft` y `--gold-wash`.
- Papel y sombras: `--container`, `--container-strong`, `--paper-card`, `--btn-pressed`, `--nav-bg`, `--overlay`, `--shade`, `--shade-warm`, `--vignette`.
- Colores de componentes con su propio token en `tokens.css`: monedas, bandeja de dados.
- `--font-num`: la serif de las cifras (hoy Georgia; se cambia en la fase 5) en un solo sitio.
- `AoeScene` lee el acento con `getComputedStyle` (prepara la fase 2).

### 1.6 Toques mínimos
- Todo lo listado en «Toques bajo 44 px» llega a 44 de área tocable. Lo dibujado puede seguir más chico (punto de la baraja, «i» de información) con el área ampliada.

### 1.7 Control automático
- `src/styles/tokens.test.ts` lee `global.css` y los `.tsx` y falla con:
  - un `font-size`, `gap`, `padding`, `margin` o `border-radius` con un número en px en vez de un token,
  - un color (`#hex`, `rgb()`, `rgba()`) fuera de `tokens.css`,
  - un `style={{…}}` en un `.tsx` fuera de la lista de excepciones.
- El motor de dados (`src/lib/dice/`) y la escena 3D quedan fuera: generan sus estilos y colores en código.

### Criterios de aceptación
- El test de tokens, `npm test` y `npm run typecheck` pasan.
- Cero márgenes negativos para compensar áreas de toque.
- Todos los controles con ≥ 44 px de toque.
- `--compare antes fase-1`: sin regresiones de layout; las diferencias son los redondeos esperados.

### Resultado
- `tokens.css` reescrito con las escalas; `global.css` sin un solo px en tamaños de letra, espacios ni radios, ni colores escritos a mano.
- `SectionHeader` en todas las cabeceras (Hoja, Acciones, Objetos, Reglas, Dados, editor, conjuros, paneles de tablet y hojas inferiores). `Bar` y `CloseButton` nuevos en `Primitives`.
- De ~125 estilos inline quedan solo las excepciones justificadas.
- `.text-btn`, `.link-btn`, `.tile-close` y `.info-btn` amplían su toque con `::after`; los controles de 32–40 px (pestañas, opciones del desplegable, filtros de área, `prep-open`, `compendium-act`, `train-btn`…) pasan a 44.
- `Tile` deja pasar `aria-live` (antes lo descartaba en los paneles de tablet).
- La escena 3D pinta la ficha del lanzador con `--accent`.
- Ajustes tras revisar las capturas:
  - **Botones en `--fs-sm`**: en `--fs-md` «DESCANSO CORTO» y «EXPORTAR TODOS» se partían en dos líneas a 360 px. En Cinzel mayúscula, 12 px se lee como el 13 de antes.
  - **Lista de competencias**: la primera columna pasa de 96 px fijos a `minmax(96px, max-content)`; «HERRAMIENTAS» se pegaba a su valor.
- Cambios visibles esperados: las etiquetas y metadatos suben de 10–11 a 12 px y algunas líneas largas pasan a dos (nota de furia, «Salvación STR o DEX» a 360 px); los títulos de tablet bajan de 24 a 18 px; los puntos de la baraja y los filtros de área son más altos.
- **Excepción a los 44 px**: los puntos de la baraja tienen 44 de alto pero 22 de ancho (caben hasta 12 por fila; la baraja también se pasa deslizando).

## Fase 2 · Color de acento por personaje ✅

- **Paleta** de pigmentos de manuscrito: lapislázuli (por defecto), bermellón, verdigrís, púrpura tiria, siena tostada y tinta de carbón.
- **Valores fijos** por pigmento en `src/data/accents.ts`: los tokens de acento de 1.5, ya comprobados (`--accent-text` ≥ 4.5:1 sobre `--bg` y sobre `--container`; `--on-accent` ≥ 4.5:1 sobre `--accent`). No se usa `color-mix()`, para no depender de la versión del WebView de Android. Un test comprueba los contrastes.
- **Modelo**: `Character.accent?: AccentId`. Opcional: los guardados siguen en lapislázuli sin migrar. Se exporta e importa con el personaje.
- **Aplicación**: las variables se ponen en `.app` según el personaje activo. En el editor, las del personaje que se edita (se ve el cambio en vivo).
- **Selector**: muestras en Identidad del editor, botones con el estilo de la app, con el nombre del pigmento.
- **Fuera del CSS**: la escena 3D usa el acento para el lanzador. La barra de estado de Android (`<meta name="theme-color">`) sigue el acento. Los dados conservan sus colores por tipo.
- **Tarjetas de la lista de personajes**: el círculo del nivel en el color de cada uno, para distinguirlos.

Criterio: con cada pigmento, la hoja, las acciones, el editor y un compendio se leen bien (capturas de los 6).

### Resultado

- Paleta en `src/data/accents.ts` (`ACCENTS`, `accentVars`) con su test de contraste: todos los pigmentos dan ≥ 4,5:1 como texto sobre la vitela y sobre un botón pulsado, y la crema da ≥ 4,5:1 sobre el acento, su tono oscuro y su tono claro. El lapislázuli coincide con `tokens.css` (lo comprueba el test).
- Las variables van en `<html>` y no en `.app`: las hojas inferiores y los desplegables se dibujan en un portal fuera de `.app`. Lo hace `useAccent` (`src/lib/useAccent.ts`): `App` pone el del personaje activo y el editor el del borrador.
- Selector «Color» bajo el nombre, en Identidad: 2 columnas en teléfono y 3 en tablet, cada opción con su muestra.
- La migración descarta un acento desconocido (de un archivo importado); los guardados sin acento siguen en lapislázuli.
- `npm run shots -- <tanda> --accent <id>` captura con todos los personajes en ese color. Revisadas las 6 tandas en teléfono: hoja, acciones, editor, lista de personajes y compendio.
- **Pendiente para la fase 3**: algunas florituras de clase llevan detalles en azul lapislázuli (las estrellas del mago), que no siguen el acento. Al separar los SVG en la fase 3 se pueden pintar con `currentColor`.
- **Límite**: `theme-color` cambia la barra del navegador, pero no la barra de estado de la app Android de Capacitor, que es nativa. Para esa haría falta `@capacitor/status-bar`; queda fuera.

## Fase 3 · Florituras ✅

### 3.1 Alargar las florituras (compendio y páginas altas)
- Cada SVG se divide en tres piezas por lado: **tapa superior**, **tramo medio repetible** y **tapa inferior**.
- Script `scripts/flourishes/split.py`, que por cada clase:
  1. Elige en cada lado una franja con un número entero de periodos del tallo.
  2. Comprueba que el tallo entra y sale a la misma x y con la misma pendiente, para que no se note la unión.
  3. Recorta los motivos (`g`, `circle`) que cruzan los bordes de la franja y deja 1–2 motivos de la clase dentro del tramo.
  4. Escribe `src/assets/flourishes/<clase>/{top,mid,bottom}-{left,right}.svg`.
- `Parchment.tsx` pinta tapas fijas arriba y abajo y entre ellas el tramo con `background-repeat: round` (escala el tramo para que entre un número entero y no quede cortado).
- Las páginas bajas (menos alto que las dos tapas) se ven como hoy: las tapas se solapan con el recorte actual.
- Primero **una clase** (mago) de prueba. Si la unión no se nota, las 12.
- Alternativa descartada: `border-image` 9-slice con `round`. Los diseños son asimétricos y se meten demasiado hacia dentro.

### 3.2 Títulos y contraste
- **Zona despejada** tras el título: `mask-image` con un degradado radial en las capas superiores que aclara el nudo justo detrás del `h1`. La forma de la máscara se ajusta a la cabecera común (fase 1.3).
- Halo sutil del color de la vitela en `h1` y `h2` de sección (`text-shadow` de 1–2 capas).
- Margen lateral del teléfono 16 → 20 px, para que los `h2` y los bordes de los recuadros no caigan sobre el tallo.
- Contenedores más opacos (`--container` de 0.48 a 0.62–0.7, decidido para esta fase). Sin `backdrop-filter`, que es caro en el WebView.

### 3.3 Limpieza de los SVG
- Quitar o rediseñar los puntos azules de las esquinas (un remate dorado intencionado si se quiere conservar algo).
- Reducir el peso (40–56 kB cada uno): menos puntos por polilínea, o curvas en vez de cientos de `L`.

Criterio: compendio de conjuros en las 12 clases con floritura en todo el largo y sin uniones visibles. Ningún título se cruza con trazo denso.

### Resultado

- `scripts/flourishes/split.mjs` (en Node y no en Python: usa el Chromium de Playwright para medir la caja de cada motivo con sus transformaciones). Los originales pasan a `scripts/flourishes/source/`. Por clase y lado escribe tapa superior, tramo y tapa inferior en `src/assets/flourishes/<clase>/`, y los altos en `pieces.json`.
- El corte del tramo se elige donde el tallo vuelve a la misma x (< 0,4) y pendiente, con el menor número de motivos cruzando el corte: 0–2 motivos quitados por lado y 17–41 dentro de cada tramo. Los tramos miden entre 140 y 278 unidades.
- Las tapas se solapan 14 unidades con el tramo para no cortar los motivos que asoman. `Parchment` pinta una columna flex por lado: tapa, tramo con `round` y tapa. En una página más baja que las dos tapas, las tapas se encogen y se recortan, como antes.
- **Acento en las florituras**: cada pieza se separa en oro (imagen) y lo que iba en lapislázuli (máscara pintada con `--accent`), así las estrellas del mago o las notas del bardo siguen el color del personaje. Los detalles en crema del brujo se recortan de la máscara.
- Quitados los puntos azules de las cuatro esquinas.
- Peso: polilíneas simplificadas (Ramer–Douglas–Peucker, 0,3 px) y sin atributos por defecto. Con gzip, el total baja de 71 a 47 kB.
- 3.2: el nudo de la esquina se aclara tras el título (`--title-clear`, máscara radial). Los títulos de sección llevan halo (`--halo`). `--pad-x` sube a 20 px en teléfono y `--container` a 0,66 (`--container-strong` a 0,84, para que los botones sigan destacando sobre los recuadros).
- Revisadas las uniones de las 12 clases (tres tramos seguidos), el compendio en teléfono y en tablet, y las páginas cortas. Las capturas están en `shots/fase-3`, comparadas con `shots/fase-1` en `shots/comparar.html`.
- **Límite**: una página apenas más alta que las dos tapas estira o encoge el tramo hasta ±50 % (con `round` entra 1 vez). Con dos o más tramos la deformación baja a ±25 % o menos.

## Fase 4 · Dados en teléfono ✅

Recomendado, combinado:
1. **Barra de lanzar fija** (`position: sticky` al pie de la pantalla, encima de la barra inferior), con total, modificador compacto (− +0 +) y **Lanzar**. Siempre al alcance del pulgar. La tarjeta del resultado queda para el desglose.
2. **Tocar la bandeja también lanza**, con un aviso discreto «Toca la mesa para lanzar» cuando hay dados y nada lanzado.
3. **Bandeja que se adapta al alto**: `height: clamp(170px, 32dvh, 270px)`, escalada con `zoom` como en tablet (la física sigue en su escala de 320 px).
4. **Selector de dados en una fila de 8 fichas** de ~64 px: tocar suma, mantener pulsado o deslizar resta; contador en la esquina de la ficha. Ahorra ~90 px.
5. **Modos** (Normal / Ventaja / Desventaja) como un segmentado más bajo; el aviso de los dos d20 va dentro del botón deshabilitado y no en una línea aparte.

Opcionales: vibración corta al asentarse (Capacitor Haptics) y agitar para lanzar (`devicemotion`, desactivable).

Criterio: a 360×740 se eligen los dados, el modificador y el modo y se lanza sin desplazar. En tablet nada empeora.

### Resultado
- Sin desplazar a 360×640, 360×740 y 390×844, también tras lanzar con el historial a la vista. Antes, a 360×740, Lanzar terminaba en el píxel 786 de 680 visibles.
- **Bandeja**: en vez de `32dvh`, el alto libre de la pantalla (`100dvh` menos las zonas seguras y unos 400 px del resto), entre 170 y 270 px: a 740 px de alto queda en 270 y a 640 en 240. El zoom se calcula midiendo la bandeja (`ResizeObserver`), así vale igual en teléfono y en tablet.
- **Barra de lanzar**: siempre al pie en teléfono (la pantalla ocupa todo el alto visible); en tablet va tras las fichas, porque la bandeja ya llena el ancho (hasta 560 px de alto) y quedaba un hueco grande.
- **Fichas**: tocar añade y mantener pulsado (450 ms) quita, repitiendo cada 300 ms. Se dejó fuera **deslizar para quitar**: choca con el desplazamiento de la página. El aviso «Toca un dado para añadirlo y mantenlo pulsado para quitarlo» ocupa el lugar del desglose hasta la primera tirada. Si la mesa está llena, las fichas vacías se atenúan, pero se puede seguir quitando.
- **Modos**: segmentado de 42 px; los deshabilitados llevan «con 2 d20» dentro.
- **Opcionales** (vibración al asentarse y agitar para lanzar): no se hicieron. La vibración necesita `@capacitor/haptics`.

## Fase 5 · Menos «hecho con IA» y pulido de los gráficos ✅

### 5.1 Tipografía
- **Texto**: Inter → una humanista con carácter que combine con el manuscrito. Candidata: **Alegreya Sans** (400, 500, 700). Probar también Source Sans 3 y Fira Sans si la legibilidad a 11–12 px no convence.
- **Números**: Georgia → una serif con cifras claras, incluida en el paquete. Candidata: **Alegreya** con `font-variant-numeric: lining-nums tabular-nums`. También en el motor de dados.
- **Cinzel** solo en títulos y nombres. Las etiquetas de los botones pasan al texto en versalitas (`font-variant-caps: all-small-caps`) o a Cinzel sin mayúsculas forzadas, según cómo se vea.
- Comprobar tamaño del paquete: hoy Cinzel 700 + Inter 400/600/700.

### 5.2 Menos cajas y menos mayúsculas
- Recuadro solo para bloques de datos e interactivos (HP, AC, atributos, paneles de clase, tarjetas, filas de lista). Los grupos de texto (rasgos, ataques, ficha de una regla, decisiones del asistente de nivel) se separan con filetes.
- **Nunca recuadro dentro de recuadro**: `.rule-stat`, `.spell-text`, `.levelup-decision .tile`, `.ability-edit.key`.
- Mayúsculas espaciadas solo en las etiquetas de datos (HP, AC, STR…). Las cabeceras de sección pasan a versalitas con una marca dorada.

### 5.3 Controles
- Filtros: píldoras → pestañas con subrayado (filtros de una sola elección) o segmentado de esquina recta (opciones), con `--r` en toda la app.
- Botón principal: color plano con filete de oro, sin degradado. Pulsado con `--accent-strong` y sombra interior.
- Interruptor, contador y casillas de muerte con el mismo lenguaje (filete de oro, pigmento lleno).

### 5.4 Gráficos propios (`src/assets/ui/`)
- **Separador de sección**: filete con rombo central (SVG reutilizable) en lugar del `3px double`.
- **Esquinas ornamentadas** (máscara SVG) solo en los paneles principales de la hoja y en las tarjetas de la baraja.
- **Marcas de competencia** en SVG: rombo vacío, lleno, doble (pericia) y medio (polivalencia). Sustituyen a ● ○ ◆ ◐ en la hoja, el editor y las salvaciones.
- **Iconos de la barra inferior** con estilo de grabado, y la pestaña activa marcada como un marcapáginas que cuelga del borde.
- **Inicial iluminada** (primera letra en Cinzel, color de acento, con filete) en la ficha de conjuros y reglas.
- **Hoja inferior** (`.sheet`): borde superior de papel recortado y un asa dorada.
- Chevrones, cerrar, más y menos dibujados en SVG con el mismo trazo (hoy mezcla «×», «▾», «−» de texto y SVG).

### 5.5 Sin «·» como separador en el texto
El punto medio separa casi todo (98 usos en 31 archivos) y es otro rasgo de texto generado. Se reemplaza según el caso:
- **Metadatos** (escuela, nivel, tiempo; tipo, coste, peso; tamaño y velocidad): comas, como se escribiría a mano. «Evocación, nivel 3, 1 acción».
- **Etiqueta con valor** («Trasfondo · Sabio», «Habilidades · DEX», «Sintonía · 2 / 3»): dos piezas, la etiqueta en versalitas y el valor en texto normal, o dos puntos donde es una sola línea.
- **Botones con consecuencia** («Usar · gasta un punto», «Lanzar · marca acción adicional»): la acción arriba y la consecuencia debajo en pequeño (`.btn small`), con datos separados en vez de un texto partido por «·».
- **Frases** (avisos, notas de clase): puntos y comas normales.
- Los comentarios de código no cuentan. Un test impide que vuelva a aparecer «·» en los textos de `src/`.

Criterio: revisión a ojo con la lista de rasgos del diagnóstico; ninguno sigue presente en la hoja, las acciones ni el compendio.

### Resultado
- **Tipografía**: se probaron Alegreya Sans, Source Sans 3 y Fira Sans a 12 y 14 px. Alegreya Sans quedaba pequeña (ojo medio bajo) y con cifras de estilo antiguo; se eligió **Source Sans 3**. Cifras en **Alegreya** (lining, tabular). Sin peso 500. Inter se quitó del paquete.
- **Mayúsculas**: `<Label>` pasó a cabecera (`.heading`, Cinzel con rombo); 16 cabeceras que usaban `className="label"` también. Botones, títulos y botones de turno sin `text-transform`; insignias y botones de texto en versalitas. En teléfono los botones de turno quedan a 12 px para que quepa «Adicional».
- **Recuadros**: `.rule-stat` con filete a la izquierda, `.spell-text` con filete arriba, `.ability-edit.key` subrayado.
- **Controles**: filas de filtros como pestañas con subrayado (la parte del turno usada se tacha); el resto de opciones con `--r`; primario plano; interruptor con filete de oro; contadores en rombo; casillas de muerte cuadradas.
- **Gráficos**: los de 5.4, con dos cambios: las esquinas son un `border-image` en nueve cortes y no una máscara (las esquinas quedan fijas y los lados se estiran), y esos recuadros pierden el radio. Nuevos casos de captura: ficha de un conjuro y texto completo de una regla.
- **Separadores**: 70 textos reescritos. `ActionUse` gana `note` (la consecuencia) para no partir la etiqueta. El subtítulo del personaje es «Bárbaro (Senda del Berserker), Orco». Queda un «·» en `migrate.ts`, que lee subtítulos antiguos.
- La prueba que recorre todas las combinaciones de acciones (~4 s) tiene límite propio de 20 s: en la suite en paralelo pasaba de los 5 s.
- Pendiente de probar en el equipo: legibilidad de Source Sans 3 a 12 px en Android y la máscara del borde de papel en el WebView.

## Fase 6 · Idioma y cierre ✅

- **ES/EN** como segmentado fijo en la cabecera de Reglas (y en Hoja › Clase), siempre en el mismo sitio. Fuera de la fila de filtros.
- **Pestañas de Reglas**: desplazables con el mismo tamaño de letra que el resto, o con icono y texto corto. No bajar a 11.5 px.
- `hyphens: auto` en los bloques con `lang`; `text-wrap: balance` en los títulos en Cinzel.
- Corregir el error de `RichText` con las citas en Markdown (ver diagnóstico), si no se arregló antes.
- Capturas finales en ES y EN de todo, y `--compare antes final`.
- Actualizar `docs/DESIGN.md`: tokens, acento por personaje, florituras en tres piezas, dados, tipografía.

### Resultado
- **ES/EN**: el idioma pasa a un estado compartido (`useSyncExternalStore`), así que basta un selector: en la cabecera de Reglas para los cinco compendios, en la de Conjuros de Acciones junto a Preparar y en Hoja › Clase. Es un segmentado compacto. Las filas de filtros quedan solo con filtros.
- **Pestañas de Reglas** a 14 px: con Source Sans 3 caben a 360 px sin desplazar (medido: ninguna desborda).
- `hyphens: auto` en párrafos, listas y definiciones dentro de un bloque con `lang` (no en `<html>`); `text-wrap: balance` en los títulos.
- **Citas del Manual**: `RichText` lee los bloques «>» como cita (filete dorado, sin caja) con las mismas reglas por dentro, y «### Título» como encabezado. Test nuevo.
- Capturas finales en `shots/final` (ES y EN, 92) y `--compare antes final` en `shots/comparar.html`.
- `docs/DESIGN.md` se fue actualizando en cada fase; en esta, la parte de idioma.
- Pendiente fuera del plan: probar en el Tab S6 Lite y en un teléfono (fuentes a 12 px, `dvh` y zonas seguras de la bandeja de dados, máscara del borde de papel, guionado en el WebView) y, si se quiere que la barra de estado de Android siga el acento, `@capacitor/status-bar`.

## Orden y riesgos

**0 → 1 → 2 → 3 → 4 → 5 → 6.** La fase 1 es la más grande y la más mecánica: commits pequeños por pantalla, con capturas. Las fases 2 y 5 dependen de sus tokens. Las fases 3 y 4 son independientes entre sí y se pueden adelantar.

| Riesgo | Mitigación |
|---|---|
| Uniones visibles en el tramo repetido de las florituras | Probar con una clase antes de las 12; el script verifica x y pendiente del tallo |
| Redondeos de la fase 1 que cambian alturas y rompen layouts justos (dados, fila de turno) | Capturas a 360 px de todo y comparación |
| Nueva fuente menos legible a 11–12 px en Android | Probar en el equipo antes de cambiarla en todo |
| Colores de acento con poco contraste | Valores fijos y test de contraste |
| `zoom` y `dvh` en WebView antiguos | Capacitor 8 pide un WebView reciente; comprobar en el Tab S6 Lite |

## Referencias

- Rasgos de interfaces hechas con IA: [saasui.design](https://www.saasui.design/blog/saas-ui-looks-ai-generated), [DEV — AI-generated UI curse](https://dev.to/a_shokn/how-to-break-the-ai-generated-ui-curse-your-guide-to-authentic-professional-design-2en), [The Fountain Institute](https://www.thefountaininstitute.com/blog/signs-vibe-coded-ui), [uxdesign.cc — de-slopify](https://uxdesign.cc/how-to-de-slopify-your-designs-4c40c57c1dc9).
- `border-image` y `round`: [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/border-image-repeat), [CSS-Tricks](https://css-tricks.com/almanac/properties/b/border-image-source/).
- Temas de color: [web.dev — color themes with Baseline CSS](https://web.dev/articles/baseline-in-action-color-theme), [Chrome — color-mix()](https://developer.chrome.com/docs/css-ui/css-color-mix).
- Apps de dados (botón y agitar, vibración al asentarse): [Dice Roller: Shake to Roll](https://apps.apple.com/app/id6787748894), [Dice Roller 3D](https://apps.apple.com/us/app/id6743621583).
