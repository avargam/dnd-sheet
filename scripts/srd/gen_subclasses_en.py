"""Genera src/data/subclassFeaturesEn.ts a partir de phb-subclasses-en.md (texto original en inglés de los rasgos de
las subclases del Manual del Jugador 2024 que no están en el SRD).

Uso: python3 scripts/srd/gen_subclasses_en.py src/data/subclassFeaturesEn.ts
"""
import json
import re
import sys
from pathlib import Path

SRC = Path(__file__).with_name("phb-subclasses-en.md")
HEADER = """// Texto original en inglés de los rasgos de las subclases del Manual del Jugador 2024 que no están en el SRD.
// No editar a mano: ver scripts/srd/gen_subclasses_en.py y phb-subclasses-en.md. Se carga aparte, con el compendio en inglés.
import type { ClassFeatureEn } from "../types/features";

export const PHB_SUBCLASS_FEATURES_EN: Record<string, ClassFeatureEn> = {
"""


def parse(text: str) -> dict[str, dict[str, str]]:
    out = {}
    for key, name, body in re.findall(r"^## (\S+) \| ([^\n]+)\n\n(.*?)(?=\n## |\Z)", text, re.S | re.M):
        body = body.strip()
        if not body:
            sys.exit(f"{key}: sin texto")
        out[key] = {"name": name.strip(), "text": body}
    return out


def main(dest: str) -> None:
    features = parse(SRC.read_text())
    lines = [f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}," for k, v in features.items()]
    Path(dest).write_text(HEADER + "\n".join(lines) + "\n};\n")
    print(f"{len(features)} rasgos → {dest}")


if __name__ == "__main__":
    main(sys.argv[1])
