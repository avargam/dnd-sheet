import type { ClassId } from "../types/character";
import type { Inventory, Item } from "../types/items";

/**
 * Inventarios de ejemplo para los 12 personajes (inventados, textos parafraseados).
 * Reemplazar por los reales. El de la maga sigue el prototipo aprobado (ObjetosListaV2).
 */

// Atajos para declarar objetos.
const weapon = (id: string, name: string, icon: Item["icon"], text: string, weight: number, equipped = true): Item =>
  ({ id, name, icon, category: "equipo", control: "toggle", equipped, weight, text, tags: ["Arma"] });
const armor = (id: string, name: string, icon: Item["icon"], text: string, weight: number): Item =>
  ({ id, name, icon, category: "equipo", control: "toggle", equipped: true, weight, text, tags: ["Armadura"] });
const gear = (id: string, name: string, icon: Item["icon"], text: string, weight: number): Item =>
  ({ id, name, icon, category: "equipo", control: "none", weight, text, tags: ["Equipo"] });
const healingPotion = (quantity: number): Item => ({
  id: "pocion-curacion", name: "Poción de curación", icon: "potion", category: "consumibles", control: "counter", quantity, weight: 0.5, use: "bonus",
  tags: ["Poción", "Común", "Acción adicional"],
  text: "Al beberla o administrarla recuperas 2d4 + 2 HP. Beber una poción es una acción adicional; dársela a otra criatura, una acción.",
});
const gem = (id: string, name: string, quantity: number, text: string): Item =>
  ({ id, name, icon: "gem", category: "tesoro", control: "counter", quantity, weight: 0, text, tags: ["Tesoro"] });

const coins = (po: number, pp: number, pc: number) => ({ po, pp, pc });

export const SAMPLE_INVENTORIES: Record<ClassId, Inventory> = {
  mago: {
    coins: coins(128, 34, 12),
    items: [
      { ...weapon("baston", "Bastón de roble", "staff", "Bastón: 1d6 contundente, versátil (1d8). Sirve como canalizador arcano para tus conjuros.", 4), tags: ["Arma", "Canalizador arcano"] },
      weapon("daga", "Daga", "dagger", "1d4 perforante; sutil, ligera, arrojadiza (20/60 ft).", 1, false),
      {
        id: "capa-proteccion", name: "Capa de protección", icon: "cloak", category: "equipo", control: "toggle", equipped: true, attunement: true, attuned: true, weight: 1,
        tags: ["Objeto mágico", "Poco común", "Requiere sintonía"], text: "Mientras la llevas puesta obtienes +1 a la AC y a las tiradas de salvación.",
      },
      {
        id: "anillo-resistencia", name: "Anillo de resistencia", icon: "ring", category: "equipo", control: "toggle", equipped: true, attunement: true, attuned: true, weight: 0,
        tags: ["Objeto mágico", "Raro", "Requiere sintonía"], text: "Tienes resistencia a un tipo de daño, determinado por la gema engarzada en el anillo (fuego, en este caso).",
      },
      {
        id: "varita-proyectiles", name: "Varita de proyectiles mágicos", icon: "wand", category: "equipo", control: "charges", charges: { current: 5, max: 7, recharge: "1d6+1", reset: "dawn" }, weight: 1, use: "action",
        tags: ["Objeto mágico", "Poco común", "Acción"],
        text: "La varita guarda 7 cargas. Como acción, gastas 1 carga o más para lanzar Proyectil mágico: 1 carga equivale a un *slot* de nivel 1 y cada carga adicional sube el nivel en uno. Al amanecer recupera 1d6 + 1 cargas; si gastas la última, tira 1d20: con un 1 se desmorona.",
      },
      healingPotion(2),
      {
        id: "pergamino-identificar", name: "Pergamino de Identificar", icon: "scroll", category: "consumibles", control: "counter", quantity: 1, weight: 0, use: "action",
        tags: ["Pergamino de conjuro", "Común", "Nivel 1"], text: "Lanza Identificar sin gastar un *slot* de conjuro. El pergamino se deshace al usarlo.",
      },
      gear("bolsa-componentes", "Bolsa de componentes", "bag", "Bolsa con compartimentos con los componentes materiales sin coste indicado de tus conjuros.", 2),
      gear("libro-conjuros", "Libro de conjuros", "book", "Contiene los conjuros de mago que conoces. Necesario para prepararlos tras un descanso largo.", 3),
    ],
  },
  barbaro: {
    coins: coins(42, 8, 15),
    items: [
      weapon("gran-hacha", "Gran hacha", "axe", "1d12 cortante; pesada, a dos manos. Maestría: Hender.", 7),
      weapon("hachas-mano", "Hachas de mano (×4)", "axe", "1d6 cortante; ligera, arrojadiza (20/60 ft). Maestría: Vejar.", 8),
      healingPotion(1),
      gear("mochila", "Mochila de explorador", "bag", "Saco de dormir, yesquero, raciones para 10 días, odre y 50 ft de cuerda.", 55),
      gem("colmillo", "Colmillo de huargo tallado", 1, "Trofeo de caza. Un coleccionista pagaría unas 10 po."),
    ],
  },
  bardo: {
    coins: coins(87, 20, 4),
    items: [
      weapon("estoque", "Estoque", "sword", "1d8 perforante; sutil. Maestría: Vejar.", 2),
      armor("armadura-cuero", "Armadura de cuero", "armor", "Armadura ligera: AC 11 + mod. DEX.", 10),
      gear("laud", "Laúd", "instrument", "Instrumento musical. Sirve como canalizador para tus conjuros de bardo.", 2),
      healingPotion(2),
      gem("perla", "Perla", 2, "Perla de río, unas 100 po cada una."),
    ],
  },
  clerigo: {
    coins: coins(55, 10, 30),
    items: [
      weapon("maza", "Maza", "axe", "1d6 contundente. Maestría: Socavar.", 4),
      armor("cota-escamas", "Cota de escamas", "armor", "Armadura intermedia: AC 14 + mod. DEX (máx. 2). Desventaja en Sigilo.", 45),
      { ...armor("escudo", "Escudo", "shield", "+2 a la AC mientras lo empuñas.", 6), tags: ["Escudo"] },
      gear("simbolo-sagrado", "Símbolo sagrado", "holy", "Amuleto con el emblema de tu dios. Sirve como canalizador divino.", 1),
      healingPotion(3),
    ],
  },
  druida: {
    coins: coins(30, 15, 9),
    items: [
      weapon("hoz", "Hoz", "dagger", "1d4 cortante; ligera. Maestría: Mellar.", 2),
      armor("armadura-cuero", "Armadura de cuero", "armor", "Armadura ligera: AC 11 + mod. DEX.", 10),
      { ...armor("escudo-madera", "Escudo de madera", "shield", "+2 a la AC mientras lo empuñas.", 6), tags: ["Escudo"] },
      gear("rama-tejo", "Rama de tejo", "staff", "Canalizador druídico.", 1),
      { ...gear("bayas", "Bayas del bosque", "gem", "Bayas frescas. Una ración de comida.", 0), category: "consumibles", control: "counter", quantity: 6 },
    ],
  },
  guerrero: {
    coins: coins(64, 12, 0),
    items: [
      weapon("espada-larga", "Espada larga", "sword", "1d8 cortante, versátil (1d10). Maestría: Socavar.", 3),
      weapon("arco-largo", "Arco largo", "bow", "1d8 perforante; munición (150/600 ft), pesado, a dos manos. Maestría: Lentificar.", 2),
      armor("cota-mallas", "Cota de mallas", "armor", "Armadura pesada: AC 16. STR 13 mínima. Desventaja en Sigilo.", 55),
      { ...gear("flechas", "Flechas", "bow", "Munición para el arco largo.", 0.05), category: "consumibles", control: "counter", quantity: 20 },
      healingPotion(2),
    ],
  },
  monje: {
    coins: coins(12, 5, 20),
    items: [
      weapon("baston-monje", "Bastón", "staff", "1d6 contundente, versátil (1d8). Arma de monje.", 4),
      { ...gear("dardos", "Dardos", "dagger", "1d4 perforante; sutil, arrojadizo (20/60 ft).", 0.25), category: "consumibles", control: "counter", quantity: 10 },
      gear("mochila", "Mochila de explorador", "bag", "Saco de dormir, yesquero, raciones y cuerda.", 55),
      healingPotion(1),
    ],
  },
  paladin: {
    coins: coins(95, 0, 0),
    items: [
      weapon("espada-larga", "Espada larga", "sword", "1d8 cortante, versátil (1d10). Maestría: Socavar.", 3),
      armor("cota-mallas", "Cota de mallas", "armor", "Armadura pesada: AC 16. Desventaja en Sigilo.", 55),
      { ...armor("escudo", "Escudo", "shield", "+2 a la AC mientras lo empuñas.", 6), tags: ["Escudo"] },
      gear("simbolo-sagrado", "Símbolo sagrado", "holy", "Emblema grabado en el escudo. Sirve como canalizador divino.", 0),
      {
        id: "amuleto-salud", name: "Amuleto de salud", icon: "amulet", category: "equipo", control: "toggle", equipped: false, attunement: true, attuned: false, weight: 1,
        tags: ["Objeto mágico", "Raro", "Requiere sintonía"], text: "Tu Constitución es 19 mientras lo llevas puesto (si ya era 19 o más, no tiene efecto).",
      },
    ],
  },
  explorador: {
    coins: coins(40, 18, 6),
    items: [
      weapon("arco-largo", "Arco largo", "bow", "1d8 perforante; munición (150/600 ft). Maestría: Lentificar.", 2),
      weapon("espadas-cortas", "Espadas cortas (×2)", "sword", "1d6 perforante; sutil, ligera. Maestría: Vejar.", 4),
      armor("cuero-tachonado", "Cuero tachonado", "armor", "Armadura ligera: AC 12 + mod. DEX.", 13),
      { ...gear("flechas", "Flechas", "bow", "Munición para el arco largo.", 0.05), category: "consumibles", control: "counter", quantity: 20 },
      healingPotion(1),
    ],
  },
  picaro: {
    coins: coins(150, 40, 22),
    items: [
      weapon("estoque", "Estoque", "sword", "1d8 perforante; sutil. Maestría: Vejar.", 2),
      weapon("arco-corto", "Arco corto", "bow", "1d6 perforante; munición (80/320 ft). Maestría: Vejar.", 2),
      armor("armadura-cuero", "Armadura de cuero", "armor", "Armadura ligera: AC 11 + mod. DEX.", 10),
      gear("herramientas-ladron", "Herramientas de ladrón", "tool", "Ganzúas y limas: añade tu competencia a las pruebas para abrir cerraduras y desactivar trampas.", 1),
      gem("anillo-sello", "Anillo de sello robado", 1, "Lleva el emblema de una casa noble. Peligroso de vender."),
    ],
  },
  hechicero: {
    coins: coins(60, 10, 3),
    items: [
      weapon("daga", "Daga", "dagger", "1d4 perforante; sutil, ligera, arrojadiza (20/60 ft).", 1),
      gear("cristal", "Cristal arcano", "gem", "Canalizador arcano para tus conjuros de hechicero.", 1),
      healingPotion(1),
      {
        id: "varita-secretos", name: "Varita de secretos", icon: "wand", category: "equipo", control: "charges", charges: { current: 3, max: 3, recharge: "1d3", reset: "dawn" }, weight: 1, use: "action",
        tags: ["Objeto mágico", "Poco común", "Acción"], text: "Tiene 3 cargas. Como acción, gastas 1 para saber si hay puertas secretas o trampas a 30 ft. Recupera 1d3 cargas al amanecer.",
      },
    ],
  },
  brujo: {
    coins: coins(33, 7, 11),
    items: [
      weapon("daga", "Daga", "dagger", "1d4 perforante; sutil, ligera, arrojadiza (20/60 ft).", 1),
      armor("armadura-cuero", "Armadura de cuero", "armor", "Armadura ligera: AC 11 + mod. DEX.", 10),
      gear("libro-sombras", "Libro de las sombras", "book", "Tu grimorio del Pacto del Libro.", 3),
      healingPotion(1),
    ],
  },
};

export const emptyInventory = (): Inventory => ({ coins: coins(0, 0, 0), items: [] });
