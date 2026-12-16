# Roadmap (sugerido)

## 0. Base
- [ ] Decidir plataforma definitiva (PWA vs Capacitor vs React Native). El esqueleto asume PWA.
  - En prueba: Capacitor (Android) envolviendo la misma app web. Falta probarla en teléfonos reales y decidir si se queda.
- [ ] Layout adaptable a tablet (objetivo: Samsung Galaxy Tab S6 Lite). Hoy la app se ve como una columna vertical angosta con espacios vacíos a los lados; debería aprovechar el ancho del equipo.
- [x] Exportar/importar personajes en JSON.
- [ ] Persistencia en IndexedDB. Hoy se guarda en localStorage, que alcanza mientras no haya imágenes ni muchos personajes.
- [x] Editor de personaje: crear, editar y borrar, con lista para cambiar de personaje.
- [ ] Editar el inventario desde la app (agregar y quitar objetos). Hoy un personaje nuevo empieza sin objetos.
- [ ] Ampliar los conjuros: el editor solo ofrece los ~40 incluidos, filtrados por la lista de la clase.

## 1. Hoja
- [x] Todas las habilidades, con vista expandida (por atributo).
- [x] Salvaciones de muerte.
- [x] Inspiración, descansos corto/largo (restauran recursos).
- [x] Reiniciar el turno (acción/adicional/reacción).
- [x] Cálculo de recursos por nivel (CD, usos de furia, dados de furtivo, etc.).
- [ ] La concentración debería terminar al caer a 0 PG y con el descanso largo.

## 2. Conjuros
- [x] Baraja de tarjetas con filtros (nivel, preparados).
- [x] Datos de hechizos 2024 (SRD 5.2) con componentes V/S/M.
- [x] Escena 3D de área de efecto con three.js usando `lib/aoe.ts` (cono, esfera, cubo, cilindro, línea, emanación).
- [x] Usar un hechizo = gastar espacio y marcar la acción. Sin tirar dados, sin datos de rivales.
- [x] Pestaña "Enfoque" para el monje en lugar de Conjuros.
- [x] Guardar la subclase como dato propio (antes se deducía del subtítulo).

## 3. Objetos
- [x] Lista con controles por tipo, modal de detalle, monedas, peso y sintonía (máx. 3).
- [ ] Recargar las cargas de los objetos al descansar (hoy se ajustan a mano).

## 4. Reglas
- [x] Categorías, detalle, más reglas (agarrar, empujar, estados…) con cálculo sobre los stats.

## 5. Dados
- [x] Física de cuerpos rígidos: los dados chocan entre sí y con la bandeja, con resultado decidido de antemano.
- [x] Ventaja/desventaja e historial de tiradas.
- [ ] Ajustar físicas/rendimiento en móviles reales.
  - En la APK la tirada se traba: tarda en partir y luego el dado avanza muy rápido hasta su posición. Medir el rendimiento en el equipo y precargar la escena/simulación (o calcularla antes de mostrar la animación) para que arranque fluida.
- [ ] Considerar vibración/sonido.

## 6. Calidad
- [ ] Accesibilidad (contraste, foco, lectores de pantalla).
- [ ] Pruebas de cálculo por clase.
