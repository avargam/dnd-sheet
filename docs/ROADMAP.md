# Roadmap (sugerido)

## 0. Base
- [ ] Decidir plataforma definitiva (PWA vs Capacitor vs React Native). El esqueleto asume PWA.
- [ ] Persistencia real (IndexedDB) y exportar/importar personaje en JSON.
- [ ] Editor de personaje (hoy solo hay 12 personajes de ejemplo inventados).

## 1. Hoja
- [x] Todas las habilidades, con vista expandida (por atributo).
- [x] Salvaciones de muerte.
- [ ] Inspiración, descansos corto/largo (restauran recursos).
- [ ] Reiniciar el turno (acción/adicional/reacción).
- [ ] Cálculo de recursos por nivel (CD, usos de furia, dados de furtivo, etc.).

## 2. Conjuros
- [ ] Baraja de tarjetas con filtros (nivel, preparados).
- [ ] Datos de hechizos 2024 (SRD 5.2) con componentes V/S/M.
- [ ] Escena 3D de área de efecto con three.js usando `lib/aoe.ts` (cono, esfera, cubo, cilindro, línea, emanación).
- [ ] Usar un hechizo = gastar espacio y marcar la acción. Sin tirar dados, sin datos de rivales.
- [ ] Pestaña "Enfoque" para el monje en lugar de Conjuros.

## 3. Objetos
- [ ] Lista con controles por tipo, modal de detalle, monedas, peso y sintonía (máx. 3).

## 4. Reglas
- [ ] Categorías, detalle, más reglas (agarrar, empujar, estados…) con cálculo sobre los stats.

## 5. Dados
- [ ] Ajustar físicas/rendimiento en móviles reales; considerar vibración/sonido.

## 6. Calidad
- [ ] Accesibilidad (contraste, foco, lectores de pantalla).
- [ ] Pruebas de cálculo por clase.
