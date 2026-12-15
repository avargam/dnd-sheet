import type { Character } from "../types/character";

/** Personajes de ejemplo (nivel 5, inventados). Reemplazar por los reales. */
export const SAMPLE_CHARACTERS: Character[] = [
  {
    "id": "barbaro",
    "classId": "barbaro",
    "name": "Brakka Dunmar",
    "subtitle": "Bárbaro · Senda del Berserker · Orco",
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
    "armorClass": 14,
    "speed": 40,
    "skills": [
      {
        "name": "Atletismo",
        "bonus": "+6",
        "proficient": true
      },
      {
        "name": "Supervivencia",
        "bonus": "+4",
        "proficient": true
      },
      {
        "name": "Intimidación",
        "bonus": "+3",
        "proficient": true
      },
      {
        "name": "Percepción",
        "bonus": "+4",
        "proficient": true
      },
      {
        "name": "Sigilo",
        "bonus": "+2",
        "proficient": false
      },
      {
        "name": "Trato animal",
        "bonus": "+1",
        "proficient": false
      },
      {
        "name": "Acrobacias",
        "bonus": "+2",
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
    "subtitle": "Bardo · Colegio del Conocimiento · Mediana",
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
    "armorClass": 13,
    "speed": 25,
    "skills": [
      {
        "name": "Actuación",
        "bonus": "+10",
        "proficient": true
      },
      {
        "name": "Persuasión",
        "bonus": "+10",
        "proficient": true
      },
      {
        "name": "Engaño",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Arcanos",
        "bonus": "+4",
        "proficient": true
      },
      {
        "name": "Historia",
        "bonus": "+4",
        "proficient": true
      },
      {
        "name": "Perspicacia",
        "bonus": "+4",
        "proficient": true
      },
      {
        "name": "Percepción",
        "bonus": "+1",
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
    "subtitle": "Clérigo · Dominio de la Vida · Enano",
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
    "armorClass": 18,
    "speed": 25,
    "skills": [
      {
        "name": "Medicina",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Religión",
        "bonus": "+3",
        "proficient": true
      },
      {
        "name": "Perspicacia",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Historia",
        "bonus": "+3",
        "proficient": true
      },
      {
        "name": "Persuasión",
        "bonus": "+4",
        "proficient": false
      },
      {
        "name": "Percepción",
        "bonus": "+4",
        "proficient": false
      },
      {
        "name": "Atletismo",
        "bonus": "+2",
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
    "subtitle": "Druida · Círculo de la Luna · Elfa",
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
    "armorClass": 13,
    "speed": 30,
    "skills": [
      {
        "name": "Naturaleza",
        "bonus": "+4",
        "proficient": true
      },
      {
        "name": "Trato animal",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Supervivencia",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Percepción",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Medicina",
        "bonus": "+4",
        "proficient": false
      },
      {
        "name": "Sigilo",
        "bonus": "+2",
        "proficient": false
      },
      {
        "name": "Arcanos",
        "bonus": "+1",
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
    "subtitle": "Guerrero · Maestro de Batalla · Humano",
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
    "armorClass": 19,
    "speed": 30,
    "skills": [
      {
        "name": "Atletismo",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Percepción",
        "bonus": "+4",
        "proficient": true
      },
      {
        "name": "Intimidación",
        "bonus": "+2",
        "proficient": false
      },
      {
        "name": "Supervivencia",
        "bonus": "+4",
        "proficient": true
      },
      {
        "name": "Historia",
        "bonus": "+0",
        "proficient": false
      },
      {
        "name": "Perspicacia",
        "bonus": "+1",
        "proficient": false
      },
      {
        "name": "Acrobacias",
        "bonus": "+1",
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
    "subtitle": "Monje · Mano Abierta · Humana",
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
    "armorClass": 16,
    "speed": 40,
    "skills": [
      {
        "name": "Acrobacias",
        "bonus": "+6",
        "proficient": true
      },
      {
        "name": "Sigilo",
        "bonus": "+6",
        "proficient": true
      },
      {
        "name": "Atletismo",
        "bonus": "+3",
        "proficient": true
      },
      {
        "name": "Percepción",
        "bonus": "+6",
        "proficient": true
      },
      {
        "name": "Perspicacia",
        "bonus": "+3",
        "proficient": false
      },
      {
        "name": "Medicina",
        "bonus": "+3",
        "proficient": false
      },
      {
        "name": "Historia",
        "bonus": "+0",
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
    "subtitle": "Paladín · Juramento de Devoción · Semielfo",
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
    "armorClass": 18,
    "speed": 30,
    "skills": [
      {
        "name": "Atletismo",
        "bonus": "+6",
        "proficient": true
      },
      {
        "name": "Persuasión",
        "bonus": "+6",
        "proficient": true
      },
      {
        "name": "Religión",
        "bonus": "+2",
        "proficient": false
      },
      {
        "name": "Intimidación",
        "bonus": "+6",
        "proficient": true
      },
      {
        "name": "Perspicacia",
        "bonus": "+1",
        "proficient": false
      },
      {
        "name": "Medicina",
        "bonus": "+1",
        "proficient": false
      },
      {
        "name": "Percepción",
        "bonus": "+1",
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
    "subtitle": "Explorador · Cazador · Humana",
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
    "armorClass": 16,
    "speed": 30,
    "skills": [
      {
        "name": "Sigilo",
        "bonus": "+6",
        "proficient": true
      },
      {
        "name": "Supervivencia",
        "bonus": "+5",
        "proficient": true
      },
      {
        "name": "Percepción",
        "bonus": "+5",
        "proficient": true
      },
      {
        "name": "Naturaleza",
        "bonus": "+3",
        "proficient": true
      },
      {
        "name": "Trato animal",
        "bonus": "+2",
        "proficient": false
      },
      {
        "name": "Investigación",
        "bonus": "+0",
        "proficient": false
      },
      {
        "name": "Atletismo",
        "bonus": "+1",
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
    "subtitle": "Pícaro · Ladrón · Tiefling",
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
    "armorClass": 15,
    "speed": 30,
    "skills": [
      {
        "name": "Sigilo",
        "bonus": "+10",
        "proficient": true
      },
      {
        "name": "Juego de manos",
        "bonus": "+10",
        "proficient": true
      },
      {
        "name": "Engaño",
        "bonus": "+5",
        "proficient": true
      },
      {
        "name": "Percepción",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Acrobacias",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Investigación",
        "bonus": "+4",
        "proficient": false
      },
      {
        "name": "Perspicacia",
        "bonus": "+4",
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
    "subtitle": "Hechicera · Draconiana · Tiefling",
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
    "armorClass": 14,
    "speed": 30,
    "skills": [
      {
        "name": "Persuasión",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Arcanos",
        "bonus": "+3",
        "proficient": true
      },
      {
        "name": "Intimidación",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Engaño",
        "bonus": "+4",
        "proficient": false
      },
      {
        "name": "Perspicacia",
        "bonus": "+1",
        "proficient": false
      },
      {
        "name": "Percepción",
        "bonus": "+1",
        "proficient": false
      },
      {
        "name": "Sigilo",
        "bonus": "+2",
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
    "subtitle": "Brujo · Pacto del Libro · Humano",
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
    "armorClass": 13,
    "speed": 30,
    "skills": [
      {
        "name": "Arcanos",
        "bonus": "+4",
        "proficient": true
      },
      {
        "name": "Engaño",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Historia",
        "bonus": "+4",
        "proficient": true
      },
      {
        "name": "Intimidación",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Persuasión",
        "bonus": "+4",
        "proficient": false
      },
      {
        "name": "Investigación",
        "bonus": "+1",
        "proficient": false
      },
      {
        "name": "Sigilo",
        "bonus": "+2",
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
    "subtitle": "Maga · Evocación · Humana",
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
    "armorClass": 13,
    "speed": 30,
    "skills": [
      {
        "name": "Arcanos",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Historia",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Investigación",
        "bonus": "+7",
        "proficient": true
      },
      {
        "name": "Perspicacia",
        "bonus": "+4",
        "proficient": true
      },
      {
        "name": "Percepción",
        "bonus": "+1",
        "proficient": false
      },
      {
        "name": "Sigilo",
        "bonus": "+2",
        "proficient": false
      },
      {
        "name": "Atletismo",
        "bonus": "−1",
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
