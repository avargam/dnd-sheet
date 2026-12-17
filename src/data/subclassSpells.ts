// Conjuros que cada subclase da siempre preparados (Manual del Jugador 2024; los del SRD 5.2 coinciden con data/classFeatures.ts).
// Por nivel de clase desde el que se tienen. `fuera` lista, en español, los que no están en el SRD (y no hay en el catálogo):
// se avisan para crearlos como conjuro propio.
export interface SubclassSpells {
  /** Nivel de clase → ids de conjuros del catálogo. */
  levels: Record<number, string[]>;
  /** Nivel de clase → nombres de los que no están en el SRD. */
  fuera?: Record<number, string[]>;
}

/** Tipos de tierra del Círculo de la Tierra: se elige uno tras cada descanso largo. */
export const LANDS = ["arida", "polar", "templada", "tropical"] as const;
export type Land = (typeof LANDS)[number];
export const LAND_LABEL: Record<Land, string> = { arida: "Tierra árida", polar: "Tierra polar", templada: "Tierra templada", tropical: "Tierra tropical" };

export const LAND_SPELLS: Record<Land, SubclassSpells> = {
  arida: { levels: { 3: ["desenfoque", "manos-ardientes", "rayo-fuego"], 5: ["bola-fuego"], 7: ["plaga"], 9: ["muro-de-piedra"] } },
  polar: { levels: { 3: ["nube-niebla", "inmovilizar-persona", "rayo-de-escarcha"], 5: ["tormenta-de-aguanieve"], 7: ["tormenta-de-hielo"], 9: ["cono-de-frio"] } },
  templada: { levels: { 3: ["paso-brumoso", "agarre-electrizante", "dormir"], 5: ["relampago"], 7: ["libertad-de-movimiento"], 9: ["zancada-arborea"] } },
  tropical: { levels: { 3: ["salpicadura-acida", "rayo-nauseabundo", "telarana"], 5: ["nube-apestosa"], 7: ["polimorfar"], 9: ["plaga-de-insectos"] } },
};

/** Por nombre de subclase (data/origins.ts). El Círculo de la Tierra depende de la tierra elegida: ver LAND_SPELLS. */
export const SUBCLASS_SPELLS: Record<string, SubclassSpells> = {
  "Dominio de la Vida": { levels: { 3: ["ayuda", "bendecir", "curar-heridas", "restablecimiento-menor"], 5: ["palabra-curativa-en-masa", "revivir"], 7: ["aura-de-vida", "custodia-contra-la-muerte"], 9: ["restablecimiento-mayor", "curar-heridas-en-masa"] } },
  "Dominio de la Luz": { levels: { 3: ["manos-ardientes", "fuego-feerico", "rayo-abrasador", "ver-lo-invisible"], 5: ["luz-del-dia", "bola-fuego"], 7: ["ojo-arcano", "muro-de-fuego"], 9: ["columna-flamigera", "escudrinamiento"] } },
  "Dominio del Engaño": { levels: { 3: ["hechizar-persona", "disfrazarse", "invisibilidad", "pasar-sin-dejar-rastro"], 5: ["patron-hipnotico", "indetectable"], 7: ["confusion", "puerta-dimensional"], 9: ["dominar-persona", "modificar-recuerdos"] } },
  "Dominio de la Guerra": {
    levels: { 3: ["saeta-guia", "arma-magica", "escudo-fe", "arma-espiritual"], 5: ["espiritus-guardianes"], 7: ["escudo-de-fuego", "libertad-de-movimiento"], 9: ["inmovilizar-monstruo"] },
    fuera: { 5: ["Manto del cruzado"], 9: ["Golpe del viento de acero"] },
  },
  "Círculo de la Luna": {
    levels: { 3: ["curar-heridas", "rayo-luna", "chispa-estelar"], 5: ["conjurar-animales"], 9: ["curar-heridas-en-masa"] },
    fuera: { 7: ["Fuente de luz de luna"] },
  },
  "Círculo del Mar": { levels: { 3: ["nube-niebla", "rafaga-de-viento", "rayo-de-escarcha", "romper", "onda-atronadora"], 5: ["relampago", "respirar-bajo-el-agua"], 7: ["controlar-agua", "tormenta-de-hielo"], 9: ["conjurar-elemental", "inmovilizar-monstruo"] } },
  "Círculo de las Estrellas": { levels: { 3: ["orientacion", "saeta-guia"] } },
  "Juramento de Devoción": { levels: { 3: ["proteccion-contra-el-bien-y-el-mal", "escudo-fe"], 5: ["ayuda", "zona-de-verdad"], 9: ["faro-de-esperanza", "disipar-magia"], 13: ["libertad-de-movimiento", "guardian-de-la-fe"], 17: ["comunion", "columna-flamigera"] } },
  "Juramento de la Gloria": {
    levels: { 3: ["saeta-guia", "heroismo"], 5: ["potenciar-caracteristica", "arma-magica"], 9: ["acelerar", "proteccion-contra-la-energia"], 13: ["compulsion", "libertad-de-movimiento"], 17: ["conocimiento-de-leyendas"] },
    fuera: { 17: ["Presencia regia de Yolande"] },
  },
  "Juramento de los Antiguos": { levels: { 3: ["golpe-atrapador", "hablar-con-los-animales"], 5: ["paso-brumoso", "rayo-luna"], 9: ["crecimiento-vegetal", "proteccion-contra-la-energia"], 13: ["tormenta-de-hielo", "piel-petrea"], 17: ["comunion-con-la-naturaleza", "zancada-arborea"] } },
  "Juramento de Venganza": { levels: { 3: ["perdicion", "marca-cazador"], 5: ["inmovilizar-persona", "paso-brumoso"], 9: ["acelerar", "proteccion-contra-la-energia"], 13: ["destierro", "puerta-dimensional"], 17: ["inmovilizar-monstruo", "escudrinamiento"] } },
  "Errante Feérico": {
    levels: { 3: ["hechizar-persona"], 5: ["paso-brumoso"], 13: ["puerta-dimensional"], 17: ["doble-enganoso"] },
    fuera: { 9: ["Invocar feérico"] },
  },
  "Acechador en la Penumbra": { levels: { 3: ["disfrazarse"], 5: ["truco-de-la-cuerda"], 9: ["miedo"], 13: ["invisibilidad-mayor"], 17: ["apariencia"] } },
  "Hechicería Dracónica": { levels: { 3: ["alterar-el-propio-aspecto", "orbe-cromatico", "orden-imperiosa", "aliento-de-dragon"], 5: ["miedo", "volar"], 7: ["ojo-arcano", "hechizar-monstruo"], 9: ["conocimiento-de-leyendas", "invocar-dragon"] } },
  "Hechicería Aberrante": {
    levels: { 3: ["calmar-emociones", "detectar-pensamientos", "susurros-disonantes"], 5: ["recado"], 7: ["tentaculos-negros"], 9: ["vinculo-telepatico", "telequinesis"] },
    fuera: { 3: ["Brazos de Hadar", "Astilla mental"], 5: ["Hambre de Hadar"], 7: ["Invocar aberración"] },
  },
  "Hechicería Mecánica": {
    levels: { 3: ["ayuda", "alarma", "restablecimiento-menor", "proteccion-contra-el-bien-y-el-mal"], 5: ["disipar-magia", "proteccion-contra-la-energia"], 7: ["libertad-de-movimiento"], 9: ["restablecimiento-mayor", "muro-de-fuerza"] },
    fuera: { 7: ["Invocar constructo"] },
  },
  "Patrón Archifata": { levels: { 3: ["calmar-emociones", "fuego-feerico", "paso-brumoso", "fuerza-fantasmal", "dormir"], 5: ["intermitencia", "crecimiento-vegetal"], 7: ["dominar-bestia", "invisibilidad-mayor"], 9: ["dominar-persona", "apariencia"] } },
  "Patrón Celestial": {
    levels: { 3: ["ayuda", "curar-heridas", "saeta-guia", "restablecimiento-menor", "luz", "llama-sagrada"], 5: ["luz-del-dia", "revivir"], 7: ["guardian-de-la-fe", "muro-de-fuego"], 9: ["restablecimiento-mayor"] },
    fuera: { 9: ["Invocar celestial"] },
  },
  "Patrón Infernal": { levels: { 3: ["manos-ardientes", "orden-imperiosa", "rayo-abrasador", "sugestion"], 5: ["bola-fuego", "nube-apestosa"], 7: ["escudo-de-fuego", "muro-de-fuego"], 9: ["geas", "plaga-de-insectos"] } },
  "Patrón Primigenio": {
    levels: { 3: ["detectar-pensamientos", "susurros-disonantes", "fuerza-fantasmal", "risa-horrible"], 5: ["clarividencia"], 7: ["confusion"], 9: ["modificar-recuerdos", "telequinesis"] },
    fuera: { 5: ["Hambre de Hadar"], 7: ["Invocar aberración"] },
  },
};

