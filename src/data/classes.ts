import type { AbilityKey, ClassId } from "../types/character";

/** Paneles de clase del layout único. Solo cambia el CONTENIDO de estos dos paneles por clase. */
export type PanelSpec =
  | { kind: "resource"; title: string; resource: string; action?: string; note?: string }
  | { kind: "slots"; title?: string }
  | { kind: "features"; title: string; items: { name: string; text: string; resource?: string }[] }
  | { kind: "chips"; title: string; chips: string[]; items?: { name: string; text: string }[] };

export interface ClassDef {
  id: ClassId;
  name: string;
  highlight: AbilityKey;           // atributo clave (se resalta)
  caster: "full" | "half" | "pact" | "none";
  primary: PanelSpec;              // panel ancho bajo los PG
  secondary: PanelSpec;            // panel de la columna derecha
  flourish: string;                // data/…: src/assets/flourishes/<id>.svg
}

export const CLASSES: Record<ClassId, ClassDef> = {
  barbaro: { id: "barbaro", name: "Bárbaro", highlight: "FUE", caster: "none", flourish: "barbaro",
    primary: { kind: "resource", title: "Furia", resource: "furia", action: "Activar furia", note: "Daño +2 · resistes contundente, perforante y cortante · 10 min" },
    secondary: { kind: "features", title: "Rasgos", items: [
      { name: "Ataque temerario", text: "Ventaja en tus ataques, ventaja contra ti" },
      { name: "Sentido del peligro", text: "Ventaja en salvaciones de DES" },
      { name: "Defensa sin armadura", text: "10 + DES + CON" } ] } },
  bardo: { id: "bardo", name: "Bardo", highlight: "CAR", caster: "full", flourish: "bardo",
    primary: { kind: "resource", title: "Inspiración de bardo · d8", resource: "inspiracion", action: "Inspirar", note: "Acción adicional · aliado a 60 ft · descanso corto" },
    secondary: { kind: "slots" } },
  clerigo: { id: "clerigo", name: "Clérigo", highlight: "SAB", caster: "full", flourish: "clerigo",
    primary: { kind: "features", title: "Canalizar divinidad", items: [
      { name: "Preservar vida", text: "Cura repartida", resource: "canalizar" },
      { name: "Expulsar muertos vivientes", text: "CD de conjuros · acción" } ] },
    secondary: { kind: "slots" } },
  druida: { id: "druida", name: "Druida", highlight: "SAB", caster: "full", flourish: "druida",
    primary: { kind: "resource", title: "Forma salvaje", resource: "formaSalvaje", action: "Transformar", note: "VD máx · PG temp · duración" },
    secondary: { kind: "slots" } },
  guerrero: { id: "guerrero", name: "Guerrero", highlight: "FUE", caster: "none", flourish: "guerrero",
    primary: { kind: "features", title: "Recursos", items: [
      { name: "Tomar aliento", text: "Cura 1d10 + nivel · acción adicional", resource: "tomarAliento" },
      { name: "Oleada de acción", text: "Una acción adicional este turno", resource: "oleada" } ] },
    secondary: { kind: "chips", title: "Maestrías de arma", chips: ["Espada larga · Hender", "Arco largo · Lentificar"] } },
  monje: { id: "monje", name: "Monje", highlight: "DES", caster: "none", flourish: "monje",
    primary: { kind: "resource", title: "Puntos de enfoque", resource: "enfoque", action: "Ráfaga / Defensa / Viento" },
    secondary: { kind: "features", title: "Artes marciales", items: [{ name: "Dado", text: "d8" }, { name: "Sin armadura", text: "10 + DES + SAB" }] } },
  paladin: { id: "paladin", name: "Paladín", highlight: "FUE", caster: "half", flourish: "paladin",
    primary: { kind: "resource", title: "Imposición de manos", resource: "imposicion" },
    secondary: { kind: "slots" } },
  explorador: { id: "explorador", name: "Explorador", highlight: "DES", caster: "half", flourish: "explorador",
    primary: { kind: "resource", title: "Marca del cazador", resource: "marca", action: "Marcar objetivo", note: "Concentración" },
    secondary: { kind: "slots" } },
  picaro: { id: "picaro", name: "Pícaro", highlight: "DES", caster: "none", flourish: "picaro",
    primary: { kind: "features", title: "Ataque furtivo", items: [{ name: "3d6", text: "1 vez por turno · ventaja o aliado adyacente" }] },
    secondary: { kind: "chips", title: "Golpe astuto", chips: ["Veneno", "Derribar", "Retirada"] } },
  hechicero: { id: "hechicero", name: "Hechicero", highlight: "CAR", caster: "full", flourish: "hechicero",
    primary: { kind: "resource", title: "Puntos de hechicería", resource: "hechiceria", action: "Metamagia" },
    secondary: { kind: "slots" } },
  brujo: { id: "brujo", name: "Brujo", highlight: "CAR", caster: "pact", flourish: "brujo",
    primary: { kind: "resource", title: "Magia de pacto", resource: "pacto", note: "Se recuperan con descanso corto" },
    secondary: { kind: "features", title: "Invocaciones", items: [
      { name: "Explosión agonizante", text: "+mod CAR al daño" }, { name: "Armadura de sombras", text: "Armadura de mago a voluntad" } ] } },
  mago: { id: "mago", name: "Mago", highlight: "INT", caster: "full", flourish: "mago",
    primary: { kind: "resource", title: "Recuperación arcana", resource: "recuperacion", action: "Usar", note: "Una vez al día · descanso corto" },
    secondary: { kind: "slots" } },
};
