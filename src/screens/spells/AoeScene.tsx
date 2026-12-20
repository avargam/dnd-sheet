import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { aoeLayout, areaLabel, type AoeShape } from "../../lib/aoe";

const COLORS = {
  board: 0xe9dcb8, boardSide: 0xc2a774, grid: 0xb39a68,
  area: 0xd9692a, areaEdge: 0x9a3b12,
  caster: 0x27407a, label: "#23201A",
};
/** La ficha del lanzador va en el color de acento de la app (--accent), si se puede leer. */
const accentOf = (el: Element) => getComputedStyle(el).getPropertyValue("--accent").trim() || COLORS.caster;
/** Alto con que se dibujan las áreas planas (cuadrado, círculo), en pies. */
const FLAT = 0.6;
/**
 * Todas las áreas flotan apenas sobre el tablero: sus caras y aristas inferiores, a la misma altura que la superficie,
 * parpadeaban contra ella (z-fighting). Queda por encima de las líneas de la cuadrícula (0,05).
 */
const LIFT = 0.15;

/**
 * Escena 3D del área de efecto (three.js). Ref: docs/design-refs/screens/ConjurosEscena3D.dc.html
 * Tablero con casillas de 5 ft, tu ficha en azul y el área a escala. Arrastrar gira la vista.
 * Solo dibuja la tarjeta activa (cada escena es un contexto WebGL) y renderiza bajo demanda.
 */
export function AoeScene({ shape, from, label }: { shape: AoeShape; from?: "self" | "point"; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const { bounds: b, center, caster } = aoeLayout(shape, from);
    const w = b.maxX - b.minX, d = b.maxZ - b.minZ;
    const mid = new THREE.Vector3((b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2);
    const disposables: { dispose(): void }[] = [];
    const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

    // Luz cálida de pergamino
    scene.add(new THREE.HemisphereLight(0xfff6e0, 0x8a6a3a, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(-30, 60, 40);
    scene.add(sun);

    // Tablero
    const thick = Math.max(2, Math.max(w, d) * 0.05);
    const board = new THREE.Mesh(
      track(new THREE.BoxGeometry(w, thick, d)),
      // polygonOffset empuja el tablero hacia atrás en profundidad: lo que se apoya en él siempre gana.
      [COLORS.boardSide, COLORS.boardSide, COLORS.board, COLORS.boardSide, COLORS.boardSide, COLORS.boardSide].map((c) =>
        track(new THREE.MeshLambertMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }))),
    );
    board.position.set(mid.x, -thick / 2, mid.z);
    scene.add(board);
    const pts: number[] = [];
    for (let x = b.minX; x <= b.maxX; x += 5) pts.push(x, 0.05, b.minZ, x, 0.05, b.maxZ);
    for (let z = b.minZ; z <= b.maxZ; z += 5) pts.push(b.minX, 0.05, z, b.maxX, 0.05, z);
    const gridGeo = track(new THREE.BufferGeometry());
    gridGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.LineSegments(gridGeo, track(new THREE.LineBasicMaterial({ color: COLORS.grid, transparent: true, opacity: 0.6 }))));

    // Tu ficha
    const token = new THREE.Mesh(track(new THREE.CylinderGeometry(2, 2, 5, 24)), track(new THREE.MeshLambertMaterial({ color: new THREE.Color(accentOf(el)) })));
    token.position.set(caster[0], 2.5, caster[1]);
    scene.add(token);

    // Área
    const fill = track(new THREE.MeshLambertMaterial({ color: COLORS.area, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }));
    const edge = track(new THREE.LineBasicMaterial({ color: COLORS.areaEdge }));
    const addArea = (geo: THREE.BufferGeometry, place: (o: THREE.Object3D) => void) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(track(geo), fill));
      g.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(geo, 20)), edge));
      place(g);
      g.position.y += LIFT;
      scene.add(g);
    };
    const [cx, cz] = center;
    let dimFrom = new THREE.Vector3(cx, 0.3, cz), dimTo = dimFrom.clone();
    switch (shape.kind) {
      case "sphere":
      case "emanation": {
        const r = shape.radius;
        addArea(new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), (g) => g.position.set(cx, 0, cz));
        dimTo = new THREE.Vector3(cx + r, 0.3, cz);
        break;
      }
      case "cylinder":
        addArea(new THREE.CylinderGeometry(shape.radius, shape.radius, Math.min(shape.height, 20), 32, 1, true), (g) => g.position.set(cx, Math.min(shape.height, 20) / 2, cz));
        dimTo = new THREE.Vector3(cx + shape.radius, 0.3, cz);
        break;
      case "cube": {
        const s = shape.side;
        addArea(new THREE.BoxGeometry(s, s, s), (g) => g.position.set(cx, s / 2, cz));
        dimFrom = new THREE.Vector3(cx - s / 2, 0.3, cz + s / 2 + 1.5);
        dimTo = new THREE.Vector3(cx + s / 2, 0.3, cz + s / 2 + 1.5);
        break;
      }
      case "line":
        addArea(new THREE.BoxGeometry(shape.length, 5, shape.width), (g) => g.position.set(cx, 2.5, cz));
        dimFrom = new THREE.Vector3(cx - shape.length / 2, 0.3, cz + shape.width / 2 + 1.5);
        dimTo = new THREE.Vector3(cx + shape.length / 2, 0.3, cz + shape.width / 2 + 1.5);
        break;
      case "square": {
        // Plano sobre el suelo: una losa fina para que se lea como área y no como volumen.
        const s = shape.side;
        addArea(new THREE.BoxGeometry(s, FLAT, s), (g) => g.position.set(cx, FLAT / 2, cz));
        dimFrom = new THREE.Vector3(cx - s / 2, 0.3, cz + s / 2 + 1.5);
        dimTo = new THREE.Vector3(cx + s / 2, 0.3, cz + s / 2 + 1.5);
        break;
      }
      case "circle":
        addArea(new THREE.CylinderGeometry(shape.radius, shape.radius, FLAT, 48, 1, true), (g) => g.position.set(cx, FLAT / 2, cz));
        // Tapa superior aparte (sin la de abajo): con las dos, la transparencia se cruza en franjas.
        addArea(new THREE.CircleGeometry(shape.radius, 48), (g) => { g.rotation.x = -Math.PI / 2; g.position.set(cx, FLAT, cz); });
        dimTo = new THREE.Vector3(cx + shape.radius, LIFT + FLAT + 0.3, cz);
        dimFrom.y = LIFT + FLAT + 0.3;
        break;
      case "wall": {
        // De frente al lanzador, a lo ancho; el grosor mínimo visible es de medio pie.
        const { length: L, height: h } = shape, t = Math.max(shape.thickness, 0.5);
        addArea(new THREE.BoxGeometry(t, h, L), (g) => g.position.set(cx, h / 2, cz));
        dimFrom = new THREE.Vector3(cx - t / 2 - 1.5, 0.3, cz - L / 2);
        dimTo = new THREE.Vector3(cx - t / 2 - 1.5, 0.3, cz + L / 2);
        break;
      }
      case "ring": {
        const r = shape.diameter / 2, h = shape.height, t = Math.max(shape.thickness, 0.5);
        // Anillo con grosor: un perfil rectangular girado alrededor del eje vertical.
        const profile = [new THREE.Vector2(r - t, 0), new THREE.Vector2(r, 0), new THREE.Vector2(r, h), new THREE.Vector2(r - t, h), new THREE.Vector2(r - t, 0)];
        addArea(new THREE.LatheGeometry(profile, 48), (g) => g.position.set(cx, 0, cz));
        dimFrom = new THREE.Vector3(cx - r, 0.3, cz);
        dimTo = new THREE.Vector3(cx + r, 0.3, cz);
        break;
      }
      case "cone": {
        const L = shape.length;
        // Cono 2024: el ancho a distancia d es d → radio de la base L/2. Vértice en el borde de la casilla del lanzador, apuntando a +X.
        addArea(new THREE.ConeGeometry(L / 2, L, 32, 1, true), (g) => {
          g.rotation.z = Math.PI / 2;
          g.position.set(cx, 3, cz);
        });
        dimFrom = new THREE.Vector3(cx - L / 2, 0.3, cz);
        dimTo = new THREE.Vector3(cx + L / 2, 0.3, cz);
        break;
      }
    }

    // Cota de medida + etiqueta
    const dimGeo = track(new THREE.BufferGeometry().setFromPoints([dimFrom, dimTo]));
    const dim = new THREE.Line(dimGeo, track(new THREE.LineDashedMaterial({ color: 0x23201a, dashSize: 1.2, gapSize: 0.8 })));
    dim.computeLineDistances();
    scene.add(dim);
    const canvas = document.createElement("canvas");
    canvas.width = 256; canvas.height = 96;
    const ctx = canvas.getContext("2d")!;
    ctx.font = "bold 52px \"Source Sans 3\", system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 10; ctx.strokeStyle = "rgba(255,252,243,0.95)"; ctx.fillStyle = COLORS.label;
    ctx.strokeText(label, 128, 48); ctx.fillText(label, 128, 48);
    const tex = track(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: tex, depthTest: false })));
    const labelH = Math.max(5, Math.max(w, d) * 0.11);
    sprite.scale.set(labelH * (256 / 96), labelH, 1);
    sprite.position.copy(dimFrom).lerp(dimTo, 0.5).add(new THREE.Vector3(0, labelH * 0.7, 0));
    scene.add(sprite);

    // Cámara ortográfica isométrica, ajustada al tablero. Gira alrededor del centro de lo dibujado.
    const content = new THREE.Box3().setFromObject(scene);
    const pivot = content.getCenter(new THREE.Vector3());
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 4000);
    const radius = Math.hypot(w, d) / 2;
    camera.position.copy(pivot).add(new THREE.Vector3(radius * 0.7, radius * 1.3, radius * 1.5));
    const controls = new OrbitControls(camera, renderer.domElement);
    // El constructor ya apuntó la cámara al origen (tu casilla): fijar el centro y actualizar, o el primer arrastre
    // la reorienta de golpe y la escena salta hacia un lado.
    controls.target.copy(pivot);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = 1.3;
    controls.rotateSpeed = 0.7;
    controls.update();

    const render = () => renderer.render(scene, camera);
    let aspect = 1;
    /** Encaja la escena: proyecta las esquinas de lo dibujado en el espacio de la cámara y ajusta el encuadre. Se repite al girar. */
    const frame = () => {
      camera.updateMatrixWorld();
      const box = new THREE.Box3().setFromObject(scene);
      const lo = new THREE.Vector2(Infinity, Infinity), hi = new THREE.Vector2(-Infinity, -Infinity);
      for (let i = 0; i < 8; i++) {
        const p = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(camera.matrixWorldInverse);
        lo.min(new THREE.Vector2(p.x, p.y)); hi.max(new THREE.Vector2(p.x, p.y));
      }
      const pad = 1.06;
      let hw = ((hi.x - lo.x) / 2) * pad, hh = ((hi.y - lo.y) / 2) * pad;
      if (hw / hh > aspect) hh = hw / aspect; else hw = hh * aspect;
      const mx = (hi.x + lo.x) / 2, my = (hi.y + lo.y) / 2;
      Object.assign(camera, { left: mx - hw, right: mx + hw, top: my + hh, bottom: my - hh });
      camera.updateProjectionMatrix();
      render();
    };
    const resize = () => {
      const { clientWidth: cw, clientHeight: ch } = el;
      if (!cw || !ch) return;
      renderer.setSize(cw, ch, false);
      aspect = cw / ch;
      frame();
    };
    controls.addEventListener("change", frame);
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    return () => {
      ro.disconnect();
      controls.removeEventListener("change", frame);
      controls.dispose();
      disposables.forEach((x) => x.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [shape, from, label]);

  return (
    <div className="aoe-scene" ref={host} role="img" aria-label={`Área de efecto: ${areaLabel(shape)}${from === "self" ? " desde ti" : ""}. Arrastra para girar la vista.`}>
      {failed && <span className="hint">{areaLabel(shape)} (vista 3D no disponible en este dispositivo)</span>}
    </div>
  );
}
