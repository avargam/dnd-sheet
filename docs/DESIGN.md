# Decisiones de diseño

## Alcance (importante)
- La app **solo reemplaza la hoja de personaje**. No reemplaza los dados físicos y no usa información de rivales (nada de porcentajes de acierto).
- Usar una acción **solo** modifica recursos (*slots* de conjuro, usos, etc.) y marca que se usó la acción en el turno.
- El modo de dados existe pero **no es el foco** y no está conectado al resto de la app.
- Cálculos integrados con los stats: CD de conjuros/rasgos, salvaciones propias, CD de agarrar/empujar, etc.
- Reglas: D&D **2024**, solo las 12 clases base (sin artífice).

## Estética: "Manuscrito iluminado"
- Fondo de pergamino texturizado (`src/assets/parchment.svg`), florituras orgánicas en los bordes **debajo** de los contenedores.
- El pergamino **se desplaza con el contenido** como un papel: la página es el contenedor con scroll. La textura se repite en vertical sin costuras (`stitchTiles`) y la viñeta es CSS.
- Las florituras se pintan por columnas, una por lado: tapa superior, tramo del tallo que se repite (`background-repeat: round`) y tapa inferior, así la enredadera llega de arriba abajo en páginas de cualquier alto. Cada tapa se queda solo con su esquina: los huecos que el original deja entre la esquina y el tallo largo los llena el tramo, y un conector une el tallo de la esquina con el del tramo. El tramo se estira con `preserveAspectRatio="none"`: si no, `round` lo centraría en su baldosa y dejaría cortes entre repeticiones. En una página más baja que las dos tapas, las tapas se recortan. Lo que iba en lapislázuli se pinta como máscara en `--accent` y sigue el color del personaje. Tras el título de la pantalla el nudo de la esquina se aclara (`--title-clear`) y los títulos llevan un halo del color de la vitela (`--halo`).
- Botones: marco dorado con filete interior y etiqueta en Cinzel **sin mayúsculas forzadas** (sus minúsculas son versalitas); primario en el color de acento **plano** con filete de oro; recurso gastado en tinta apagada con borde punteado. Si el botón marca o gasta algo, va en dos líneas (`.btn.stacked`): la acción y, debajo en versalitas, la consecuencia (`ActionUse.note`).
- **Mayúsculas espaciadas solo en etiquetas de un dato** (`.label`: HP, AC, STR, campos de formulario). Las cabeceras de grupo (`<Label>`, `.heading`) van en Cinzel con un rombo dorado; un valor junto a una etiqueta o cabecera va en `.label-value`, en texto normal.
- **Nunca recuadro dentro de recuadro**: dentro de un recuadro, los grupos se separan con filetes. Filtros de una sola elección como pestañas con subrayado; opciones y chips con `--r` (sin píldoras).
- **Sin «·» como separador** en los textos (lo comprueba `tokens.test.ts`): comas en los metadatos, dos piezas o dos puntos en «etiqueta: valor», puntos y comas en las frases, dos líneas en los botones.
- Gráficos propios en `src/assets/ui/`: filete con rombo bajo los títulos (`rombo.svg`), esquinas ornamentadas en nueve cortes (`marco.svg`, con `border-image`) solo en HP, el panel de clase y las tarjetas de la baraja, borde de papel recortado de la hoja que sube (`borde-papel.svg`, máscara) con asa dorada, y chevrón de los plegables (`chevron.svg`). Iconos de controles en `components/ui/Icon.tsx` (cerrar, chevrones, más, menos, marcas de muerte) con un solo trazo; marcas de competencia en `ProfMark.tsx` (rombo vacío, medio, lleno y doble). Barra inferior con iconos de contorno y trama fina; la pestaña activa lleva una cinta de marcapáginas. El texto de un conjuro y el de una regla empiezan con inicial iluminada (`.illuminated`).
- Paleta: vitela `#F1E7CC`, tinta `#23201A`, oro `#A97A1F` / filete `#B8862B` y un acento (`--accent`) que elige cada personaje.
- **Acento por personaje** (`src/data/accents.ts`): seis pigmentos de manuscrito (lapislázuli por defecto, bermellón, verdigrís, púrpura tiria, siena tostada y tinta de carbón), con valores fijos (sin `color-mix()`) y contrastes comprobados en `accents.test.ts`. `useAccent` pone las variables `--accent*` en `<html>` (llegan también a las hojas, que se dibujan en un portal) y la barra del navegador (`theme-color`) lo sigue. En el editor se ve en vivo; en la lista de personajes, el círculo del nivel va en el color de cada uno. Los dados conservan sus colores por tipo.
- Contenedores semitransparentes (`--container`, 66 %: la enredadera no se lee a través), margen lateral de 20 px en teléfono (el tallo queda fuera de los recuadros), radio 8 px, borde dorado 1 px. Todas las cabeceras (pantallas, secciones, paneles y hojas) son el mismo componente `SectionHeader`: título, acciones a la derecha y un filete dorado con rombo central debajo.
- Tipografía: **Cinzel** (títulos, cabeceras y botones), **Source Sans 3** (texto; 400, 600 y 700) y **Alegreya** para las cifras (`--font-num`, con cifras alineadas y tabulares, también en el motor de dados). Todas van en el paquete (`@fontsource`): Georgia no existe en Android.
- **Tokens** (`src/styles/tokens.css`): todo tamaño de letra, espacio, radio y color de la app sale de ahí, y `src/styles/tokens.test.ts` lo comprueba.
  - Texto en **tres tamaños**: `--fs-sm` 12 (etiquetas, metadatos, botones), `--fs-md` 14 (texto, controles) y `--fs-lg` 18 (títulos). Las cifras grandes en serif tienen su escala aparte: `--fs-fig` (HP, AC, atributos) y `--fs-fig-xl` (total de los dados), más grandes en tablet.
  - Espacios `--s1…--s8` (2, 4, 6, 8, 12, 16, 24, 32 px); margen lateral de la pantalla `--pad-x`. Radios `--r-xs` a `--r-lg`; `--r-pill` solo para insignias y el asa.
  - Colores con nombre de función: `--accent*` (acento), `--gold*`, `--danger*`, papel y sombras.
  - Sin estilos inline en los componentes, salvo valores calculados en tiempo de ejecución (floritura de la clase, motor de dados, ancho de una barra, posición del desplegable, columnas de `.choice-grid`, el acento de otro personaje con `accentVars`).
  - En tablet, los `@media` reorganizan el layout y, donde hace falta, eligen otro token; no escriben números.
- Toques de 44 px como mínimo (los botones de texto y los × amplían su área con `::after`, sin márgenes negativos; los puntos de la baraja tienen 44 de alto pero no de ancho, porque caben hasta 12 en una fila y la baraja también se pasa deslizando). Frames de referencia: 390 × 844 (teléfono) y 800 × 1232 (tablet vertical, Tab S6 Lite).
- Florituras: una por clase, variante "C · crecimiento asimétrico" más el rincón superior izquierdo de la variante "A". El original está en `scripts/flourishes/source/<clase>.svg`; `node scripts/flourishes/split.mjs` lo corta en las piezas de `src/assets/flourishes/<clase>/` (busca dónde el tallo vuelve a la misma x y pendiente para que la unión del tramo no se vea) y anota los altos en `pieces.json`. Si se cambia un original, hay que volver a correrlo.
  Motivos por clase: bárbaro (colmillos, garras, runas), bardo (notas), clérigo (laurel y rayos), druida (enredaderas, bayas, lunas), guerrero (laurel y escudos), monje (nubes, bambú, lotos), paladín (alas y rayos), explorador (pino, roble, plumas), pícaro (hiedra, dagas, llaves), hechicero (fuego), brujo (zarcillos con ojos), mago (estrellas y lunas).

## Nomenclatura
- Las abreviaturas de juego van **siempre en inglés**, en toda la app y en los textos: atributos **STR, DEX, CON, INT, WIS, CHA** (también como claves en el código), **AC**, **HP**, **DC**, **PB**, **ATK**, **SPEED** y **slots** de conjuro. El resto del texto sigue en español.
- Los personajes guardados con las claves antiguas (FUE, DES, SAB, CAR) se migran al leerlos (`src/state/migrate.ts`).

## Personajes
- Tocar el nombre en la hoja abre la lista de personajes: cambiar el activo, crear, editar, importar y exportar (JSON).
- El editor define el personaje (identidad, nivel, atributos, PG máximos, CA, velocidad, salvaciones, habilidades y conjuros conocidos). Lo que cambia en la mesa (PG actuales, recursos, objetos, preparados) se maneja en las pestañas.
- Un personaje nuevo empieza en nivel 1 con la matriz estándar repartida según la clase; los PG sugeridos son el dado entero a nivel 1 y la media hacia arriba después. Al subir de nivel los recursos se recalculan solos.
- **Creación guiada** (que no haga falta el Manual): lo que el Manual deja elegir se pide en el editor como «elige N de…», y al crear, lo pendiente bloquea con el aviso «Falta elegir…» (como el asistente de nivel). Al editar un personaje ya creado solo se avisa.
  - **Atributos**: la base se elige por matriz estándar (− y + intercambian valores), compra por puntos (27, de 8 a 15) o libre. Los aumentos se suman solos y cada uno queda anotado con su fuente (`abilityBoosts`, `src/lib/abilities.ts`): el del trasfondo (+2/+1 sugerido según la clase, o +1/+1/+1), el +1 de las dotes (Resiliente también da la salvación) y las mejoras del asistente de nivel. Cada atributo muestra «base + aumentos»; cambiar el trasfondo o quitar la dote quita su aumento. En los personajes guardados antes, los aumentos que ya estaban sumados a mano solo se describen.
  - **Habilidades** (`src/lib/skillSources.ts`): las dos fijas del trasfondo y lo elegido para la clase (su lista y cantidad del Manual), la especie (Hábil del humano, Sentidos agudos del elfo) y las dotes Hábil y Experto en habilidades se guardan por fuente (`skillPicks`). Al cambiar una fuente se quitan las que daba y se marcan las nuevas; lo que ya da otra fuente no se puede elegir dos veces. La lista completa dice de dónde sale cada competencia («a mano» si no viene de ninguna) y cuenta las pericias de la clase.
- La subclase (desde nivel 3) y la especie se eligen de las listas del Manual 2024 y se guardan aparte; el subtítulo se compone con la clase. Las opciones del editor son botones del estilo de la página, no menús nativos.
- Al crear, **Equipo inicial**: una opción de la clase (A, B… o solo oro) y el equipo del trasfondo o sus 50 po (Manual 2024). Las armas, la armadura y el escudo quedan equipados, y la AC automática ya cuenta esa armadura. Lo que el Manual deja elegir (instrumento, juego, herramientas de artesano) entra como «(a elegir)» para editarlo. Datos: `src/data/startingEquipment.ts`.
- Se guardan en localStorage (`src/state/persist.ts`). Un personaje guardado que no se pueda leer se deja fuera sin perder a los demás, y lo guardado se copia antes en `dnd-sheet:v1:respaldo` (la lista de personajes ofrece exportarlo). Si guardar falla (sin espacio), un aviso pide exportar.
- Lógica: `src/lib/character.ts`; pantallas: `src/screens/character/`.

## Tablet (vertical)
- Objetivo: Samsung Galaxy Tab S6 Lite en vertical. La app Android queda fija en vertical; no hay diseño horizontal.
- Desde 600 px de ancho (`WIDE` en `src/lib/useMediaQuery.ts`, mismos `@media` en el CSS) la app usa todo el ancho. Bajo eso es una columna de hasta 480 px y nada cambia respecto al teléfono.
- Las florituras se pintan por mitades a lo sumo a 560 px de ancho (`--flourish-w`): el trazo no engorda y el centro de los bordes superior e inferior queda libre.
- Hoja: PG junto a CA/VEL, paneles de clase lado a lado, atributos en fila con las salvaciones alineadas debajo y las 18 habilidades siempre visibles (tocar un atributo las resalta y muestra su prueba).
- Reglas y Objetos: lista a la izquierda y el elemento elegido completo en un panel fijo a la derecha (sin modal).
- Acciones y conjuros: dos tarjetas a la vista en cada baraja, ambas activas; en la vista de fichas, tantas columnas como quepan. Dados: bandeja más grande (solo visual) y la barra de lanzar justo tras las fichas. Editor: opciones, atributos y habilidades en más columnas.

## Navegación
Barra inferior con 5 pestañas: **Hoja · Acciones · Objetos · Reglas · Dados**.

## Hoja de personaje — layout único
El layout **no cambia por clase** (decisión explícita). Solo cambia el contenido de dos paneles:

1. Encabezado: nombre, clase/subclase, nivel.
2. Puntos de golpe (− / +).
3. **Panel de clase principal**, ancho (furia, enfoque, forma salvaje, ataque furtivo…).
4. Columna izquierda: 6 atributos (el clave de la clase resaltado).
5. Columna derecha: CA / VEL. → **panel de clase secundario** (*slots* de conjuro, rasgos o maestrías) → salvaciones → habilidades.
6. Fila de turno (acción, adicional, reacción, mover).

Definición de paneles por clase: `src/data/classes.ts`. Referencias: `docs/design-refs/screens/Hoja*.dc.html` y `previews/*.png`.
### Interacciones de la hoja
- **PG −/+**: tocar cambia 1; mantener pulsado repite y acelera (`lib/useHoldRepeat.ts`).
- **Salvaciones contra muerte**: el recuadro aparece con 0 PG (3 éxitos / 3 fracasos, marcados a mano) y se reinicia al recuperar PG.
- **Concentración**: mientras dura, el recuadro de HP recuerda la salvación de CON al recibir daño. Termina al caer a 0 HP y con el descanso largo (el diálogo lo avisa).
- **Pestañas en teléfono**: Combate · Rasgos · **Clase**. Clase lista los rasgos de clase y de subclase (SRD 5.2) ganados hasta el nivel del personaje, agrupados por nivel, y pliega los de los próximos niveles; tiene ES / EN (resumen propio o el texto original, también el de las subclases del Manual). Si la subclase no está en la app, avisa y muestra solo los de la clase. En tablet va debajo de Rasgos. Datos: `src/data/classFeatures.ts` y `classFeaturesEn.ts` (generados por `scripts/srd/gen_features.py`, cargados aparte).
- **Atributos → habilidades**: sin selección, el panel de habilidades muestra las que tienen competencia. Al tocar un atributo muestra la prueba de característica y todas las habilidades de ese atributo, y resalta su salvación.
  Los bonos se calculan (`skillBonus`): mod. + competencia, doble con pericia (◆) y mitad con Polivalencia del bardo (◐).
### Rasgos (aprobado: propuesta «Hoja completa», artboard «Hoja › Rasgos»)
- En teléfono la hoja se divide en dos pestañas, **Combate** (lo de arriba) y **Rasgos**; en tablet no hay pestañas y los rasgos van al final, en dos columnas.
- Rasgos: origen (trasfondo, tamaño, velocidad y lo que da el trasfondo), rasgos de especie, dotes (con su texto si es de origen), idiomas y competencias con armaduras, armas y herramientas.
- Se editan en la sección **Origen** del editor: elegir un trasfondo añade su herramienta y su dote (y quita las del anterior); sus habilidades y su aumento de atributos se aplican en Habilidades y Atributos.
- Datos: `src/data/origins.ts` (16 trasfondos, 10 especies, dotes de origen, idiomas, competencias por clase). Textos resumidos, no copiados del libro.

## Acciones
- La pestaña **Acciones** reúne lo que el personaje puede hacer en combate, en una baraja de tarjetas como la de los conjuros, y debajo, en otra fila, sus conjuros tal como estaban.
- Filtros por parte del turno: **Acción · Adicional · Reacción · Sin acción** (lo que se hace al ocurrir algo: al impactar, al fallar una salvación, al caer a 0 HP, al tirar iniciativa…). El filtro marca la parte del turno ya gastada; **Nuevo turno** la libera.
- **Atacar** es una sola tarjeta para todas las armas (número de ataques, bono de cada arma, golpe sin armas y DC de Agarrar y Empujar); el daño está en la hoja. Las demás acciones de cualquiera (Correr, Esquivar, Ayudar…, Ataque de oportunidad) van al final de su filtro.
- Se integran los rasgos de las 12 clases y las 48 subclases del Manual 2024, especies, dotes y estilos de combate, las armas equipadas (ataque extra de las armas ligeras, con Mellar y Combatiente con dos armas; dotes de armas de asta, pesadas y escudos) y los objetos que se usan en combate (las pociones, con acción adicional).
- Usar una tarjeta solo marca la parte del turno y gasta su recurso (furia, enfoque, Canalizar divinidad, puntos de hechicería, una unidad o carga del objeto…). Arriba se ven los recursos que gastan las acciones del personaje. Las técnicas de **enfoque** del monje son tarjetas más (antes tenía su pestaña propia).
- Los usos propios de rasgos de subclase, especie y dote (dados de superioridad y psiónicos, «tu WIS por descanso largo», una vez por descanso…) son recursos del personaje: se recuperan al descansar y suben al subir de nivel (`src/data/featureUses.ts`).
- Las invocaciones del brujo, las metamagias y las maniobras no se guardan por personaje: aparecen como tarjetas genéricas que gastan su recurso.
- Datos: `src/data/actions.ts` (catálogo y resúmenes propios); uso: `src/lib/actions.ts`; pantalla: `src/screens/actions/`.

### Vista de fichas (opcional)
- Un segmentado con iconos en la cabecera de Acciones (junto a **Nuevo turno**) cambia entre **baraja** y **fichas**. Vale a la vez para acciones y conjuros, y se recuerda en el dispositivo, no en el personaje (`useCardView`, como el idioma). La baraja sigue siendo la vista por defecto.
- Fichas: cuadrícula de mini tarjetas (`CardGrid` y `MiniCard` en `components/ui/CardGrid.tsx`), **dos por fila en teléfono** y, desde tablet, tantas como quepan con un ancho mínimo de `--mini-card-min` (4 en la Tab S6 Lite, más en pantallas anchas). Los filtros no cambian.
- Cada ficha lleva el nombre y el círculo de la tarjeta, una línea de subtítulo, el dato principal y una línea de detalle. Conjuro: tiempo de lanzamiento, efecto (o la tirada, si no tiene efecto) y la tirada con el alcance o el área. Acción: de dónde sale, su dato principal (el primero que es una tirada del personaje) con el rótulo debajo, o la primera frase de su texto si no tiene datos. Una etiqueta dice **Conc.**, **Ritual**, **Usada**, **Sin slots**, **No preparado** o **Agotada**; lo que ahora no se puede usar va con borde punteado y en tinta apagada.
- Tocar una ficha abre la tarjeta completa en una hoja, como en el compendio: el título y el círculo en la cabecera de la hoja, y debajo el cuerpo de la tarjeta (`SpellCardBody`, `ActionCardBody`), sin su marco (nunca recuadro dentro de recuadro) y con el texto desplegado. Lanzar o usar desde la hoja la cierra; Preparar no.
- Ref: artboard «Opción C, fichas en cuadrícula» del lienzo *Layouts de conjuros en la hoja*.

## Conjuros (aprobado: baraja de tarjetas)
- Tarjetas con el texto del hechizo, componentes **V/S/M** (solo se muestran los chips que el hechizo realmente tiene), alcance/duración, área de efecto.
- Sin porcentajes de acierto.
- Van en la pestaña Acciones, debajo de la baraja de acciones. Resumen de recursos arriba: *slots* de conjuro (los puntos de enfoque del monje se ven en el resumen de las acciones).
- **Visualización 3D del área de efecto** es la prioridad. En los prototipos la escena es una vista isométrica estática (`ConjurosEscena3D.dc.html`); la versión real debe usar three.js con `src/lib/aoe.ts`.
- Formas: cono, esfera, cubo, cilindro, línea, emanación, muro (largo × alto × grosor, de frente al lanzador), anillo (por diámetro), y cuadrado o círculo planos cuando el texto dice «en el suelo». Si el conjuro admite otra forma (muro recto o en anillo, o cúpula), unos chips sobre la escena cambian entre ambas. Varias áreas iguales (Lluvia de meteoritos) se dibujan una vez y se marcan «×n». Las medidas que solo limitan el tamaño de una ilusión u objeto no se muestran como área.
- Refs: `ConjurosBaraja`, `BarajaMagaCompacta`, `BarajaMagaTexto`, `BarajaMonjeRafaga`, `BarajaMonjeViento`.
### Preparar conjuros (aprobado: artboard «Conjuros › Preparar»)
- Botón **Preparar n/m** junto al título. Abre un panel con contador y barra (tope de la tabla 2024 de la clase y nivel), búsqueda, filtros y un interruptor por conjuro agrupado por nivel (dos columnas en tablet).
- Al llegar al tope se bloquean los interruptores de los no preparados. El panel recuerda cuándo se puede cambiar la lista según la clase; la app no lo impide.
- **Siempre preparados** (candado): los de la clase (Castigo del paladín, Marca del cazador) y los que el jugador marca (subclase, dotes). No cuentan para el tope.
- El mago prepara de su libro (conocidos); el resto, de toda la lista de su clase hasta su nivel de *slot* más alto. Por eso el editor solo pide trucos, y el libro en el caso del mago.

## Objetos (aprobado: lista, opción A)
- Caja de monedas arriba.
- Filas de una línea, **sin subtítulos**. Tocar el nombre abre un modal con el texto completo.
- Control según tipo: interruptor (equipable), contador (consumible), gemas de cargas (objetos con cargas).
- El peso y la sintonía (gema junto al nombre) y las cargas se ven en la lista.
- Refs: `ObjetosListaV2`, `ObjetosModalCapa`, `ObjetosModalPocion`, `ObjetosModalVarita`.
- Arriba, **Compendio** (el mismo de Reglas, en una hoja) y **+ Nuevo** (objeto propio). El detalle termina en **Editar o quitar**, que abre el mismo formulario.
- Un objeto que se equipa puede llevarse varias veces («Daga ×4», «Jabalina ×8»): una sola fila, y el peso cuenta todas. Con el inventario vacío, **Equipo inicial** ofrece el de la clase y el trasfondo.
- Un arma, armadura o escudo equipado sin competencia lleva la marca **Sin competencia**, y el detalle explica qué implica (2024: el arma no suma el bonificador; la armadura da desventaja en pruebas d20 de STR o DEX e impide lanzar conjuros; el escudo no da su bono a la AC, y la AC calculada no lo cuenta).
- **Recibir o pagar** (en las monedas): se escribe la cantidad. Al pagar se cambian monedas si hace falta (1 po = 10 pp = 100 pc).
- Armas y armaduras guardan sus datos (daño, propiedades, maestría; AC y tipo). El detalle de un arma muestra tu ataque y daño; el de una armadura, la AC que darías con ella. Los inventarios guardados antes toman esos datos del SRD por nombre.
- **Ataques** en la hoja: las armas equipadas con su bono de ataque (característica según el arma, competencia según las de la clase, bono mágico) y su daño.
- **AC** (`src/lib/ac.ts`): se calcula sola con la armadura y el escudo equipados (intermedia: DEX hasta +2, o +3 con Maestro en armadura media), o la mejor sin armadura (Defensa sin armadura del bárbaro, con escudo, y del monje, sin él; Juego de pies deslumbrante; Resistencia dracónica; Túnica de los archimagos), más la dote Defensa con armadura y los anillos, capas y brazales de protección sintonizados. Equipar o quitar en Objetos la cambia en la hoja. El editor muestra el desglose y deja fijarla a mano (`acAuto` falso) o volver al cálculo; el diálogo de AC de la hoja suma encima los efectos temporales. Los personajes guardados antes siguen automáticos solo si su AC coincidía con la calculada.
- **Cargas**: se recuperan al descansar según el objeto (descanso corto, largo o al amanecer; el largo incluye el amanecer). Si la recarga es una tirada («1d6+1»), el diálogo de descanso pide anotar cuántas recupera: la app no tira dados.

## Reglas (aprobado: buscador + categorías, opción A)
Buscador y filtros por categoría, lista con **tu número** al lado. Al abrir una regla se ven CD y bonos calculados con los stats del personaje y el botón para marcar la acción. Ref: `ReglasBuscador`.
### Compendios (aprobado: artboard «Reglas › Compendio de conjuros»)
- La pestaña se divide en **Reglas**, **Conjuros**, **Objetos**, **Clases** y **Orígenes**. Clases muestra los rasgos de cada clase por nivel y los de su subclase del SRD, con ES / EN (la misma preferencia de idioma que los conjuros).
- Conjuros: los 339 del SRD 5.2 más los propios del personaje, con búsqueda (nombre y texto) y filtros por clase (la del personaje por defecto), nivel, ritual y concentración. La ficha permite aprender un truco, añadir al libro del mago o preparar. En tablet, lista y ficha lado a lado.
- Idioma: selector **ES / EN** en la cabecera de Reglas (se recuerda). En inglés se ve el texto original del SRD (`src/data/spellsEn.ts`, generado, cargado aparte la primera vez); el buscador encuentra en ambos idiomas. Los conjuros propios y los que no son del SRD se ven en español.
- La ficha muestra la **escena 3D del área** (la misma de las tarjetas) cuando el conjuro tiene área.
- **Conjuro propio**: formulario para conjuros caseros o de libros fuera del SRD. Se guardan en el personaje (`customSpells`) y se exportan con él.
- Objetos: **Equipo** (180 del SRD: armas, armaduras, equipo de aventura, herramientas, paquetes; nombre y resumen en español) y **Objetos mágicos** (240, con sus variantes agrupadas: Arma +1 de cada arma, Cinturón de fuerza de gigante de cada tipo…; nombre, tipo, rareza y sintonía en español y la descripción original en inglés). Desde la ficha se agregan al inventario; si hay variantes, se elige una. Monturas y vehículos no se incluyen.
- Orígenes: trasfondos, especies con sus rasgos y dotes de origen (solo lectura).
- Datos: `src/data/spellsSrd.ts` y `src/data/spellsEn.ts` se generan con `scripts/srd/gen.py` (mecánica y texto en inglés desde la API de Open5e, textos en español en `scripts/srd/es-*.json`). Los conjuros escritos a mano en `src/data/spells.ts` tienen prioridad. Los objetos, en `src/data/itemsSrd.ts` y `src/data/magicItemsSrd.ts` (este se carga aparte), con `scripts/srd/gen_items.py` (nombres y resúmenes en `scripts/srd/es-items.json` y `es-magic.json`).

## Dados (aprobado: bandeja con selector, opción A)
- Selección múltiple de tipos (d4, d6, d8, d10, d12, d20, d100), máximo 12 dados en mesa.
- Animación 3D con física (CSS 3D); el resultado está predeterminado y el dado se asienta mostrándolo.
- Modificador, ventaja/desventaja, historial de las últimas 3 tiradas. Acceso desde la barra de navegación.
- En teléfono se elige y se lanza sin desplazar: la **barra de lanzar** (total, modificador y Lanzar) va al pie y queda fija si la página se desplaza; **tocar la mesa también lanza**. La bandeja toma el alto libre (`--tray-free`, entre 170 y 270 px; hasta 560 en tablet) y el plano de 320 px se escala con `zoom` (`--tray-k`), sin tocar la física.
- Selector en **una fila de ocho fichas** (siete dados y el contador de la mesa): tocar añade y mantener pulsado quita (`src/lib/usePressHold.ts`; con teclado, Supr). Los modos son un segmentado y los que no se pueden usar dicen «con 2 d20».
- Motor: `src/lib/dice/diceEngine.ts` (física con cannon-es); hook de React: `useDiceTray.ts`; pantalla: `screens/DiceScreen.tsx`. Ref: `DadosBandeja`.

## Notas sobre los HTML de referencia
Los `.dc.html` de `docs/design-refs/screens/` son los prototipos tal como se aprobaron (formato de lienzo de diseño). Son una referencia visual y de estructura: se pueden abrir en un navegador como HTML estático (sin interacción ni fuentes web), y las capturas de `previews/` muestran cómo se ven las hojas.

## Textos

- *Slot* de conjuro se escribe siempre así, en cursiva (`*slot*` en los textos con Markdown, `<i>slot</i>` en la interfaz); «espacio» queda para el espacio que ocupa una criatura.
- **ES / EN** en todos los compendios (conjuros, objetos, clases, orígenes, reglas), con **un solo selector** (segmentado `LangToggle`) en la cabecera de Reglas y otro en la de Conjuros de Acciones y en Hoja › Clase; el valor es uno para toda la app (`useLangPref`, con `useSyncExternalStore`), así que cambiarlo en un sitio cambia todos. Las fichas sueltas (un conjuro, una dote) llevan el suyo. En inglés, cada bloque muestra solo el texto original (SRD 5.2 o Manual del Jugador 2024) con su nombre original como título (lista, cabecera, hoja); no hay subtítulos en el otro idioma. Los controles de la app (botones, insignias, chips de filtro, números del personaje) siguen en español. Los bloques con `lang` se cortan con guion (`hyphens: auto`) y los títulos se equilibran (`text-wrap: balance`). `RichText` lee las citas «>» del Manual como un recuadro con filete y «### Título» como encabezado.
- Los originales que no da el SRD están transcritos del Manual en `scripts/srd/phb-origins-en.json`, `phb-subclasses-en.md` y `phb-rules-en.md`; los generadores (`gen_origins_en.py`, `gen_subclasses_en.py`, `gen_rules_en.py`) los pasan a `src/data/*En.ts`, que se cargan aparte.
