import type { Character } from "../types/character";
import { SAMPLE_INVENTORIES } from "./sampleInventories";
import { SAMPLE_SPELLS, emptySpells } from "./sampleSpells";

/** Personajes de ejemplo (nivel 5, inventados). Reemplazar por los reales. */
type Origin = "background" | "feats" | "languages" | "proficiencies";
const BASE: Omit<Character, "inventory" | "spells" | Origin>[] = [
  {
    "id": "barbaro",
    "classId": "barbaro",
    "name": "Brakka Dunmar",
    "subclass": "Senda del Berserker",
    "species": "Orco",
    "level": 5,
    "abilities": {
      "FUE": 17,
      "DES": 14,
      "CON": 16,
      "INT": 8,
      "SAB": 12,
      "CAR": 10
    },
    "saveProficiencies": [
      "FUE",
      "CON"
    ],
    "hp": {
      "current": 52,
      "max": 59,
      "temp": 0
    },
    "heroicInspiration": false,
    "deathSaves": {
      "successes": 0,
      "failures": 0
    },
    "armorClass": 14,
    "speed": 40,
    "skills": [
      {
        "name": "Atletismo",
        "proficient": true
      },
      {
        "name": "Supervivencia",
        "proficient": true
      },
      {
        "name": "Intimidación",
        "proficient": true
      },
      {
        "name": "Percepción",
        "proficient": true
      },
      {
        "name": "Sigilo",
        "proficient": false
      },
      {
        "name": "Trato con animales",
        "proficient": false
      },
      {
        "name": "Acrobacias",
        "proficient": false
      }
    ],
    "resources": {
      "furia": {
        "current": 3,
        "max": 3
      }
    },
    "turn": {
      "action": false,
      "bonus": false,
      "reaction": true
    }
  },
  {
    "id": "bardo",
    "classId": "bardo",
    "name": "Lysa Verran",
    "subclass": "Colegio del Conocimiento",
    "species": "Mediano",
    "level": 5,
    "abilities": {
      "FUE": 8,
      "DES": 14,
      "CON": 14,
      "INT": 12,
      "SAB": 12,
      "CAR": 18
    },
    "saveProficiencies": [
      "DES",
      "CAR"
    ],
    "hp": {
      "current": 33,
      "max": 38,
      "temp": 0
    },
    "heroicInspiration": false,
    "deathSaves": {
      "successes": 0,
      "failures": 0
    },
    "armorClass": 13,
    "speed": 25,
    "skills": [
      {
        "name": "Interpretación",
        "proficient": true,
        "expertise": true
      },
      {
        "name": "Persuasión",
        "proficient": true,
        "expertise": true
      },
      {
        "name": "Engaño",
        "proficient": true
      },
      {
        "name": "Arcanos",
        "proficient": true
      },
      {
        "name": "Historia",
        "proficient": true
      },
      {
        "name": "Perspicacia",
        "proficient": true
      },
      {
        "name": "Percepción",
        "proficient": false
      }
    ],
    "resources": {
      "inspiracion": {
        "current": 4,
        "max": 4
      },
      "slot1": {
        "current": 4,
        "max": 4
      },
      "slot2": {
        "current": 2,
        "max": 3
      },
      "slot3": {
        "current": 2,
        "max": 2
      }
    },
    "turn": {
      "action": false,
      "bonus": false,
      "reaction": true
    }
  },
  {
    "id": "clerigo",
    "classId": "clerigo",
    "name": "Oren Halvik",
    "subclass": "Dominio de la Vida",
    "species": "Enano",
    "level": 5,
    "abilities": {
      "FUE": 14,
      "DES": 10,
      "CON": 14,
      "INT": 10,
      "SAB": 18,
      "CAR": 12
    },
    "saveProficiencies": [
      "SAB",
      "CAR"
    ],
    "hp": {
      "current": 41,
      "max": 44,
      "temp": 0
    },
    "heroicInspiration": false,
    "deathSaves": {
      "successes": 0,
      "failures": 0
    },
    "armorClass": 18,
    "speed": 25,
    "skills": [
      {
        "name": "Medicina",
        "proficient": true
      },
      {
        "name": "Religión",
        "proficient": true
      },
      {
        "name": "Perspicacia",
        "proficient": true
      },
      {
        "name": "Historia",
        "proficient": true
      },
      {
        "name": "Persuasión",
        "proficient": false
      },
      {
        "name": "Percepción",
        "proficient": false
      },
      {
        "name": "Atletismo",
        "proficient": false
      }
    ],
    "resources": {
      "canalizar": {
        "current": 1,
        "max": 2
      },
      "slot1": {
        "current": 3,
        "max": 4
      },
      "slot2": {
        "current": 3,
        "max": 3
      },
      "slot3": {
        "current": 1,
        "max": 2
      }
    },
    "turn": {
      "action": false,
      "bonus": false,
      "reaction": true
    }
  },
  {
    "id": "druida",
    "classId": "druida",
    "name": "Sylwen Orra",
    "subclass": "Círculo de la Luna",
    "species": "Elfo",
    "level": 5,
    "abilities": {
      "FUE": 8,
      "DES": 14,
      "CON": 14,
      "INT": 12,
      "SAB": 18,
      "CAR": 10
    },
    "saveProficiencies": [
      "INT",
      "SAB"
    ],
    "hp": {
      "current": 36,
      "max": 38,
      "temp": 0
    },
    "heroicInspiration": false,
    "deathSaves": {
      "successes": 0,
      "failures": 0
    },
    "armorClass": 13,
    "speed": 30,
    "skills": [
      {
        "name": "Naturaleza",
        "proficient": true
      },
      {
        "name": "Trato con animales",
        "proficient": true
      },
      {
        "name": "Supervivencia",
        "proficient": true
      },
      {
        "name": "Percepción",
        "proficient": true
      },
      {
        "name": "Medicina",
        "proficient": false
      },
      {
        "name": "Sigilo",
        "proficient": false
      },
      {
        "name": "Arcanos",
        "proficient": false
      }
    ],
    "resources": {
      "formaSalvaje": {
        "current": 2,
        "max": 2
      },
      "slot1": {
        "current": 4,
        "max": 4
      },
      "slot2": {
        "current": 3,
        "max": 3
      },
      "slot3": {
        "current": 2,
        "max": 2
      }
    },
    "turn": {
      "action": false,
      "bonus": false,
      "reaction": true
    }
  },
  {
    "id": "guerrero",
    "classId": "guerrero",
    "name": "Doran Valk",
    "subclass": "Maestro de Batalla",
    "species": "Humano",
    "level": 5,
    "abilities": {
      "FUE": 18,
      "DES": 12,
      "CON": 16,
      "INT": 10,
      "SAB": 12,
      "CAR": 8
    },
    "saveProficiencies": [
      "FUE",
      "CON"
    ],
    "hp": {
      "current": 49,
      "max": 55,
      "temp": 0
    },
    "heroicInspiration": false,
    "deathSaves": {
      "successes": 0,
      "failures": 0
    },
    "armorClass": 19,
    "speed": 30,
    "skills": [
      {
        "name": "Atletismo",
        "proficient": true
      },
      {
        "name": "Percepción",
        "proficient": true
      },
      {
        "name": "Intimidación",
        "proficient": false
      },
      {
        "name": "Supervivencia",
        "proficient": true
      },
      {
        "name": "Historia",
        "proficient": false
      },
      {
        "name": "Perspicacia",
        "proficient": false
      },
      {
        "name": "Acrobacias",
        "proficient": false
      }
    ],
    "resources": {
      "tomarAliento": {
        "current": 2,
        "max": 3
      },
      "oleada": {
        "current": 1,
        "max": 1
      }
    },
    "turn": {
      "action": false,
      "bonus": false,
      "reaction": true
    }
  },
  {
    "id": "monje",
    "classId": "monje",
    "name": "Kaida Morrow",
    "subclass": "Mano Abierta",
    "species": "Humano",
    "level": 5,
    "abilities": {
      "FUE": 10,
      "DES": 16,
      "CON": 14,
      "INT": 10,
      "SAB": 16,
      "CAR": 8
    },
    "saveProficiencies": [
      "FUE",
      "DES"
    ],
    "hp": {
      "current": 37,
      "max": 38,
      "temp": 0
    },
    "heroicInspiration": false,
    "deathSaves": {
      "successes": 0,
      "failures": 0
    },
    "armorClass": 16,
    "speed": 40,
    "skills": [
      {
        "name": "Acrobacias",
        "proficient": true
      },
      {
        "name": "Sigilo",
        "proficient": true
      },
      {
        "name": "Atletismo",
        "proficient": true
      },
      {
        "name": "Percepción",
        "proficient": true
      },
      {
        "name": "Perspicacia",
        "proficient": false
      },
      {
        "name": "Medicina",
        "proficient": false
      },
      {
        "name": "Historia",
        "proficient": false
      }
    ],
    "resources": {
      "enfoque": {
        "current": 3,
        "max": 5
      }
    },
    "turn": {
      "action": false,
      "bonus": false,
      "reaction": true
    }
  },
  {
    "id": "paladin",
    "classId": "paladin",
    "name": "Aldric Soren",
    "subclass": "Juramento de Devoción",
    "species": "Elfo",
    "level": 5,
    "abilities": {
      "FUE": 17,
      "DES": 10,
      "CON": 14,
      "INT": 8,
      "SAB": 12,
      "CAR": 16
    },
    "saveProficiencies": [
      "SAB",
      "CAR"
    ],
    "hp": {
      "current": 47,
      "max": 52,
      "temp": 0
    },
    "heroicInspiration": false,
    "deathSaves": {
      "successes": 0,
      "failures": 0
    },
    "armorClass": 18,
    "speed": 30,
    "skills": [
      {
        "name": "Atletismo",
        "proficient": true
      },
      {
        "name": "Persuasión",
        "proficient": true
      },
      {
        "name": "Religión",
        "proficient": false
      },
      {
        "name": "Intimidación",
        "proficient": true
      },
      {
        "name": "Perspicacia",
        "proficient": false
      },
      {
        "name": "Medicina",
        "proficient": false
      },
      {
        "name": "Percepción",
        "proficient": false
      }
    ],
    "resources": {
      "imposicion": {
        "current": 25,
        "max": 25
      },
      "canalizar": {
        "current": 2,
        "max": 2
      },
      "slot1": {
        "current": 3,
        "max": 4
      },
      "slot2": {
        "current": 2,
        "max": 2
      }
    },
    "turn": {
      "action": false,
      "bonus": false,
      "reaction": true
    }
  },
  {
    "id": "explorador",
    "classId": "explorador",
    "name": "Tamsin Reeve",
    "subclass": "Cazador",
    "species": "Humano",
    "level": 5,
    "abilities": {
      "FUE": 12,
      "DES": 17,
      "CON": 14,
      "INT": 10,
      "SAB": 15,
      "CAR": 8
    },
    "saveProficiencies": [
      "FUE",
      "DES"
    ],
    "hp": {
      "current": 43,
      "max": 44,
      "temp": 0
    },
    "heroicInspiration": false,
    "deathSaves": {
      "successes": 0,
      "failures": 0
    },
    "armorClass": 16,
    "speed": 30,
    "skills": [
      {
        "name": "Sigilo",
        "proficient": true
      },
      {
        "name": "Supervivencia",
        "proficient": true
      },
      {
        "name": "Percepción",
        "proficient": true
      },
      {
        "name": "Naturaleza",
        "proficient": true
      },
      {
        "name": "Trato con animales",
        "proficient": false
      },
      {
        "name": "Investigación",
        "proficient": false
      },
      {
        "name": "Atletismo",
        "proficient": false
      }
    ],
    "resources": {
      "marca": {
        "current": 3,
        "max": 3
      },
      "slot1": {
        "current": 3,
        "max": 4
      },
      "slot2": {
        "current": 2,
        "max": 2
      }
    },
    "turn": {
      "action": false,
      "bonus": false,
      "reaction": true
    }
  },
  {
    "id": "picaro",
    "classId": "picaro",
    "name": "Vex Marrow",
    "subclass": "Ladrón",
    "species": "Tiefling",
    "level": 5,
    "abilities": {
      "FUE": 8,
      "DES": 18,
      "CON": 14,
      "INT": 12,
      "SAB": 12,
      "CAR": 14
    },
    "saveProficiencies": [
      "DES",
      "INT"
    ],
    "hp": {
      "current": 34,
      "max": 38,
      "temp": 0
    },
    "heroicInspiration": false,
    "deathSaves": {
      "successes": 0,
      "failures": 0
    },
    "armorClass": 15,
    "speed": 30,
    "skills": [
      {
        "name": "Sigilo",
        "proficient": true,
        "expertise": true
      },
      {
        "name": "Juego de manos",
        "proficient": true,
        "expertise": true
      },
      {
        "name": "Engaño",
        "proficient": true
      },
      {
        "name": "Percepción",
        "proficient": true
      },
      {
        "name": "Acrobacias",
        "proficient": true
      },
      {
        "name": "Investigación",
        "proficient": false
      },
      {
        "name": "Perspicacia",
        "proficient": false
      }
    ],
    "resources": {},
    "turn": {
      "action": false,
      "bonus": false,
      "reaction": true
    }
  },
  {
    "id": "hechicero",
    "classId": "hechicero",
    "name": "Ilyra Cinder",
    "subclass": "Hechicería Dracónica",
    "species": "Tiefling",
    "level": 5,
    "abilities": {
      "FUE": 8,
      "DES": 14,
      "CON": 14,
      "INT": 10,
      "SAB": 12,
      "CAR": 18
    },
    "saveProficiencies": [
      "CON",
      "CAR"
    ],
    "hp": {
      "current": 33,
      "max": 38,
      "temp": 0
    },
    "heroicInspiration": false,
    "deathSaves": {
      "successes": 0,
      "failures": 0
    },
    "armorClass": 14,
    "speed": 30,
    "skills": [
      {
        "name": "Persuasión",
        "proficient": true
      },
      {
        "name": "Arcanos",
        "proficient": true
      },
      {
        "name": "Intimidación",
        "proficient": true
      },
      {
        "name": "Engaño",
        "proficient": false
      },
      {
        "name": "Perspicacia",
        "proficient": false
      },
      {
        "name": "Percepción",
        "proficient": false
      },
      {
        "name": "Sigilo",
        "proficient": false
      }
    ],
    "resources": {
      "hechiceria": {
        "current": 3,
        "max": 5
      },
      "slot1": {
        "current": 3,
        "max": 4
      },
      "slot2": {
        "current": 3,
        "max": 3
      },
      "slot3": {
        "current": 1,
        "max": 2
      }
    },
    "turn": {
      "action": false,
      "bonus": false,
      "reaction": true
    }
  },
  {
    "id": "brujo",
    "classId": "brujo",
    "name": "Nox Valdren",
    "subclass": "Patrón Infernal",
    "species": "Humano",
    "level": 5,
    "abilities": {
      "FUE": 10,
      "DES": 14,
      "CON": 14,
      "INT": 12,
      "SAB": 10,
      "CAR": 18
    },
    "saveProficiencies": [
      "SAB",
      "CAR"
    ],
    "hp": {
      "current": 38,
      "max": 43,
      "temp": 0
    },
    "heroicInspiration": false,
    "deathSaves": {
      "successes": 0,
      "failures": 0
    },
    "armorClass": 13,
    "speed": 30,
    "skills": [
      {
        "name": "Arcanos",
        "proficient": true
      },
      {
        "name": "Engaño",
        "proficient": true
      },
      {
        "name": "Historia",
        "proficient": true
      },
      {
        "name": "Intimidación",
        "proficient": true
      },
      {
        "name": "Persuasión",
        "proficient": false
      },
      {
        "name": "Investigación",
        "proficient": false
      },
      {
        "name": "Sigilo",
        "proficient": false
      }
    ],
    "resources": {
      "pacto": {
        "current": 1,
        "max": 2
      }
    },
    "turn": {
      "action": false,
      "bonus": false,
      "reaction": true
    }
  },
  {
    "id": "mago",
    "classId": "mago",
    "name": "Elowen Vael",
    "subclass": "Evocador",
    "species": "Humano",
    "level": 5,
    "abilities": {
      "FUE": 8,
      "DES": 14,
      "CON": 14,
      "INT": 18,
      "SAB": 12,
      "CAR": 10
    },
    "saveProficiencies": [
      "INT",
      "SAB"
    ],
    "hp": {
      "current": 28,
      "max": 31,
      "temp": 0
    },
    "heroicInspiration": false,
    "deathSaves": {
      "successes": 0,
      "failures": 0
    },
    "armorClass": 13,
    "speed": 30,
    "skills": [
      {
        "name": "Arcanos",
        "proficient": true
      },
      {
        "name": "Historia",
        "proficient": true
      },
      {
        "name": "Investigación",
        "proficient": true
      },
      {
        "name": "Perspicacia",
        "proficient": true
      },
      {
        "name": "Percepción",
        "proficient": false
      },
      {
        "name": "Sigilo",
        "proficient": false
      },
      {
        "name": "Atletismo",
        "proficient": false
      }
    ],
    "resources": {
      "recuperacion": {
        "current": 1,
        "max": 1
      },
      "slot1": {
        "current": 3,
        "max": 4
      },
      "slot2": {
        "current": 3,
        "max": 3
      },
      "slot3": {
        "current": 1,
        "max": 2
      }
    },
    "turn": {
      "action": false,
      "bonus": false,
      "reaction": true
    }
  }
];

/** El origen (trasfondo, dotes, idiomas, competencias) lo completa migrateCharacter a partir de data/sampleOrigins.ts. */
export const SAMPLE_CHARACTERS: Character[] = BASE.map((c) => ({
  ...c,
  inventory: SAMPLE_INVENTORIES[c.classId],
  spells: SAMPLE_SPELLS[c.classId] ?? emptySpells(),
}) as Character);
