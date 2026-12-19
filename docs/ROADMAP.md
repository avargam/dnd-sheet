# Roadmap (sugerido)

## 0. Base
- [ ] Decidir plataforma definitiva (PWA vs Capacitor vs React Native). El esqueleto asume PWA.
  - En prueba: Capacitor (Android) envolviendo la misma app web. Falta probarla en teléfonos reales y decidir si se queda.
- [x] Layout adaptable a tablet en vertical (objetivo: Samsung Galaxy Tab S6 Lite). Falta confirmarlo en el equipo.
- [x] Exportar/importar personajes en JSON.
- [ ] Persistencia en IndexedDB. Hoy se guarda en localStorage, que alcanza mientras no haya imágenes ni muchos personajes.
- [x] Editor de personaje: crear, editar y borrar, con lista para cambiar de personaje.
- [x] Creación guiada: método de atributos (matriz estándar, compra por puntos, libre), aumentos del trasfondo y de las dotes sumados solos con su desglose, habilidades por fuente (trasfondo, clase, especie, dotes) que no se arrastran al cambiar el origen, y lo pendiente bloquea la creación.
- [ ] Creación guiada: el resto de lo que el Manual deja elegir al crear (idiomas: Común y dos más; herramientas de Hábil y de Artesano; maestrías con armas).
- [x] Editar el inventario desde la app (agregar, editar y quitar objetos) y equipo inicial de clase y trasfondo al crear un personaje.
- [x] localStorage: un personaje dañado ya no borra a los demás (queda copia de respaldo) y hay aviso si no se puede guardar.
- [x] Catálogo completo de conjuros del SRD 5.2 (339), con listas de clase del SRD.
- [x] Nomenclatura fija en inglés en toda la app: atributos (STR, DEX, CON, INT, WIS, CHA), Slots, DC, AC, HP, etc.

## 1. Hoja
- [x] Todas las habilidades, con vista expandida (por atributo).
- [x] Salvaciones de muerte.
- [x] Inspiración, descansos corto/largo (restauran recursos).
- [x] Reiniciar el turno (acción/adicional/reacción).
- [x] Cálculo de recursos por nivel (CD, usos de furia, dados de furtivo, etc.).
- [x] La concentración termina al caer a 0 PG y con el descanso largo; la hoja recuerda la salvación de CON.
- [x] Pestaña Rasgos: trasfondo, rasgos de especie, dotes, idiomas y competencias; sección Origen en el editor.
- [x] Pestaña de rasgos de clase por nivel (SRD 5.2, resumen en español y original en inglés); también en el compendio.
- [ ] Revisar los resúmenes en español de los rasgos de clase (traducción propia) y sumar los de las subclases que no están en el SRD.
- [x] Aviso en Objetos al equipar un arma o armadura sin competencia (y el escudo sin entrenamiento no suma a la AC).

## 2. Conjuros
- [x] Baraja de tarjetas con filtros (nivel, preparados).
- [x] Datos de hechizos 2024 (SRD 5.2) con componentes V/S/M.
- [x] Escena 3D de área de efecto con three.js usando `lib/aoe.ts` (cono, esfera, cubo, cilindro, línea, emanación, muro recto o en anillo, y cuadrado o círculo planos en el suelo).
- [x] Usar un hechizo = gastar *slot* y marcar la acción. Sin tirar dados, sin datos de rivales.
- [x] Pestaña "Enfoque" para el monje en lugar de Conjuros (ahora integrada en Acciones).
- [x] Pestaña Acciones: acción, acción adicional, reacción y sin acción de la clase, la subclase, la especie, las dotes, las armas y los objetos, con los conjuros debajo.
- [ ] Guardar las invocaciones del brujo, las metamagias y las maniobras elegidas para mostrar solo esas en Acciones.
- [x] Guardar la subclase como dato propio (antes se deducía del subtítulo).
- [x] Preparar conjuros con el tope 2024 por clase y nivel, siempre preparados que no cuentan y aviso de cuándo cambiar la lista.
- [x] Conjuros de subclase siempre preparados de forma automática (las 4 subclases de cada clase del Manual 2024; el Círculo de la Tierra elige su tierra) y los de la clase (Druídico, Montura fiel, Palabras de creación). Los que no están en el SRD se avisan para crearlos como conjuro propio.
- [x] Corregir la escena 3D: el personaje queda centrado en su casilla y las áreas se alinean con la cuadrícula.

## 3. Objetos
- [x] Lista con controles por tipo, modal de detalle, monedas, peso y sintonía (máx. 3).
- [x] Recargar las cargas de los objetos al descansar (con tirada, se anota lo que sale).
- [x] Completar el modelo de objetos: armas (daño, propiedades, maestría, competencia) y armaduras (AC, tipo), con ataques en la hoja.
- [x] AC calculada sola con lo equipado, Defensa sin armadura y otros rasgos, la dote Defensa y los objetos de protección (o fijada a mano).
- [x] Agregar, editar y quitar objetos desde la app, incluidos objetos personalizados.
- [x] Compendio de objetos (equipo y objetos mágicos del SRD 5.2), desde donde se agregan al inventario.
- [x] Resúmenes en español de los 240 objetos mágicos (traducción propia), con el original en inglés en el compendio (ES/EN). Los que se agregan al inventario llevan el resumen en español.

## 4. Reglas
- [x] Categorías, detalle, más reglas (agarrar, empujar, estados…) con cálculo sobre los stats.
- [x] Compendio de conjuros (buscador y filtros) y de orígenes; conjuros propios.
- [ ] Revisar los textos generados del SRD contra la traducción oficial que use la mesa (nombres y resúmenes son traducción propia).
- [x] Compendio de conjuros: mostrar el diagrama 3D de área y alcance en el detalle.
- [x] Compendio de conjuros: cambiar entre inglés y español (el generador ya tiene los textos originales en inglés).
- [x] Texto original en inglés en todos los compendios: equipo, especies, trasfondos, rasgos de las subclases del Manual y reglas.
- [x] Revisar las áreas de todos los conjuros: muros con su diagrama (y su variante en anillo o cúpula), áreas planas en el suelo y áreas que faltaban.

## 5. Dados
- [x] Física de cuerpos rígidos: los dados chocan entre sí y con la bandeja, con resultado decidido de antemano.
- [x] Ventaja/desventaja e historial de tiradas.
- [ ] Ajustar físicas/rendimiento en móviles reales.
  - En la APK la tirada se traba: tarda en partir y luego el dado avanza muy rápido hasta su posición. Medir el rendimiento en el equipo y precargar la escena/simulación (o calcularla antes de mostrar la animación) para que arranque fluida.
- [ ] Considerar vibración/sonido.

## 6. Calidad
- [ ] Accesibilidad (contraste, foco, lectores de pantalla).
- [ ] Pruebas de cálculo por clase.
- [ ] El test de dados «las tiradas terminan antes del límite aunque un dado quede encima de otro» falla de vez en cuando (la física es aleatoria).
