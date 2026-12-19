import type { ClassId } from "../types/character";
import type { Spell } from "../types/spells";

/**
 * Conjuros del Manual del Jugador 2024 que no están en el SRD 5.2 (uso personal). Resumen propio en español; el original
 * en inglés está en data/spellsPhbEn.ts y se carga aparte, como el del SRD. Las invocaciones incluyen el perfil del espíritu.
 */
const V = true, S = true;

/** Párrafo con el perfil de un espíritu invocado (CA, HP, velocidad y características), en el formato de RichText. */
const spirit = (title: string, rows: string[]) => `**${title}**\n\n${rows.map((r) => `- ${r}`).join("\n")}`;
const INVOKED = "Es aliado tuyo y de tus aliados, comparte tu iniciativa y actúa justo después de ti. Obedece tus órdenes verbales (sin acción); si no le das ninguna, esquiva y se aparta del peligro. Desaparece a 0 HP o al terminar el conjuro.";
const SPIRIT_LEVEL = "Usa el nivel del *slot* como nivel del conjuro en el perfil.";

export const PHB_SPELLS: Spell[] = [
  // — Trucos —
  { id: "proteccion-contra-armas", name: "Protección contra armas", level: 0, school: "Abjuración", time: "action", range: "Personal", components: { v: V, s: S }, duration: "1 minuto", concentration: true,
    text: "Mientras dure, cada vez que una criatura haga una tirada de ataque contra ti, resta 1d4 a la tirada." },
  { id: "amistad", name: "Amistad", level: 0, school: "Encantamiento", time: "action", range: "10 ft", components: { s: S, m: "un poco de maquillaje" }, duration: "1 minuto", concentration: true,
    save: "WIS",
    text: "Una criatura que veas hace una salvación de WIS o queda hechizada mientras dure. La supera automáticamente si no es humanoide, si estás luchando contra ella o si ya le lanzaste este conjuro en las últimas 24 horas. Termina antes si recibe daño o si haces una tirada de ataque, causas daño u obligas a alguien a salvar. Al terminar, sabe que la hechizaste." },
  { id: "astilla-mental", name: "Astilla mental", level: 0, school: "Encantamiento", time: "action", range: "60 ft", components: { v: V }, duration: "1 asalto",
    save: "INT", damage: { dice: "1d6", type: "psíquico", cantripScales: true },
    text: "Una criatura que veas supera una salvación de INT o sufre 1d6 de daño psíquico y resta 1d4 a la siguiente salvación que haga antes del final de tu próximo turno.",
    higher: "El daño aumenta 1d6 a los niveles 5, 11 y 17." },
  { id: "palmada-atronadora", name: "Palmada atronadora", level: 0, school: "Evocación", time: "action", range: "Personal", components: { s: S }, duration: "Instantánea",
    save: "CON", damage: { dice: "1d6", type: "trueno", cantripScales: true }, area: { kind: "emanation", radius: 5 }, areaFrom: "self",
    text: "Cada criatura en una emanación de 5 ft a tu alrededor supera una salvación de CON o sufre 1d6 de daño de trueno. El estruendo se oye a 100 ft.",
    higher: "El daño aumenta 1d6 a los niveles 5, 11 y 17." },
  { id: "doblar-por-los-muertos", name: "Doblar por los muertos", level: 0, school: "Nigromancia", time: "action", range: "60 ft", components: { v: V, s: S }, duration: "Instantánea",
    save: "WIS", damage: { dice: "1d8", type: "necrótico", cantripScales: true },
    text: "Suena una campana fúnebre junto a una criatura que veas. Supera una salvación de WIS o sufre 1d8 de daño necrótico; si ya le faltaba algún HP, 1d12 en su lugar.",
    higher: "El daño aumenta un dado a los niveles 5 (2d8 o 2d12), 11 (3d8 o 3d12) y 17 (4d8 o 4d12)." },
  { id: "palabra-radiante", name: "Palabra radiante", level: 0, school: "Evocación", time: "action", range: "Personal", components: { v: V, m: "un amuleto con forma de sol" }, duration: "Instantánea",
    save: "CON", damage: { dice: "1d6", type: "radiante", cantripScales: true }, area: { kind: "emanation", radius: 5 }, areaFrom: "self",
    text: "Un destello sale de ti en una emanación de 5 ft. Cada criatura que elijas y veas dentro supera una salvación de CON o sufre 1d6 de daño radiante.",
    higher: "El daño aumenta 1d6 a los niveles 5, 11 y 17." },

  // — Nivel 1 —
  { id: "armadura-de-agathys", name: "Armadura de Agathys", level: 1, school: "Abjuración", time: "bonus", range: "Personal", components: { v: V, s: S, m: "un trozo de cristal azul" }, duration: "1 hora",
    text: "Una escarcha mágica te rodea: ganas 5 HP temporales. Si una criatura te acierta con un ataque cuerpo a cuerpo mientras dure, sufre 5 de daño de frío. Termina antes si te quedas sin HP temporales.",
    higher: "Los HP temporales y el daño de frío aumentan 5 por cada nivel de *slot* por encima del 1." },
  { id: "brazos-de-hadar", name: "Brazos de Hadar", level: 1, school: "Conjuración", time: "action", range: "Personal", components: { v: V, s: S }, duration: "Instantánea",
    save: "STR", damage: { dice: "2d6", type: "necrótico", perSlot: "1d6" }, area: { kind: "emanation", radius: 10 }, areaFrom: "self",
    text: "Brotan tentáculos de ti. Cada criatura en una emanación de 10 ft hace una salvación de STR: si falla, sufre 2d6 de daño necrótico y no puede usar reacciones hasta el inicio de su siguiente turno; si la supera, solo la mitad del daño.",
    higher: "+1d6 por cada nivel de *slot* por encima del 1." },
  { id: "duelo-obligado", name: "Duelo obligado", level: 1, school: "Encantamiento", time: "bonus", range: "30 ft", components: { v: V }, duration: "1 minuto", concentration: true,
    save: "WIS",
    text: "Una criatura que veas hace una salvación de WIS. Si falla, tiene desventaja en los ataques contra criaturas que no seas tú y no puede alejarse voluntariamente a más de 30 ft de ti. Termina si atacas o lanzas un conjuro a otro enemigo, si un aliado tuyo daña al objetivo o si acabas tu turno a más de 30 ft de él." },
  { id: "lluvia-de-espinas", name: "Lluvia de espinas", level: 1, school: "Conjuración", time: "bonus", range: "Personal", components: { v: V }, duration: "Instantánea",
    save: "DEX", damage: { dice: "1d10", type: "perforante", perSlot: "1d10" }, area: { kind: "sphere", radius: 5 }, areaFrom: "point",
    text: "Justo después de acertar con un arma a distancia, brota una lluvia de espinas. El objetivo y cada criatura a 5 ft de él hacen una salvación de DEX: 1d10 de daño perforante si fallan, la mitad si la superan.",
    higher: "+1d10 por cada nivel de *slot* por encima del 1." },
  { id: "castigo-atronador", name: "Castigo atronador", level: 1, school: "Evocación", time: "bonus", range: "Personal", components: { v: V }, duration: "Instantánea",
    save: "STR", damage: { dice: "2d6", type: "trueno", perSlot: "1d6" },
    text: "Justo después de acertar con un arma cuerpo a cuerpo o un ataque sin armas, el golpe suena como un trueno audible a 300 ft: +2d6 de daño de trueno. Si el objetivo es una criatura, supera una salvación de STR o es empujado 10 ft y queda derribado.",
    higher: "+1d6 por cada nivel de *slot* por encima del 1." },
  { id: "rayo-de-bruja", name: "Rayo de bruja", level: 1, school: "Evocación", time: "action", range: "60 ft", components: { v: V, s: S, m: "una ramita alcanzada por un rayo" }, duration: "1 minuto", concentration: true,
    attack: true, damage: { dice: "2d12", type: "relámpago", perSlot: "1d12" },
    text: "Un arco de relámpago te une a una criatura. Haz un ataque de conjuro a distancia: si aciertas, sufre 2d12 de daño de relámpago. En tus turnos siguientes, con una acción adicional le haces 1d12 de daño de relámpago automáticamente, aunque el primer ataque fallara. Termina si sale del alcance o tiene cobertura total contra ti.",
    higher: "El daño inicial aumenta 1d12 por cada nivel de *slot* por encima del 1." },
  { id: "castigo-iracundo", name: "Castigo iracundo", level: 1, school: "Nigromancia", time: "bonus", range: "Personal", components: { v: V }, duration: "1 minuto",
    save: "WIS", damage: { dice: "1d6", type: "necrótico", perSlot: "1d6" },
    text: "Justo después de acertar con un arma cuerpo a cuerpo o un ataque sin armas: +1d6 de daño necrótico, y el objetivo supera una salvación de WIS o queda asustado mientras dure. Repite la salvación al final de cada uno de sus turnos y, si la supera, termina.",
    higher: "+1d6 por cada nivel de *slot* por encima del 1." },

  // — Nivel 2 —
  { id: "vigor-arcano", name: "Vigor arcano", level: 2, school: "Abjuración", time: "bonus", range: "Personal", components: { v: V, s: S }, duration: "Instantánea",
    text: "Tiras uno o dos de tus dados de golpe sin gastar y recuperas esa cantidad de HP más tu mod. de lanzamiento. Esos dados quedan gastados.",
    higher: "Puedes tirar un dado de golpe más por cada nivel de *slot* por encima del 2." },
  { id: "sentidos-de-bestia", name: "Sentidos de bestia", level: 2, school: "Adivinación", time: "action", range: "Toque", components: { s: S }, duration: "1 hora", concentration: true, ritual: true,
    text: "Tocas a una bestia voluntaria. Mientras dure, puedes percibir a través de sus sentidos además de los tuyos, y te beneficias de sus sentidos especiales." },
  { id: "nube-de-dagas", name: "Nube de dagas", level: 2, school: "Conjuración", time: "action", range: "60 ft", components: { v: V, s: S, m: "una esquirla de cristal" }, duration: "1 minuto", concentration: true,
    damage: { dice: "4d4", type: "cortante", perSlot: "2d4" }, area: { kind: "cube", side: 5 }, areaFrom: "point",
    text: "Dagas giratorias llenan un cubo de 5 ft. Cada criatura dentro sufre 4d4 de daño cortante, y también quien entre o acabe su turno ahí, o cuyo espacio invada el cubo (una vez por turno). En tus turnos siguientes, con una acción mágica teletransportas el cubo hasta 30 ft.",
    higher: "+2d4 por cada nivel de *slot* por encima del 2." },
  { id: "cordon-de-flechas", name: "Cordón de flechas", level: 2, school: "Transmutación", time: "action", range: "Toque", components: { v: V, s: S, m: "una trenza ornamental" }, duration: "8 horas",
    save: "DEX", damage: { dice: "2d4", type: "perforante" }, area: { kind: "emanation", radius: 30 }, areaFrom: "self",
    text: "Clavas en el suelo de tu espacio hasta cuatro flechas o virotes no mágicos, que no se pueden arrancar. Cuando una criatura que no seas tú entra por primera vez en un turno a 30 ft de ellos o termina ahí su turno, uno sale volando: supera una salvación de DEX o sufre 2d4 de daño perforante, y la munición se destruye. Puedes excluir a las criaturas que quieras. Termina cuando no queda munición clavada.",
    higher: "Dos piezas de munición más por cada nivel de *slot* por encima del 2." },
  { id: "corona-de-locura", name: "Corona de locura", level: 2, school: "Encantamiento", time: "action", range: "120 ft", components: { v: V, s: S }, duration: "1 minuto", concentration: true,
    save: "WIS",
    text: "Un humanoide que veas supera una salvación de WIS o queda hechizado. En cada uno de sus turnos, antes de moverse, debe usar su acción para atacar cuerpo a cuerpo a una criatura que elijas mentalmente (si no eliges o no hay nadie a su alcance, actúa con normalidad). Repite la salvación al final de cada turno y, si la supera, termina. En tus turnos siguientes debes usar una acción mágica para mantener el control o el conjuro termina." },
  { id: "invocar-bestia", name: "Invocar bestia", level: 2, school: "Conjuración", time: "action", range: "90 ft", components: { v: V, s: S, m: "una pluma, pelo y una cola de pez dentro de una bellota dorada de 200+ po" }, duration: "1 hora", concentration: true,
    text: `Un espíritu bestial aparece en un espacio libre que veas, con el aspecto de un animal del entorno que elijas: aire, tierra o agua. ${INVOKED}

${spirit("Espíritu bestial (bestia Pequeña)", [
  "AC 11 + nivel del conjuro. HP 20 (aire) o 30 (tierra y agua) + 5 por nivel por encima del 2.",
  "Velocidad 30 ft; trepar 30 ft (tierra), volar 60 ft (aire), nadar 30 ft (agua). Visión en la oscuridad 60 ft.",
  "STR 18, DEX 11, CON 16, INT 4, WIS 14, CHA 5.",
  "Sobrevuelo (aire): no provoca ataques de oportunidad al salir volando del alcance. Tácticas de manada (tierra y agua): ventaja si un aliado no incapacitado está a 5 ft del objetivo. Agua: solo respira bajo el agua.",
  "Ataque múltiple: tantos Desgarros como la mitad del nivel del conjuro. Desgarro: tu bono de ataque de conjuro, alcance 5 ft; 1d8 + 4 + nivel de daño perforante.",
])}`,
    higher: SPIRIT_LEVEL },

  // — Nivel 3 —
  { id: "aura-de-vitalidad", name: "Aura de vitalidad", level: 3, school: "Abjuración", time: "action", range: "Personal", components: { v: V }, duration: "1 minuto", concentration: true,
    heal: { dice: "2d6" }, area: { kind: "emanation", radius: 30 }, areaFrom: "self",
    text: "Un aura te rodea en una emanación de 30 ft. Al crearla y al inicio de cada uno de tus turnos, puedes curar 2d6 HP a una criatura dentro." },
  { id: "conjurar-andanada", name: "Conjurar andanada", level: 3, school: "Conjuración", time: "action", range: "Personal", components: { v: V, s: S, m: "un arma cuerpo a cuerpo o a distancia de al menos 1 pc" }, duration: "Instantánea",
    save: "DEX", damage: { dice: "5d8", type: "fuerza", perSlot: "1d8" }, area: { kind: "cone", length: 60 }, areaFrom: "self",
    text: "Blandes el arma y salen disparadas copias espectrales (o su munición). Cada criatura que elijas y veas en un cono de 60 ft hace una salvación de DEX: 5d8 de daño de fuerza si falla, la mitad si la supera.",
    higher: "+1d8 por cada nivel de *slot* por encima del 3." },
  { id: "manto-del-cruzado", name: "Manto del cruzado", level: 3, school: "Evocación", time: "action", range: "Personal", components: { v: V }, duration: "1 minuto", concentration: true,
    area: { kind: "emanation", radius: 30 }, areaFrom: "self", damage: { dice: "1d4", type: "radiante extra" },
    text: "Irradias un aura en una emanación de 30 ft. Dentro, tú y tus aliados hacéis 1d4 de daño radiante adicional al acertar con un arma o un ataque sin armas." },
  { id: "arma-elemental", name: "Arma elemental", level: 3, school: "Transmutación", time: "action", range: "Toque", components: { v: V, s: S }, duration: "1 hora", concentration: true,
    text: "Un arma no mágica que tocas se vuelve mágica. Elige ácido, frío, fuego, relámpago o trueno: mientras dure, tiene +1 a las tiradas de ataque y hace 1d4 de daño adicional de ese tipo al acertar.",
    higher: "Con un *slot* de nivel 5–6, +2 al ataque y 2d4 de daño; con uno de nivel 7+, +3 y 3d4." },
  { id: "fingir-muerte", name: "Fingir muerte", level: 3, school: "Nigromancia", time: "action", range: "Toque", components: { v: V, s: S, m: "una pizca de tierra de cementerio" }, duration: "1 hora", ritual: true,
    text: "Una criatura voluntaria que tocas entra en un estado cataléptico indistinguible de la muerte, incluso para conjuros que examinen su estado. Mientras dure está cegada e incapacitada y su velocidad es 0; tiene resistencia a todo el daño salvo el psíquico e inmunidad al estado envenenado." },
  { id: "hambre-de-hadar", name: "Hambre de Hadar", level: 3, school: "Conjuración", time: "action", range: "150 ft", components: { v: V, s: S, m: "un tentáculo en salmuera" }, duration: "1 minuto", concentration: true,
    save: "DEX", damage: { dice: "2d6", type: "frío y ácido", perSlot: "1d6" }, area: { kind: "sphere", radius: 20 }, areaFrom: "point",
    text: "Abres un portal al Reino Lejano: una esfera de oscuridad de 20 ft de radio que es terreno difícil, donde ninguna luz ilumina y quien esté del todo dentro queda cegado. Susurros y chapoteos se oyen a 30 ft. Quien empiece su turno dentro sufre 2d6 de daño de frío; quien termine su turno dentro supera una salvación de DEX o sufre 2d6 de daño de ácido.",
    higher: "El daño de frío o el de ácido (a tu elección) aumenta 1d6 por cada nivel de *slot* por encima del 3." },
  { id: "flecha-relampagueante", name: "Flecha relampagueante", level: 3, school: "Transmutación", time: "bonus", range: "Personal", components: { v: V, s: S }, duration: "Instantánea",
    save: "DEX", damage: { dice: "4d8", type: "relámpago", perSlot: "1d8" }, area: { kind: "sphere", radius: 10 }, areaFrom: "point",
    text: "Justo después de acertar o fallar un ataque a distancia con un arma, el arma o la munición se convierte en un rayo. En vez del efecto del ataque, el objetivo sufre 4d8 de daño de relámpago si acertaste o la mitad si fallaste. Luego cada criatura a 10 ft del objetivo hace una salvación de DEX: 2d8 de daño de relámpago si falla, la mitad si la supera. El arma o la munición vuelve a la normalidad.",
    higher: "Ambos daños aumentan 1d8 por cada nivel de *slot* por encima del 3." },
  { id: "invocar-feerico", name: "Invocar feérico", level: 3, school: "Conjuración", time: "action", range: "90 ft", components: { v: V, s: S, m: "una flor dorada de 300+ po" }, duration: "1 hora", concentration: true,
    text: `Un espíritu feérico aparece en un espacio libre que veas, con el aspecto de un feérico marcado por el talante que elijas: furioso, jovial o travieso. ${INVOKED}

${spirit("Espíritu feérico (feérico Pequeño)", [
  "AC 12 + nivel del conjuro. HP 30 + 10 por nivel por encima del 3.",
  "Velocidad 30 ft, volar 30 ft. Visión en la oscuridad 60 ft. Inmune a hechizado.",
  "STR 13, DEX 16, CON 14, INT 14, WIS 11, CHA 16.",
  "Ataque múltiple: tantos Filos feéricos como la mitad del nivel del conjuro. Filo feérico: tu bono de ataque de conjuro, alcance 5 ft; 2d6 + 3 + nivel de daño de fuerza.",
  "Paso feérico (acción adicional): se teletransporta hasta 30 ft y, según su talante, furioso: ventaja en su siguiente ataque este turno; jovial: una criatura a 10 ft supera una salvación de WIS (tu DC) o queda hechizada por ti y el espíritu 1 minuto o hasta que reciba daño; travieso: llena de oscuridad mágica un cubo de 10 ft a 5 ft de él hasta el final de su siguiente turno.",
])}`,
    higher: SPIRIT_LEVEL },
  { id: "invocar-muerto-viviente", name: "Invocar muerto viviente", level: 3, school: "Nigromancia", time: "action", range: "90 ft", components: { v: V, s: S, m: "una calavera dorada de 300+ po" }, duration: "1 hora", concentration: true,
    text: `Un espíritu no muerto aparece en un espacio libre que veas, con la forma que elijas: fantasmal, pútrida o esquelética. ${INVOKED}

${spirit("Espíritu no muerto (muerto viviente Mediano)", [
  "AC 11 + nivel del conjuro. HP 30 (fantasmal y pútrido) o 20 (esquelético) + 10 por nivel por encima del 3.",
  "Velocidad 30 ft; volar 40 ft levitando (fantasmal). Visión en la oscuridad 60 ft.",
  "STR 12, DEX 16, CON 15, INT 4, WIS 10, CHA 9. Inmune al daño necrótico y de veneno, y a agotamiento, asustado, paralizado y envenenado.",
  "Aura purulenta (pútrido): quien empiece su turno a 5 ft supera una salvación de CON (tu DC) o queda envenenado hasta el inicio de su siguiente turno. Paso incorpóreo (fantasmal): atraviesa criaturas y objetos como terreno difícil; si acaba dentro de un objeto, sale al espacio libre más cercano y sufre 1d10 de fuerza por cada 5 ft.",
  "Ataque múltiple: la mitad del nivel del conjuro. Toque mortal (fantasmal): cuerpo a cuerpo, 1d8 + 3 + nivel necrótico y asustado hasta el final de su siguiente turno. Descarga sepulcral (esquelético): a distancia 150 ft, 2d4 + 3 + nivel necrótico. Garra putrefacta (pútrido): cuerpo a cuerpo, 1d6 + 3 + nivel cortante; si el objetivo está envenenado, queda paralizado hasta el final de su siguiente turno.",
])}`,
    higher: SPIRIT_LEVEL },

  // — Nivel 4 —
  { id: "aura-de-pureza", name: "Aura de pureza", level: 4, school: "Abjuración", time: "action", range: "Personal", components: { v: V }, duration: "10 minutos", concentration: true,
    area: { kind: "emanation", radius: 30 }, areaFrom: "self",
    text: "Un aura te rodea en una emanación de 30 ft. Dentro, tú y tus aliados tenéis resistencia al daño de veneno y ventaja en las salvaciones para evitar o terminar efectos que causen cegado, hechizado, ensordecido, asustado, paralizado, envenenado o aturdido." },
  { id: "fuente-de-luz-de-luna", name: "Fuente de luz de luna", level: 4, school: "Evocación", time: "action", range: "Personal", components: { v: V, s: S }, duration: "10 minutos", concentration: true,
    damage: { dice: "2d6", type: "radiante" },
    text: "Una luz fría te envuelve: luz brillante en 20 ft y tenue 20 ft más. Mientras dure, tienes resistencia al daño radiante y tus ataques cuerpo a cuerpo hacen 2d6 de daño radiante adicional. Además, justo después de que te dañe una criatura que veas a 60 ft, puedes usar tu reacción para que haga una salvación de CON: si falla, queda cegada hasta el final de tu siguiente turno." },
  { id: "enredadera-aferradora", name: "Enredadera aferradora", level: 4, school: "Conjuración", time: "bonus", range: "60 ft", components: { v: V, s: S }, duration: "1 minuto", concentration: true,
    attack: true, damage: { dice: "4d8", type: "contundente" },
    text: "Brota una enredadera en un espacio libre que veas. Haz un ataque de conjuro cuerpo a cuerpo contra una criatura a 30 ft de ella: si aciertas, sufre 4d8 de daño contundente y es arrastrada hasta 30 ft hacia la enredadera; si es Enorme o menor, queda apresada (escapar: tu DC). Solo apresa a una criatura a la vez y puedes soltarla sin acción. En tus turnos siguientes repites el ataque con una acción adicional.",
    higher: "Puede apresar a una criatura más por cada nivel de *slot* por encima del 4." },
  { id: "invocar-aberracion", name: "Invocar aberración", level: 4, school: "Conjuración", time: "action", range: "90 ft", components: { v: V, s: S, m: "un tentáculo en salmuera y un ojo en un vial con incrustaciones de platino de 400+ po" }, duration: "1 hora", concentration: true,
    text: `Un espíritu aberrante aparece en un espacio libre que veas, con el aspecto que elijas: contemplador, azotamentes o slaad. ${INVOKED}

${spirit("Espíritu aberrante (aberración Mediana)", [
  "AC 11 + nivel del conjuro. HP 40 + 10 por nivel por encima del 4.",
  "Velocidad 30 ft; volar 30 ft levitando (contemplador). Visión en la oscuridad 60 ft. Inmune al daño psíquico.",
  "STR 16, DEX 10, CON 15, INT 16, WIS 10, CHA 6.",
  "Regeneración (slaad): recupera 5 HP al inicio de su turno si tiene al menos 1. Aura susurrante (azotamentes): al inicio de su turno, si no está incapacitado, cada criatura a 5 ft salvo tú supera una salvación de WIS (tu DC) o sufre 2d6 psíquico.",
  "Ataque múltiple: la mitad del nivel del conjuro. Garra (slaad): cuerpo a cuerpo, 1d10 + 3 + nivel cortante y no recupera HP hasta el inicio del siguiente turno del espíritu. Rayo ocular (contemplador): a distancia 150 ft, 1d8 + 3 + nivel psíquico. Golpe psíquico (azotamentes): cuerpo a cuerpo, 1d8 + 3 + nivel psíquico.",
])}`,
    higher: SPIRIT_LEVEL },
  { id: "invocar-constructo", name: "Invocar constructo", level: 4, school: "Conjuración", time: "action", range: "90 ft", components: { v: V, s: S, m: "un cofre con cerradura de 400+ po" }, duration: "1 hora", concentration: true,
    text: `El espíritu de un constructo aparece en un espacio libre que veas, como una estatua animada del material que elijas: arcilla, metal o piedra. ${INVOKED}

${spirit("Espíritu constructo (constructo Mediano)", [
  "AC 13 + nivel del conjuro. HP 40 + 15 por nivel por encima del 4.",
  "Velocidad 30 ft. Visión en la oscuridad 60 ft. Resistencia al veneno; inmune a hechizado, agotamiento, asustado, paralizado y envenenado.",
  "STR 18, DEX 10, CON 18, INT 14, WIS 11, CHA 5.",
  "Cuerpo ardiente (metal): quien lo acierte cuerpo a cuerpo o empiece su turno apresado por él sufre 1d10 de fuego. Letargo pétreo (piedra): cuando una criatura que vea empieza su turno a 10 ft, supera una salvación de WIS (tu DC) o hasta el inicio de su siguiente turno no puede hacer ataques de oportunidad y su velocidad se reduce a la mitad.",
  "Ataque múltiple: tantos Golpes como la mitad del nivel del conjuro. Golpe: cuerpo a cuerpo, 1d8 + 4 + nivel contundente. Arremetida furiosa (arcilla, reacción al recibir daño de una criatura): le da un Golpe si puede o se mueve hacia ella hasta media velocidad sin provocar ataques de oportunidad.",
])}`,
    higher: SPIRIT_LEVEL },
  { id: "invocar-elemental", name: "Invocar elemental", level: 4, school: "Conjuración", time: "action", range: "90 ft", components: { v: V, s: S, m: "aire, un guijarro, ceniza y agua dentro de un vial con incrustaciones de oro de 400+ po" }, duration: "1 hora", concentration: true,
    text: `Un espíritu elemental aparece en un espacio libre que veas, como una figura bípeda envuelta en el elemento que elijas: aire, tierra, fuego o agua. ${INVOKED}

${spirit("Espíritu elemental (elemental Mediano)", [
  "AC 11 + nivel del conjuro. HP 50 + 10 por nivel por encima del 4.",
  "Velocidad 40 ft; excavar 40 ft (tierra), volar 40 ft levitando (aire), nadar 40 ft (agua). Visión en la oscuridad 60 ft.",
  "STR 18, DEX 15, CON 17, INT 4, WIS 10, CHA 16. Resistencias: ácido (agua); relámpago y trueno (aire); perforante y cortante (tierra). Inmune al fuego (fuego) y al veneno, y a agotamiento, paralizado, petrificado y envenenado.",
  "Forma amorfa (aire, fuego y agua): pasa por huecos de 1 pulgada sin que cuente como terreno difícil.",
  "Ataque múltiple: tantos Golpes como la mitad del nivel del conjuro. Golpe: cuerpo a cuerpo, 1d10 + 4 + nivel de daño contundente (tierra), frío (agua), relámpago (aire) o fuego (fuego).",
])}`,
    higher: SPIRIT_LEVEL },

  // — Nivel 5 —
  { id: "castigo-desterrador", name: "Castigo desterrador", level: 5, school: "Conjuración", time: "bonus", range: "Personal", components: { v: V }, duration: "1 minuto", concentration: true,
    save: "CHA", damage: { dice: "5d10", type: "fuerza" },
    text: "Justo después de acertar con un arma cuerpo a cuerpo o un ataque sin armas: +5d10 de daño de fuerza. Si el ataque deja al objetivo con 50 HP o menos, supera una salvación de CHA o es enviado a un semiplano inofensivo mientras dure, donde está incapacitado. Al terminar, vuelve al espacio que dejó o al libre más cercano." },
  { id: "circulo-de-poder", name: "Círculo de poder", level: 5, school: "Abjuración", time: "action", range: "Personal", components: { v: V }, duration: "10 minutos", concentration: true,
    area: { kind: "emanation", radius: 30 }, areaFrom: "self",
    text: "Un aura te rodea en una emanación de 30 ft. Dentro, tú y tus aliados tenéis ventaja en las salvaciones contra conjuros y otros efectos mágicos, y si superáis una que reduce el daño a la mitad, no recibís daño." },
  { id: "conjurar-descarga", name: "Conjurar descarga", level: 5, school: "Conjuración", time: "action", range: "150 ft", components: { v: V, s: S, m: "un arma cuerpo a cuerpo o a distancia de al menos 1 pc" }, duration: "Instantánea",
    save: "DEX", damage: { dice: "8d8", type: "fuerza" }, area: { kind: "cylinder", radius: 40, height: 20 }, areaFrom: "point",
    text: "Blandes el arma y cientos de copias espectrales (o su munición) caen en un punto que elijas. Cada criatura que elijas y veas en un cilindro de 40 ft de radio y 20 ft de alto hace una salvación de DEX: 8d8 de daño de fuerza si falla, la mitad si la supera." },
  { id: "onda-destructora", name: "Onda destructora", level: 5, school: "Evocación", time: "action", range: "Personal", components: { v: V }, duration: "Instantánea",
    save: "CON", damage: { dice: "5d6", type: "trueno / radiante o necrótico" }, count: { base: 2, unit: "tiradas" }, area: { kind: "emanation", radius: 30 }, areaFrom: "self",
    text: "Una onda de energía sale de ti en una emanación de 30 ft. Cada criatura que elijas dentro hace una salvación de CON: si falla, sufre 5d6 de daño de trueno y 5d6 de daño radiante o necrótico (a tu elección) y queda derribada; si la supera, solo la mitad del daño." },
  { id: "tormenta-radiante-de-jallarzi", name: "Tormenta radiante de Jallarzi", level: 5, school: "Evocación", time: "action", range: "120 ft", components: { v: V, s: S, m: "una pizca de fósforo" }, duration: "1 minuto", concentration: true,
    save: "CON", damage: { dice: "2d10", type: "radiante / trueno", perSlot: "1d10" }, count: { base: 2, unit: "tiradas" }, area: { kind: "cylinder", radius: 10, height: 40 }, areaFrom: "point",
    text: "Una tormenta de luz y truenos llena un cilindro de 10 ft de radio y 40 ft de alto. Dentro, las criaturas están cegadas y ensordecidas y no pueden lanzar conjuros con componente verbal. Al aparecer, cada criatura dentro hace una salvación de CON: 2d10 de daño radiante y 2d10 de trueno si falla, la mitad si la supera. También salva quien entre por primera vez en un turno o termine su turno ahí (una vez por turno).",
    higher: "El daño radiante y el de trueno aumentan 1d10 cada uno por cada nivel de *slot* por encima del 5." },
  { id: "golpe-del-viento-de-acero", name: "Golpe del viento de acero", level: 5, school: "Conjuración", time: "action", range: "30 ft", components: { s: S, m: "un arma cuerpo a cuerpo de 1+ pp" }, duration: "Instantánea",
    attack: true, damage: { dice: "6d10", type: "fuerza" },
    text: "Blandes el arma y te desvaneces para golpear como el viento. Elige hasta cinco criaturas que veas y haz un ataque de conjuro cuerpo a cuerpo contra cada una: si aciertas, 6d10 de daño de fuerza. Después te teletransportas a un espacio libre que veas a 5 ft de uno de los objetivos." },
  { id: "carcaj-veloz", name: "Carcaj veloz", level: 5, school: "Transmutación", time: "bonus", range: "Personal", components: { v: V, s: S, m: "un carcaj de 1+ po" }, duration: "1 minuto", concentration: true,
    text: "Al lanzarlo y, mientras dure, con una acción adicional, haces dos ataques con un arma que dispare flechas o virotes (arco largo, ballesta ligera…). El conjuro crea la munición de cada ataque: hace el daño normal de una no mágica de su tipo y se desintegra tras acertar o fallar." },
  { id: "estatica-sinaptica", name: "Estática sináptica", level: 5, school: "Encantamiento", time: "action", range: "120 ft", components: { v: V, s: S }, duration: "Instantánea",
    save: "INT", damage: { dice: "8d6", type: "psíquico" }, area: { kind: "sphere", radius: 20 }, areaFrom: "point",
    text: "Energía psíquica estalla en una esfera de 20 ft de radio. Cada criatura dentro hace una salvación de INT: 8d6 de daño psíquico si falla, la mitad si la supera. Quien falle tiene además los pensamientos embotados 1 minuto: resta 1d6 a sus tiradas de ataque, pruebas de característica y salvaciones de CON para mantener la concentración. Repite la salvación de INT al final de cada turno y, si la supera, termina." },
  { id: "presencia-regia-de-yolande", name: "Presencia regia de Yolande", level: 5, school: "Encantamiento", time: "action", range: "Personal", components: { v: V, s: S, m: "una tiara en miniatura" }, duration: "1 minuto", concentration: true,
    save: "WIS", damage: { dice: "4d6", type: "psíquico" }, area: { kind: "emanation", radius: 10 }, areaFrom: "self",
    text: "Te rodea una majestad sobrenatural en una emanación de 10 ft. Cuando la emanación entra en el *slot* de una criatura que veas, o una entra en ella o termina ahí su turno, puedes obligarla a hacer una salvación de WIS (una vez por turno): si falla, sufre 4d6 de daño psíquico, queda derribada y puedes empujarla hasta 10 ft; si la supera, solo la mitad del daño." },
  { id: "invocar-celestial", name: "Invocar celestial", level: 5, school: "Conjuración", time: "action", range: "90 ft", components: { v: V, s: S, m: "un relicario de 500+ po" }, duration: "1 hora", concentration: true,
    text: `Un espíritu celestial aparece con forma angélica en un espacio libre que veas, como vengador o defensor. ${INVOKED}

${spirit("Espíritu celestial (celestial Grande)", [
  "AC 11 + nivel del conjuro (+2 el defensor). HP 40 + 10 por nivel por encima del 5.",
  "Velocidad 30 ft, volar 40 ft. Visión en la oscuridad 60 ft. Resistencia al daño radiante; inmune a hechizado y asustado.",
  "STR 16, DEX 14, CON 16, INT 10, WIS 14, CHA 16.",
  "Ataque múltiple: la mitad del nivel del conjuro. Arco radiante (vengador): a distancia 600 ft, 2d6 + 2 + nivel radiante. Maza radiante (defensor): cuerpo a cuerpo, 1d10 + 3 + nivel radiante, y él u otra criatura que vea a 10 ft del objetivo gana 1d10 HP temporales.",
  "Toque sanador (1/día): otra criatura que toque recupera 2d8 + nivel HP.",
])}`,
    higher: SPIRIT_LEVEL },

  // — Nivel 6 —
  { id: "portal-arcano", name: "Portal arcano", level: 6, school: "Conjuración", time: "action", range: "500 ft", components: { v: V, s: S }, duration: "10 minutos", concentration: true,
    text: "Creas dos portales enlazados en espacios Grandes libres del suelo que veas: uno dentro del alcance y otro a 10 ft de ti. Son anillos de niebla que bloquea la vista, flotan a ras de suelo y solo se abren por un lado (eliges cuál). Lo que entra por el lado abierto de uno sale por el del otro, como si fueran adyacentes. Con una acción adicional cambias hacia dónde miran." },
  { id: "invocar-infernal", name: "Invocar infernal", level: 6, school: "Conjuración", time: "action", range: "90 ft", components: { v: V, s: S, m: "un vial ensangrentado de 600+ po" }, duration: "1 hora", concentration: true,
    text: `Un espíritu infernal aparece en un espacio libre que veas, con el aspecto que elijas: demonio, diablo o yugoloth. ${INVOKED}

${spirit("Espíritu infernal (infernal Grande)", [
  "AC 12 + nivel del conjuro. HP 50 (demonio), 40 (diablo) o 60 (yugoloth) + 15 por nivel por encima del 6.",
  "Velocidad 40 ft; trepar 40 ft (demonio), volar 60 ft (diablo). Visión en la oscuridad 60 ft; telepatía 60 ft.",
  "STR 13, DEX 16, CON 15, INT 10, WIS 10, CHA 16. Resistencia al fuego; inmune al veneno y a envenenado. Ventaja en salvaciones contra conjuros y efectos mágicos.",
  "Estertores (demonio): al caer a 0 HP o terminar el conjuro, explota; cada criatura en una emanación de 10 ft salva DEX (tu DC): 2d10 + nivel de fuego, la mitad si la supera. Vista del diablo (diablo): la oscuridad mágica no le impide ver en la oscuridad.",
  "Ataque múltiple: la mitad del nivel del conjuro. Mordisco (demonio): cuerpo a cuerpo, 1d12 + 3 + nivel necrótico. Garras (yugoloth): cuerpo a cuerpo, 1d8 + 3 + nivel cortante, y luego puede teletransportarse 30 ft. Golpe ígneo (diablo): cuerpo a cuerpo o a distancia 150 ft, 2d6 + 3 + nivel de fuego.",
])}`,
    higher: SPIRIT_LEVEL },
  { id: "caldero-burbujeante-de-tasha", name: "Caldero burbujeante de Tasha", level: 6, school: "Conjuración", time: "action", range: "5 ft", components: { v: V, s: S, m: "un cucharón dorado de 500+ po" }, duration: "10 minutos",
    text: "Aparece un caldero inamovible a 5 ft de ti. Su líquido duplica una poción común o poco común que elijas (como una Poción de curación). Con una acción adicional, tú o un aliado sacáis una poción en un vial que desaparece al consumirla. Produce tantas como tu mod. de lanzamiento (mínimo 1); al sacar la última, el caldero desaparece y el conjuro termina. Las pociones no consumidas desaparecen si vuelves a lanzarlo." },

  // — Nivel 7 y 8 —
  { id: "palabra-de-poder-fortalecer", name: "Palabra de poder: fortalecer", level: 7, school: "Encantamiento", time: "action", range: "60 ft", components: { v: V }, duration: "Instantánea",
    text: "Fortaleces hasta a seis criaturas que veas: repartes entre ellas 120 HP temporales como quieras." },
  { id: "telepatia", name: "Telepatía", level: 8, school: "Adivinación", time: "action", range: "Ilimitado", components: { v: V, s: S, m: "un par de anillos de plata enlazados" }, duration: "24 horas",
    text: "Creas un vínculo telepático con una criatura voluntaria que conozcas, en cualquier lugar del mismo plano. Mientras dure, compartís al instante palabras, imágenes, sonidos y otros mensajes sensoriales; te reconoce y entiende el significado de lo que le envías. Termina si dejáis de estar en el mismo plano." },
];

/** Listas de clase del Manual 2024 para estos conjuros. */
export const PHB_SPELL_CLASSES: Record<string, ClassId[]> = {
  "proteccion-contra-armas": ["bardo", "hechicero", "brujo", "mago"],
  "amistad": ["bardo", "hechicero", "brujo", "mago"],
  "astilla-mental": ["hechicero", "brujo", "mago"],
  "palmada-atronadora": ["bardo", "druida", "hechicero", "brujo", "mago"],
  "doblar-por-los-muertos": ["clerigo", "brujo", "mago"],
  "palabra-radiante": ["clerigo"],
  "latigo-espinas": ["druida"],
  "armadura-de-agathys": ["brujo"],
  "brazos-de-hadar": ["brujo"],
  "duelo-obligado": ["paladin"],
  "lluvia-de-espinas": ["explorador"],
  "castigo-atronador": ["paladin"],
  "rayo-de-bruja": ["hechicero", "brujo", "mago"],
  "castigo-iracundo": ["paladin"],
  "vigor-arcano": ["hechicero", "mago"],
  "sentidos-de-bestia": ["druida", "explorador"],
  "nube-de-dagas": ["bardo", "hechicero", "brujo", "mago"],
  "cordon-de-flechas": ["explorador"],
  "corona-de-locura": ["bardo", "hechicero", "brujo", "mago"],
  "invocar-bestia": ["druida", "explorador"],
  "aura-de-vitalidad": ["clerigo", "druida", "paladin"],
  "conjurar-andanada": ["explorador"],
  "manto-del-cruzado": ["paladin"],
  "arma-elemental": ["druida", "paladin", "explorador"],
  "fingir-muerte": ["bardo", "clerigo", "druida", "mago"],
  "hambre-de-hadar": ["brujo"],
  "flecha-relampagueante": ["explorador"],
  "invocar-feerico": ["druida", "explorador", "brujo", "mago"],
  "invocar-muerto-viviente": ["brujo", "mago"],
  "aura-de-pureza": ["clerigo", "paladin"],
  "fuente-de-luz-de-luna": ["bardo", "druida"],
  "enredadera-aferradora": ["druida", "explorador"],
  "invocar-aberracion": ["brujo", "mago"],
  "invocar-constructo": ["mago"],
  "invocar-elemental": ["druida", "explorador", "mago"],
  "castigo-desterrador": ["paladin"],
  "circulo-de-poder": ["clerigo", "paladin", "mago"],
  "conjurar-descarga": ["explorador"],
  "onda-destructora": ["paladin"],
  "tormenta-radiante-de-jallarzi": ["brujo", "mago"],
  "golpe-del-viento-de-acero": ["explorador", "mago"],
  "carcaj-veloz": ["explorador"],
  "estatica-sinaptica": ["bardo", "hechicero", "brujo", "mago"],
  "presencia-regia-de-yolande": ["bardo", "mago"],
  "invocar-celestial": ["clerigo", "paladin"],
  "portal-arcano": ["hechicero", "brujo", "mago"],
  "invocar-infernal": ["brujo", "mago"],
  "caldero-burbujeante-de-tasha": ["brujo", "mago"],
  "palabra-de-poder-fortalecer": ["bardo", "clerigo"],
  "telepatia": ["mago"],
};

/** Perfiles de las invocaciones del SRD que su texto generado no trae; se añaden al final de su texto (data/spells.ts). */
export const SRD_STAT_BLOCKS: Record<string, string> = {
  "insecto-gigante": spirit("Insecto gigante (bestia Grande)", [
    "AC 11 + nivel del conjuro. HP 30 + 10 por nivel del conjuro.",
    "Velocidad 40 ft, trepar 40 ft; volar 40 ft (avispa). Visión en la oscuridad 60 ft.",
    "STR 17, DEX 13, CON 15, INT 4, WIS 14, CHA 3.",
    "Trepar como una araña: trepa por superficies difíciles, incluso techos, sin pruebas.",
    "Ataque múltiple: la mitad del nivel del conjuro. Aguijón venenoso: cuerpo a cuerpo, alcance 10 ft, 1d6 + 3 + nivel perforante más 1d4 de veneno. Telaraña (araña): a distancia 60 ft, 1d10 + 3 + nivel contundente y su velocidad pasa a 0 hasta el inicio del siguiente turno del insecto.",
    "Escupitajo venenoso (ciempiés, acción adicional): una criatura que vea a 10 ft supera una salvación de CON (tu DC) o queda envenenada hasta el inicio del siguiente turno del insecto.",
  ]),
  "invocar-dragon": spirit("Espíritu dracónico (dragón Grande)", [
    "AC 14 + nivel del conjuro. HP 50 + 10 por nivel por encima del 5.",
    "Velocidad 30 ft, volar 60 ft, nadar 30 ft. Vista ciega 30 ft, visión en la oscuridad 60 ft.",
    "STR 19, DEX 14, CON 17, INT 10, WIS 14, CHA 14. Resistencia al ácido, frío, fuego, relámpago y veneno; inmune a hechizado, asustado y envenenado.",
    "Resistencias compartidas: al invocarlo eliges una de sus resistencias y tú también la tienes mientras dure.",
    "Ataque múltiple: tantos Desgarros como la mitad del nivel del conjuro, y usa Arma de aliento. Desgarro: cuerpo a cuerpo, alcance 10 ft, 1d6 + 4 + nivel perforante. Arma de aliento: cada criatura en un cono de 30 ft salva DEX (tu DC): 2d6 de un tipo al que el espíritu resiste (a tu elección al lanzarlo), la mitad si la supera.",
  ]),
};
