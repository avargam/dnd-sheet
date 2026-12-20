# Plan: calidad de interfaz y estética

Pasada de calidad visual sobre la app. Rama: `feat/calidad-ui`.
Estado: **fase 0 hecha**. La fase 1 espera correcciones (ver «Decisiones abiertas»).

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

## Fase 1 · Tokens y limpieza

Objetivo: que toda medida salga de una escala con nombre. Visualmente debería verse casi igual; los cambios visibles son los redondeos y los arreglos de toque.

### 1.1 Escalas en `tokens.css`

| Grupo | Tokens propuestos | Valores actuales que absorben |
|---|---|---|
| Letra | `--fs-xs 11`, `--fs-sm 12`, `--fs-md 14`, `--fs-lg 16`, `--fs-xl 18`, `--fs-2xl 22`, `--fs-3xl 28`, `--fs-4xl 36` | 10 → xs · 11.5 → xs · 13 → sm o md · 15 → md o lg · 17 → lg o xl · 19, 20, 21 → xl o 2xl · 24, 26 → 2xl o 3xl · 30, 34 → 3xl o 4xl · 40, 48 (dados) → `--fs-display` aparte |
| Espaciado | `--sp-1 2`, `--sp-2 4`, `--sp-3 6`, `--sp-4 8`, `--sp-5 12`, `--sp-6 16`, `--sp-7 24` | 1 → 2 · 3, 5 → 4 o 6 · 9, 10 → 8 o 12 · 14 → 12 o 16 · 20, 28 → 24 |
| Radios | `--r-xs 4`, `--r-sm 6`, `--r 8`, `--r-lg 12`, `--r-pill 999px` | 1, 3 → xs · 10 → r o lg · 14, 20 → lg |
| Alturas | `--touch 44`, `--row 44`, `--row-lg 52`, `--mark 24` (lo dibujado dentro de un toque mayor) | 40, 36, 34, 32 → 44 de toque · 20, 26, 30 → marcas |
| Interlineado | `--lh-tight 1.15`, `--lh 1.4`, `--lh-text 1.5` | 1, 1.05, 1.15, 1.35, 1.4, 1.45, 1.5 |

Decisión de redondeo caso a caso, mirando la captura: el 13 de un texto de cuerpo va a 14; el 13 de una etiqueta, a 12.

### 1.2 Tablet con un factor, no con 40 ajustes
- `--scale: 1` en teléfono y `1.15` desde 600 px; los tokens de letra se calculan con él (`--fs-md: calc(14px * var(--scale))`).
- Se borran los `font-size` repetidos dentro de los `@media (min-width: 600px)`. Quedan solo los cambios de layout (rejillas, columnas).
- Fuera los `!important` de `.sg-stats`, `.slots-row` y `.turn-btn`: se resuelven con clases en vez de estilos inline.

### 1.3 Ritmo vertical y botones en renglón
- Dos espacios fijos: entre bloques de pantalla (`--stack`: 8 teléfono, 12 tablet) y dentro de un recuadro (`--stack-in`: 4–6).
- **Botón de texto en cabecera** (`.text-btn`): el toque de 44 px se logra con un `::before` absoluto que amplía el área tocable, sin márgenes negativos. El renglón mide lo que mide su texto.
  - Lo mismo para `.tile-close`, `.link-btn`, `.prep-open` y `.concentration .text-btn`.
- **Cabeceras** (`.screen-header`, `.section-header`, `.pane-header`) en un solo componente `<SectionHeader title actions>` con la misma alineación (línea base del título con la de las acciones).
- Filas de lista: una sola altura (`--row-lg`) y el mismo padding lateral en objetos, reglas, compendio, personajes y preparar.

### 1.4 Estilos inline a clases
- `SheetScreen.tsx`: subtítulo del nombre, fila de inspiración y nivel, AC/INIC/SPEED (3 veces el mismo estilo), fila de turno, descansos.
- Barras de progreso (HP en `SheetScreen`, recursos en `ClassPanel`, `prep-bar`) → componente `<Bar value max>`.
- Chips de `ClassPanel` → `.tag`.
- `RestDialog`, `LevelUpSheet`, `ItemsScreen`, `ItemForm`, `PrepareSheet`, compendios: revisar uno por uno. Lo que es layout puntual puede quedar con tokens (`style={{ gap: "var(--sp-3)" }}`); un número a mano, no.
- `Tile` y `Gems` dejan de aceptar `style` donde no haga falta.

### 1.5 Color con nombre de función
- Acento: `--accent`, `--accent-strong` (pulsado), `--accent-soft` (fondo tenue 10–16 %), `--accent-text` (texto, ≥ 4.5:1), `--on-accent`, `--accent-rule` (filete interior del botón). Sustituye a `--lapis`, `--lapis-text`, `--on-lapis`, `--track`, `--btn-rule-lapis` y todos los hex y `rgba` del azul.
- Estados: `--danger` y `--danger-soft` (unifica `#8A2318` y `#8A2A1A` con su fondo `#F6E3D6` y su borde `#D9A58C`), `--note` (el ocre `#7A5410` de insignias y avisos).
- Oro: `--gold` (relleno, filetes), `--gold-border`, y `--gold-text` nuevo, un ocre más oscuro con ≥ 4.5:1 para texto.
- Filetes tenues: `--rule-soft` (las ~8 variantes `rgba(184, 134, 43, .25/.3/.35/.55)`).
- `AoeScene` lee el acento con `getComputedStyle` (prepara la fase 2).

### 1.6 Toques mínimos
- Todo lo listado en «Toques bajo 44 px» llega a 44 de área tocable. Lo dibujado puede seguir más chico (punto de la baraja, «i» de información) con el área ampliada por `::before` o padding.

### 1.7 Control automático
- Test de vitest que lea `global.css` y los `.tsx` y falle con `font-size`, `gap`, `border-radius` o colores hex escritos a mano fuera de `tokens.css` (con una lista corta de excepciones: dados, monedas).

### Criterios de aceptación
- Sin `font-size` en px fuera de `tokens.css`; sin hex fuera de `tokens.css` y las excepciones.
- Cero márgenes negativos para compensar áreas de toque.
- Todos los controles con ≥ 44 px de toque.
- `npm test` y `npm run typecheck` pasan.
- `--compare antes fase-1`: sin regresiones de layout; las diferencias son redondeos esperados.

### Decisiones abiertas (para corregir antes de empezar)
1. **Escala de letra**: ¿8 pasos como arriba, o menos (p. ej. 11 / 13 / 15 / 18 / 22 / 28 / 36)?
2. **Tablet**: ¿factor único (`--scale`), o mantener tamaños elegidos a mano para tablet?
3. **Renombrar `--lapis` → `--accent`** ya en esta fase (recomendado, prepara la 2), o dejarlo para la fase 2.
4. **`<SectionHeader>`**: ¿unificar las tres cabeceras en un componente, o solo igualar el CSS?
5. **Alcance de los inline**: ¿todos, o solo los que llevan números a mano?
6. **Test de tokens**: ¿lo quieres, o basta con revisarlo a mano?
7. **Opacidad de los contenedores** (0.48 → 0.62–0.7): técnicamente es de la fase 3, pero afecta a todo. ¿Aquí o allá?

## Fase 2 · Color de acento por personaje

- **Paleta** de pigmentos de manuscrito: lapislázuli (por defecto), bermellón, verdigrís, púrpura tiria, siena tostada y tinta de carbón.
- **Valores fijos** por pigmento en `src/data/accents.ts`: los 6 tokens de 1.5, ya comprobados (`--accent-text` ≥ 4.5:1 sobre `--bg` y sobre `--container`; `--on-accent` ≥ 4.5:1 sobre `--accent`). No se usa `color-mix()`, para no depender de la versión del WebView de Android. Un test comprueba los contrastes.
- **Modelo**: `Character.accent?: AccentId`. Opcional: los guardados siguen en lapislázuli sin migrar. Se exporta e importa con el personaje.
- **Aplicación**: las variables se ponen en `.app` según el personaje activo. En el editor, las del personaje que se edita (se ve el cambio en vivo).
- **Selector**: muestras en Identidad del editor, botones con el estilo de la app, con el nombre del pigmento.
- **Fuera del CSS**: la escena 3D usa el acento para el lanzador. La barra de estado de Android (`<meta name="theme-color">`) sigue el acento. Los dados conservan sus colores por tipo.
- **Tarjetas de la lista de personajes**: el círculo del nivel en el color de cada uno, para distinguirlos.

Criterio: con cada pigmento, la hoja, las acciones, el editor y un compendio se leen bien (capturas de los 6).

## Fase 3 · Florituras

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
- Contenedores más opacos (ver decisión 7 de la fase 1). Sin `backdrop-filter`, que es caro en el WebView.

### 3.3 Limpieza de los SVG
- Quitar o rediseñar los puntos azules de las esquinas (un remate dorado intencionado si se quiere conservar algo).
- Reducir el peso (40–56 kB cada uno): menos puntos por polilínea, o curvas en vez de cientos de `L`.

Criterio: compendio de conjuros en las 12 clases con floritura en todo el largo y sin uniones visibles. Ningún título se cruza con trazo denso.

## Fase 4 · Dados en teléfono

Recomendado, combinado:
1. **Barra de lanzar fija** (`position: sticky` al pie de la pantalla, encima de la barra inferior), con total, modificador compacto (− +0 +) y **Lanzar**. Siempre al alcance del pulgar. La tarjeta del resultado queda para el desglose.
2. **Tocar la bandeja también lanza**, con un aviso discreto «Toca la mesa para lanzar» cuando hay dados y nada lanzado.
3. **Bandeja que se adapta al alto**: `height: clamp(170px, 32dvh, 270px)`, escalada con `zoom` como en tablet (la física sigue en su escala de 320 px).
4. **Selector de dados en una fila de 8 fichas** de ~64 px: tocar suma, mantener pulsado o deslizar resta; contador en la esquina de la ficha. Ahorra ~90 px.
5. **Modos** (Normal / Ventaja / Desventaja) como un segmentado más bajo; el aviso de los dos d20 va dentro del botón deshabilitado y no en una línea aparte.

Opcionales: vibración corta al asentarse (Capacitor Haptics) y agitar para lanzar (`devicemotion`, desactivable).

Criterio: a 360×740 se eligen los dados, el modificador y el modo y se lanza sin desplazar. En tablet nada empeora.

## Fase 5 · Menos «hecho con IA» y pulido de los gráficos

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

Criterio: revisión a ojo con la lista de rasgos del diagnóstico; ninguno sigue presente en la hoja, las acciones ni el compendio.

## Fase 6 · Idioma y cierre

- **ES/EN** como segmentado fijo en la cabecera de Reglas (y en Hoja › Clase), siempre en el mismo sitio. Fuera de la fila de filtros.
- **Pestañas de Reglas**: desplazables con el mismo tamaño de letra que el resto, o con icono y texto corto. No bajar a 11.5 px.
- `hyphens: auto` en los bloques con `lang`; `text-wrap: balance` en los títulos en Cinzel.
- Corregir el error de `RichText` con las citas en Markdown (ver diagnóstico), si no se arregló antes.
- Capturas finales en ES y EN de todo, y `--compare antes final`.
- Actualizar `docs/DESIGN.md`: tokens, acento por personaje, florituras en tres piezas, dados, tipografía.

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
