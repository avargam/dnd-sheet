// Dotes del Manual del Jugador 2024: de origen, generales, de estilo de combate y dones épicos.
// Resúmenes propios en español: la app recuerda qué hace cada dote. Markdown simple, como los rasgos de clase.

import { ABILITIES, type AbilityKey, type Character } from "../types/character";

export type FeatCategory = "origen" | "general" | "estilo" | "epica";

export interface Feat {
  name: string;
  category: FeatCategory;
  /** Requisito, si lo tiene (además del nivel de la categoría). */
  prereq?: string;
  /** Se puede tomar más de una vez. */
  repeatable?: boolean;
  text: string;
}

/** Texto original en inglés de una dote (data/featsEn.ts, por el nombre en español). */
export interface FeatEn {
  name: string;
  /** Línea de categoría y requisito, como en el libro: «General Feat (Prerequisite: Level 4+)». */
  category: string;
  text: string;
}

export const FEAT_CATEGORIES: { id: FeatCategory; label: string; hint: string }[] = [
  { id: "origen", label: "De origen", hint: "Las da el trasfondo (y el humano Versátil). También se pueden elegir en lugar de una Mejora de característica." },
  { id: "general", label: "Generales", hint: "Desde nivel 4, en lugar de una Mejora de característica. La mayoría suma +1 a una característica (máximo 20)." },
  { id: "estilo", label: "Estilo de combate", hint: "Las da el rasgo Estilo de combate (guerrero, paladín, explorador) o se eligen con nivel 4+ si tienes ese rasgo." },
  { id: "epica", label: "Dones épicos", hint: "Desde nivel 19 (rasgo Don épico). Suman +1 a una característica, hasta un máximo de 30." },
];

/** «+1 a STR o DEX (máx. 20).» */
const asi = (abilities: string, max = 20) => `**+1** a ${abilities} (máximo ${max}).`;

export const FEATS: Feat[] = [
  // ——— De origen ———
  { name: "Alerta", category: "origen", text: "- **Competencia en iniciativa:** sumas tu PB a la iniciativa.\n- **Intercambio:** justo después de tirar iniciativa, puedes intercambiarla con un aliado voluntario (ninguno de los dos incapacitado)." },
  { name: "Artesano", category: "origen", text: "- **Herramientas:** competencia con tres herramientas de artesano.\n- **Descuento:** 20 % menos en objetos no mágicos.\n- **Fabricación rápida:** al terminar un descanso largo fabricas una pieza de equipo de tus herramientas, que dura hasta el siguiente descanso largo:\n\n| Herramientas | Objetos |\n| Carpintero | Escalera, antorcha |\n| Peletero | Estuche, bolsa |\n| Albañil | Polipasto |\n| Alfarero | Jarra, lámpara |\n| Herrero | Bolas de rodamiento, cubo, abrojos, garfio, olla de hierro |\n| Hojalatero | Campana, pala, yesquero |\n| Tejedor | Cesta, cuerda, red, tienda |\n| Tallista | Garrote, gran garrote, bastón |" },
  { name: "Curandero", category: "origen", text: "- **Médico de batalla:** con un uso del equipo de curandero y una acción de Usar, una criatura a 5 ft gasta un dado de golpe; lo tiras y recupera el resultado + tu PB.\n- **Repetir curación:** al tirar dados de curación (conjuros o esta dote), repites los 1." },
  { name: "Afortunado", category: "origen", text: "Tienes tantos puntos de suerte como tu PB; se recuperan con un descanso largo.\n\n- **Ventaja:** gastas 1 para tener ventaja en una prueba d20.\n- **Desventaja:** gastas 1 para imponer desventaja a un ataque contra ti." },
  { name: "Iniciado en la magia", category: "origen", repeatable: true, text: "Eliges la lista de clérigo, druida o mago, y INT, WIS o CHA para lanzarlos.\n\n- **Dos trucos** de esa lista.\n- **Conjuro de nivel 1** de esa lista, siempre preparado: lo lanzas una vez por descanso largo sin *slot*, o con tus *slots*.\n- **Cambio:** al subir de nivel puedes cambiar uno por otro del mismo nivel y lista.\n- **Repetible** con otra lista." },
  { name: "Músico", category: "origen", text: "- **Instrumentos:** competencia con tres instrumentos musicales.\n- **Canción alentadora:** al terminar un descanso corto o largo, tocas y das Inspiración heroica a tantos aliados que te oigan como tu PB." },
  { name: "Atacante salvaje", category: "origen", text: "Una vez por turno, al impactar con un arma, tiras dos veces sus dados de daño y usas el resultado que prefieras." },
  { name: "Hábil", category: "origen", repeatable: true, text: "Competencia con tres habilidades o herramientas, en cualquier combinación." },
  { name: "Bravucón de taberna", category: "origen", text: "- **Golpe sin armas mejorado:** puedes hacer 1d4 + STR de daño contundente.\n- **Repetir daño:** repites los 1 del daño sin armas.\n- **Armas improvisadas:** eres competente con ellas.\n- **Empujón:** una vez por turno, al impactar con un golpe sin armas en la acción de Atacar, además del daño lo empujas 5 ft." },
  { name: "Duro", category: "origen", text: "Tus HP máximos suben el doble de tu nivel de personaje al tomarla, y 2 más con cada nivel que subas." },

  // ——— Generales (nivel 4+) ———
  { name: "Mejora de característica", category: "general", repeatable: true, text: "+2 a una característica o +1 a dos (máximo 20)." },
  { name: "Actor", category: "general", prereq: "CHA 13+", text: `${asi("CHA")}\n\n- **Suplantación:** disfrazado de alguien, ventaja en CHA (Engaño o Interpretación) para hacerte pasar por él.\n- **Mímica:** imitas sonidos y voces; quien los oye necesita una prueba de WIS (Perspicacia) contra DC 8 + CHA + PB para notar que es falso.` },
  { name: "Atleta", category: "general", prereq: "STR o DEX 13+", text: `${asi("STR o DEX")}\n\n- **Trepar:** velocidad de trepar igual a tu velocidad.\n- **Levantarse:** te levantas de derribado con solo 5 ft de movimiento.\n- **Saltar:** saltos con carrerilla tras moverte solo 5 ft.` },
  { name: "Cargador", category: "general", prereq: "STR o DEX 13+", text: `${asi("STR o DEX")}\n\n- **Correr mejorado:** al Correr, +10 ft de velocidad.\n- **Carga:** si te mueves 10 ft en línea recta hacia el objetivo justo antes de impactarle cuerpo a cuerpo en la acción de Atacar, eliges +1d8 al daño o empujarlo 10 ft (si no es más de una talla mayor). Una vez por turno.` },
  { name: "Chef", category: "general", text: `${asi("CON o WIS")}\n\n- **Utensilios de cocina:** ganas su competencia.\n- **Comida reparadora:** en un descanso corto cocinas para 4 + PB criaturas; quien la coma y gaste dados de golpe recupera 1d8 HP extra.\n- **Tentempiés:** con 1 hora de trabajo o al terminar un descanso largo, preparas tantos como tu PB (duran 8 horas); comer uno es una acción adicional y da HP temporales iguales a tu PB.` },
  { name: "Experto en ballestas", category: "general", prereq: "DEX 13+", text: `${asi("DEX")}\n\n- **Sin recarga:** ignoras la propiedad Carga de las ballestas y las cargas aunque no tengas mano libre.\n- **Disparar en cuerpo a cuerpo:** tener un enemigo a 5 ft no te da desventaja con ballestas.\n- **Dos armas:** en el ataque extra de la propiedad Ligera con una ballesta ligera, sumas tu modificador al daño.` },
  { name: "Aplastador", category: "general", text: `${asi("STR o CON")}\n\n- **Empujar:** una vez por turno, al impactar con daño contundente, mueves 5 ft al objetivo (si no es más de una talla mayor).\n- **Crítico mejorado:** tras un crítico contundente, los ataques contra esa criatura tienen ventaja hasta el inicio de tu siguiente turno.` },
  { name: "Duelista defensivo", category: "general", prereq: "DEX 13+", text: `${asi("DEX")}\n\n- **Parada:** con un arma sutil en la mano, reacción al recibir un impacto cuerpo a cuerpo: sumas tu PB a la AC contra ataques cuerpo a cuerpo hasta el inicio de tu siguiente turno (puede hacer fallar el ataque).` },
  { name: "Combatiente con dos armas", category: "general", prereq: "STR o DEX 13+", text: `${asi("STR o DEX")}\n\n- **Dos armas mejorado:** al atacar con un arma ligera en la acción de Atacar, puedes hacer el ataque extra con acción adicional con otra arma cuerpo a cuerpo que no sea a dos manos (aunque no sea ligera). No sumas tu modificador al daño salvo que sea negativo.\n- **Desenvainar rápido:** sacas o guardas dos armas no a dos manos a la vez.` },
  { name: "Duradero", category: "general", text: `${asi("CON")}\n\n- **Desafiar a la muerte:** ventaja en las salvaciones contra muerte.\n- **Recuperación rápida:** acción adicional: gastas un dado de golpe y recuperas lo que saques.` },
  { name: "Adepto elemental", category: "general", prereq: "Lanzamiento de conjuros o Magia del pacto", repeatable: true, text: `${asi("INT, WIS o CHA")}\n\n- **Dominio de la energía:** eliges ácido, frío, fuego, relámpago o trueno. Tus conjuros ignoran la resistencia a ese daño y, al tirar su daño, los 1 cuentan como 2.\n- **Repetible** con otro tipo de daño.` },
  { name: "Tocado por las hadas", category: "general", text: `${asi("INT, WIS o CHA")}\n\n- **Magia feérica:** siempre tienes preparados *Paso brumoso* y un conjuro de nivel 1 de adivinación o encantamiento. Cada uno lo lanzas una vez por descanso largo sin *slot*, o con tus *slots*. Usan la característica que subiste.` },
  { name: "Forcejeador", category: "general", prereq: "STR o DEX 13+", text: `${asi("STR o DEX")}\n\n- **Golpe y agarre:** una vez por turno, al impactar con un golpe sin armas en la acción de Atacar, puedes hacer daño y agarrar a la vez.\n- **Ventaja:** en los ataques contra quien tengas agarrado.\n- **Luchador rápido:** no reduces a la mitad tu velocidad al arrastrar a una criatura agarrada de tu talla o menor.` },
  { name: "Maestro de armas pesadas", category: "general", prereq: "STR 13+", text: `${asi("STR")}\n\n- **Dominio de armas pesadas:** al impactar con un arma pesada en la acción de Atacar, puedes sumar tu PB al daño.\n- **Tajo:** justo después de un crítico con un arma cuerpo a cuerpo, o de dejar a una criatura a 0 HP con ella, haces un ataque con esa arma como acción adicional.` },
  { name: "Muy acorazado", category: "general", prereq: "Entrenamiento con armadura media", text: `${asi("CON o STR")}\n\n- **Armadura:** entrenamiento con armadura pesada.` },
  { name: "Maestro en armadura pesada", category: "general", prereq: "Entrenamiento con armadura pesada", text: `${asi("CON o STR")}\n\n- **Reducción de daño:** con armadura pesada, el daño contundente, cortante y perforante de cada ataque que te impacta se reduce en tu PB.` },
  { name: "Líder inspirador", category: "general", prereq: "WIS o CHA 13+", text: `${asi("WIS o CHA")}\n\n- **Actuación alentadora:** al terminar un descanso corto o largo, hasta seis aliados a 30 ft (tú incluido) que te vean ganan HP temporales iguales a tu nivel de personaje + el modificador que subiste.` },
  { name: "Mente aguda", category: "general", prereq: "INT 13+", text: `${asi("INT")}\n\n- **Saber:** eliges Arcanos, Historia, Investigación, Naturaleza o Religión: ganas competencia, o pericia si ya la tenías.\n- **Estudio rápido:** puedes Estudiar como acción adicional.` },
  { name: "Ligeramente acorazado", category: "general", text: `${asi("STR o DEX")}\n\n- **Armadura:** entrenamiento con armadura ligera y escudos.` },
  { name: "Asesino de magos", category: "general", text: `${asi("STR o DEX")}\n\n- **Romper concentración:** quien se concentra y recibe daño tuyo tiene desventaja en la salvación para mantenerla.\n- **Mente protegida:** si fallas una salvación de INT, WIS o CHA, puedes superarla. Una vez por descanso corto o largo.` },
  { name: "Entrenamiento con armas marciales", category: "general", text: `${asi("STR o DEX")}\n\n- **Armas:** competencia con armas marciales.` },
  { name: "Maestro en armadura media", category: "general", prereq: "Entrenamiento con armadura media", text: `${asi("STR o DEX")}\n\n- **Portador diestro:** con armadura media y DEX 16+, sumas +3 a la AC en vez de +2.` },
  { name: "Moderadamente acorazado", category: "general", prereq: "Entrenamiento con armadura ligera", text: `${asi("STR o DEX")}\n\n- **Armadura:** entrenamiento con armadura media.` },
  { name: "Combatiente montado", category: "general", text: `${asi("STR, DEX o WIS")}\n\n- **Golpe montado:** montado, ventaja al atacar a criaturas no montadas a 5 ft de tu montura y al menos una talla menores que ella.\n- **Apartarse:** si tu montura (montada por ti, ninguno incapacitado) hace una salvación de DEX para recibir medio daño, no recibe daño si la supera y la mitad si la falla.\n- **Desviar:** puedes hacer que un ataque que impacta a tu montura te impacte a ti.` },
  { name: "Observador", category: "general", prereq: "INT o WIS 13+", text: `${asi("INT o WIS")}\n\n- **Observador agudo:** eliges Perspicacia, Investigación o Percepción: ganas competencia, o pericia si ya la tenías.\n- **Búsqueda rápida:** puedes Buscar como acción adicional.` },
  { name: "Perforador", category: "general", text: `${asi("STR o DEX")}\n\n- **Punzada:** una vez por turno, al impactar con daño perforante, repites uno de los dados de daño (usas el nuevo).\n- **Crítico mejorado:** en un crítico perforante, tiras un dado de daño extra.` },
  { name: "Envenenador", category: "general", text: `${asi("DEX o INT")}\n\n- **Veneno potente:** tu daño de veneno ignora la resistencia al veneno.\n- **Preparar veneno:** competencia con útiles de envenenador. Con 1 hora y 50 po de materiales preparas tantas dosis como tu PB. Aplicar una a un arma o munición es una acción adicional; dura 1 minuto o hasta impactar. Quien reciba daño del objeto hace una salvación de CON (DC 8 + el modificador que subiste + PB) o recibe 2d8 de veneno y queda envenenado hasta el final de tu siguiente turno.` },
  { name: "Maestro de armas de asta", category: "general", prereq: "STR o DEX 13+", text: `${asi("STR o DEX")}\n\n- **Golpe con el asta:** justo después de Atacar con un bastón, una lanza o un arma pesada con alcance, acción adicional: ataque con el otro extremo, 1d4 contundente.\n- **Golpe reactivo:** con esas armas, reacción: atacas a una criatura que entra en tu alcance.` },
  { name: "Resiliente", category: "general", text: "- **+1** a una característica cuya salvación no tengas (máximo 20).\n- **Competencia** en las salvaciones de esa característica." },
  { name: "Lanzador de rituales", category: "general", prereq: "INT, WIS o CHA 13+", text: `${asi("INT, WIS o CHA")}\n\n- **Conjuros rituales:** eliges tantos conjuros de nivel 1 con la etiqueta Ritual como tu PB; siempre los tienes preparados y puedes lanzarlos con tus *slots*. Cuando tu PB sube, añades otro. Usan la característica que subiste.\n- **Ritual rápido:** una vez por descanso largo, lanzas uno de ellos con su tiempo normal y sin gastar *slot*.` },
  { name: "Centinela", category: "general", prereq: "STR o DEX 13+", text: `${asi("STR o DEX")}\n\n- **Guardián:** justo después de que una criatura a 5 ft se Destrabe o impacte a otro que no seas tú, puedes hacerle un ataque de oportunidad.\n- **Alto:** si impactas con un ataque de oportunidad, su velocidad pasa a 0 el resto del turno.` },
  { name: "Tocado por las sombras", category: "general", text: `${asi("INT, WIS o CHA")}\n\n- **Magia sombría:** siempre tienes preparados *Invisibilidad* y un conjuro de nivel 1 de ilusión o nigromancia. Cada uno lo lanzas una vez por descanso largo sin *slot*, o con tus *slots*. Usan la característica que subiste.` },
  { name: "Tirador experto", category: "general", prereq: "DEX 13+", text: `${asi("DEX")}\n\n- **Ignorar cobertura:** tus ataques a distancia con armas ignoran la media cobertura y la de tres cuartos.\n- **Disparar en cuerpo a cuerpo:** tener un enemigo a 5 ft no te da desventaja con armas a distancia.\n- **Tiros largos:** el alcance largo no te da desventaja.` },
  { name: "Maestro de escudos", category: "general", prereq: "Entrenamiento con escudos", text: `${asi("STR")}\n\n- **Golpe de escudo:** una vez por turno, si impactas cuerpo a cuerpo a una criatura a 5 ft en la acción de Atacar, la golpeas con el escudo: salvación de STR (DC 8 + STR + PB) o la empujas 5 ft o la derribas.\n- **Interponer el escudo:** con escudo, ante una salvación de DEX para recibir medio daño, reacción: si la superas no recibes daño.` },
  { name: "Experto en habilidades", category: "general", text: "- **+1** a una característica (máximo 20).\n- **Competencia** en una habilidad.\n- **Pericia** en una habilidad en la que ya seas competente." },
  { name: "Merodeador", category: "general", prereq: "DEX 13+", text: `${asi("DEX")}\n\n- **Visión ciega:** 10 ft.\n- **Niebla de guerra:** en combate, ventaja en DEX (Sigilo) al Esconderte.\n- **Francotirador:** si atacas escondido y fallas, no revelas tu posición.` },
  { name: "Tajador", category: "general", text: `${asi("STR o DEX")}\n\n- **Desjarretar:** una vez por turno, al impactar con daño cortante, reduces su velocidad en 10 ft hasta el inicio de tu siguiente turno.\n- **Crítico mejorado:** tras un crítico cortante, el objetivo tiene desventaja en sus ataques hasta el inicio de tu siguiente turno.` },
  { name: "Veloz", category: "general", prereq: "DEX o CON 13+", text: `${asi("DEX o CON")}\n\n- **Velocidad:** +10 ft.\n- **Correr sobre terreno difícil:** al Correr, el terreno difícil no te cuesta movimiento extra ese turno.\n- **Movimiento ágil:** los ataques de oportunidad contra ti tienen desventaja.` },
  { name: "Francotirador de conjuros", category: "general", prereq: "Lanzamiento de conjuros o Magia del pacto", text: `${asi("INT, WIS o CHA")}\n\n- **Ignorar cobertura:** tus ataques de conjuro ignoran la media cobertura y la de tres cuartos.\n- **Lanzar en cuerpo a cuerpo:** tener un enemigo a 5 ft no te da desventaja en ataques de conjuro.\n- **Más alcance:** los conjuros con ataque y alcance de 10+ ft ganan 60 ft.` },
  { name: "Telequinético", category: "general", text: `${asi("INT, WIS o CHA")}\n\n- **Telequinesis menor:** aprendes *Mano de mago*; la lanzas sin componentes verbales ni somáticos, puedes hacer la mano invisible y su alcance gana 30 ft.\n- **Empujón telequinético:** acción adicional: una criatura que ves a 30 ft hace una salvación de STR (DC 8 + el modificador que subiste + PB) o la mueves 5 ft hacia ti o lejos de ti.` },
  { name: "Telépata", category: "general", text: `${asi("INT, WIS o CHA")}\n\n- **Habla telepática:** hablas por telepatía con cualquier criatura que ves a 60 ft, en un idioma que conozcas (ella no puede responder así).\n- **Detectar pensamientos:** siempre lo tienes preparado; lo lanzas una vez por descanso largo sin *slot* ni componentes, o con tus *slots*.` },
  { name: "Lanzador de guerra", category: "general", prereq: "Lanzamiento de conjuros o Magia del pacto", text: `${asi("INT, WIS o CHA")}\n\n- **Concentración:** ventaja en las salvaciones de CON para mantenerla.\n- **Conjuro reactivo:** cuando una criatura provoca tu ataque de oportunidad al salir de tu alcance, puedes lanzarle un conjuro de una acción que solo la tenga a ella de objetivo.\n- **Componentes somáticos:** los haces aunque tengas armas o escudo en las manos.` },
  { name: "Maestro de armas", category: "general", text: `${asi("STR o DEX")}\n\n- **Maestría:** puedes usar la maestría de un tipo de arma sencilla o marcial en la que seas competente. Puedes cambiarlo tras cada descanso largo.` },

  // ——— Estilo de combate ———
  { name: "Arquería", category: "estilo", text: "+2 a las tiradas de ataque con armas a distancia." },
  { name: "Combate a ciegas", category: "estilo", text: "Visión ciega de 10 ft." },
  { name: "Defensa", category: "estilo", text: "Con armadura ligera, media o pesada, +1 a la AC." },
  { name: "Duelo", category: "estilo", text: "Con un arma cuerpo a cuerpo en una mano y ninguna otra arma, +2 al daño con ella." },
  { name: "Combate con armas a dos manos", category: "estilo", text: "Al tirar daño con un arma cuerpo a cuerpo a dos manos o versátil empuñada con ambas, los 1 y 2 de los dados cuentan como 3." },
  { name: "Intercepción", category: "estilo", text: "Reacción cuando una criatura que ves impacta a otra a 5 ft de ti: reduces el daño en 1d10 + tu PB. Necesitas un escudo o un arma sencilla o marcial en la mano." },
  { name: "Protección", category: "estilo", text: "Con un escudo, reacción cuando una criatura que ves ataca a otro objetivo a 5 ft de ti: le impones desventaja a ese ataque y a los demás contra el objetivo hasta el inicio de tu siguiente turno, mientras sigas a 5 ft." },
  { name: "Combate con armas arrojadizas", category: "estilo", text: "+2 al daño cuando impactas con un ataque a distancia con un arma arrojadiza." },
  { name: "Combate con dos armas", category: "estilo", text: "En el ataque extra de la propiedad Ligera, sumas tu modificador de característica al daño." },
  { name: "Combate sin armas", category: "estilo", text: "Tus golpes sin armas pueden hacer 1d6 + STR contundente (1d8 si no empuñas armas ni escudo). Al inicio de cada turno, puedes hacer 1d4 contundente a una criatura que tengas agarrada." },

  // ——— Dones épicos (nivel 19+) ———
  { name: "Don de destreza en combate", category: "epica", text: `**+1** a una característica (máximo 30).\n\n- **Puntería sin par:** al fallar un ataque, puedes impactar. Una vez por ronda (se recupera al inicio de tu turno).` },
  { name: "Don de viaje dimensional", category: "epica", text: `**+1** a una característica (máximo 30).\n\n- **Pasos parpadeantes:** justo después de la acción de Atacar o de Magia, te teletransportas hasta 30 ft a un espacio que veas.` },
  { name: "Don de resistencia a la energía", category: "epica", text: `**+1** a una característica (máximo 30).\n\n- **Resistencias:** a dos tipos entre ácido, frío, fuego, relámpago, necrótico, veneno, psíquico, radiante y trueno (puedes cambiarlos tras cada descanso largo).\n- **Redirigir:** al recibir uno de esos daños, reacción: una criatura que ves a 60 ft sin cobertura total hace una salvación de DEX (DC 8 + CON + PB) o recibe 2d12 + CON de ese tipo.` },
  { name: "Don del destino", category: "epica", text: `**+1** a una característica (máximo 30).\n\n- **Mejorar el destino:** cuando tú u otra criatura a 60 ft supera o falla una prueba d20, tiras 2d4 y lo sumas o restas. Se recupera al tirar iniciativa o con un descanso corto o largo.` },
  { name: "Don de fortaleza", category: "epica", text: `**+1** a una característica (máximo 30).\n\n- **Salud reforzada:** +40 HP máximos. Una vez por turno, al recuperar HP, recuperas además tu CON.` },
  { name: "Don de ofensiva irresistible", category: "epica", text: `**+1** a STR o DEX (máximo 30).\n\n- **Superar defensas:** tu daño contundente, cortante y perforante ignora la resistencia.\n- **Golpe abrumador:** con un 20 natural en un ataque, daño extra igual a la puntuación de la característica que subiste.` },
  { name: "Don de recuperación", category: "epica", text: `**+1** a una característica (máximo 30).\n\n- **Última resistencia:** al caer a 0 HP, quedas en 1 y recuperas la mitad de tus HP máximos. Una vez por descanso largo.\n- **Recuperar vitalidad:** reserva de 10d10; acción adicional: gastas dados y recuperas el total. Se recupera con un descanso largo.` },
  { name: "Don de habilidad", category: "epica", text: `**+1** a una característica (máximo 30).\n\n- **Experto en todo:** competencia en todas las habilidades.\n- **Pericia** en una habilidad.` },
  { name: "Don de velocidad", category: "epica", text: `**+1** a una característica (máximo 30).\n\n- **Escapista:** acción adicional: Destrabarse, que además termina un agarre sobre ti.\n- **Rapidez:** +30 ft de velocidad.` },
  { name: "Don de recuperar conjuros", category: "epica", prereq: "Lanzamiento de conjuros", text: `**+1** a INT, WIS o CHA (máximo 30).\n\n- **Lanzamiento libre:** al lanzar con un *slot* de nivel 1 a 4, tiras 1d4: si coincide con el nivel del *slot*, no se gasta.` },
  { name: "Don del espíritu nocturno", category: "epica", text: `**+1** a una característica (máximo 30).\n\n- **Fundirse con las sombras:** en luz tenue u oscuridad, acción adicional: quedas invisible hasta que hagas una acción, acción adicional o reacción.\n- **Forma sombría:** en luz tenue u oscuridad, resistencia a todo el daño salvo psíquico y radiante.` },
  { name: "Don de visión verdadera", category: "epica", text: `**+1** a una característica (máximo 30).\n\n- **Visión verdadera:** 60 ft.` },
];

/** Dotes de origen por nombre (para el trasfondo y el editor). */
export const ORIGIN_FEAT_NAMES = FEATS.filter((f) => f.category === "origen").map((f) => f.name);

/** «Iniciado en la magia» se elige con su lista, como la da el trasfondo. */
export const featChoices = (names: string[]) =>
  names.flatMap((n) => (n === "Iniciado en la magia" ? ["Clérigo", "Druida", "Mago"].map((l) => `${n} (${l})`) : [n]));

/** Dotes que dan competencias o pericias en habilidades (Hábil: tres, o herramientas; Experto en habilidades: una y una pericia). */
export const SKILL_FEATS: Record<string, { proficiencies: number; expertise: number; tools?: boolean }> = {
  "Hábil": { proficiencies: 3, expertise: 0, tools: true },
  "Experto en habilidades": { proficiencies: 1, expertise: 1 },
};

/** Especies que dan una dote de origen a elección (el humano, por Versátil). */
export const speciesGivesFeat = (species: string) => species === "Humano";

/** Todas las dotes del personaje: las de `feats` (trasfondo, nivel…) y la de su especie. */
export const allFeats = (c: { feats?: string[]; speciesFeat?: string }) => [...(c.feats ?? []), ...(c.speciesFeat ? [c.speciesFeat] : [])];

/**
 * Dotes de origen que puede tomar con Versátil: todas menos las que ya tiene y no se repiten
 * («Hábil» sí; «Iniciado en la magia» solo con otra lista).
 */
export const speciesFeatOptions = (c: { feats: string[] }) =>
  featChoices(ORIGIN_FEAT_NAMES).filter((n) => !c.feats.includes(n) || (featOf(n)?.repeatable && !n.startsWith("Iniciado en la magia")));

const byName = new Map(FEATS.map((f) => [f.name, f]));
/** Clave del texto en inglés: el nombre en español sin la lista de «Iniciado en la magia (Mago)». */
export const featKey = (name: string) => featOf(name)?.name;

/** Dote por nombre. «Iniciado en la magia (Mago)» usa la de «Iniciado en la magia»; «Arquería» encuentra «Arquería» del estilo. */
export const featOf = (name: string) => byName.get(name) ?? byName.get(name.replace(/\s*\(.*\)$/, ""));

const ABILITY_RE = /\*\*\+1\*\* a ([^(]+?) \(máximo (\d+)\)/;
/**
 * El +1 de una dote: entre qué características y hasta qué máximo («+1 a INT, WIS o CHA (máximo 20)»).
 * «una característica» es cualquiera; «cuya salvación no tengas» (Resiliente) descarta las salvaciones de `c`.
 */
export function featAbilityBoost(feat: string, c?: Pick<Character, "saveProficiencies">): { options: AbilityKey[]; max: number } | undefined {
  const m = ABILITY_RE.exec(featOf(feat)?.text ?? "");
  if (!m) return undefined;
  const any = /^una característica/.exec(m[1]);
  const options = any ? ABILITIES : m[1].split(/,\s*|\s+o\s+/).map((x) => x.trim()).filter((a): a is AbilityKey => ABILITIES.includes(a as AbilityKey));
  const unsaved = /cuya salvación no tengas/.test(m[1]);
  return { options: unsaved && c ? options.filter((a) => !c.saveProficiencies.includes(a)) : options, max: +m[2] };
}
