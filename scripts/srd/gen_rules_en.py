"""Genera src/data/rulesEn.ts a partir de phb-rules-en.md (texto original en inglés de las reglas de data/rules.ts,
transcrito del Manual del Jugador 2024).

Uso: python3 scripts/srd/gen_rules_en.py src/data/rulesEn.ts
"""
import json
import sys
from pathlib import Path

from gen_subclasses_en import parse

SRC = Path(__file__).with_name("phb-rules-en.md")
HEADER = """// Texto original en inglés de las reglas de la pestaña Reglas (Manual del Jugador 2024), por id de data/rules.ts.
// No editar a mano: ver scripts/srd/gen_rules_en.py y phb-rules-en.md. Se carga aparte, con el compendio en inglés.

export interface RuleEn { title: string; text: string }

export const RULES_EN: Record<string, RuleEn> = {
"""


def main(dest: str) -> None:
    rules = {k: {"title": v["name"], "text": v["text"]} for k, v in parse(SRC.read_text()).items()}
    lines = [f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}," for k, v in rules.items()]
    Path(dest).write_text(HEADER + "\n".join(lines) + "\n};\n")
    print(f"{len(rules)} reglas → {dest}")


if __name__ == "__main__":
    main(sys.argv[1])
