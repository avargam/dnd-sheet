"""Genera src/data/originsEn.ts: el texto original en inglés de las especies y los trasfondos.

Uso: python3 scripts/srd/gen_origins_en.py src/data/originsEn.ts
Las nueve especies del SRD 5.2 salen de la API de Open5e (srd-2024); el Aasimar, que no está en el SRD, y los 16
trasfondos (el SRD trae cuatro y sin su descripción), de phb-origins-en.json, transcrito del Manual del Jugador 2024.
Clave = nombre en español de data/origins.ts.
"""
import json, os, re, sys, urllib.request

from srdtext import md

HERE = os.path.dirname(os.path.abspath(__file__))
SPECIES_ES = {"Dragonborn": "Dracónido", "Dwarf": "Enano", "Elf": "Elfo", "Gnome": "Gnomo", "Goliath": "Goliat",
              "Halfling": "Mediano", "Human": "Humano", "Orc": "Orco", "Tiefling": "Tiefling"}


def fetch(ep):
    url, out = f"https://api.open5e.com/v2/{ep}/?document__key=srd-2024&limit=200&format=json", []
    while url:
        req = urllib.request.Request(url, headers={"User-Agent": "srd-origins-generator"})
        with urllib.request.urlopen(req, timeout=60) as r:
            page = json.load(r)
        out += page["results"]
        url = page.get("next")
    return out


def species(sp):
    """Especie como en el libro: tipo de criatura, tamaño y velocidad, y sus rasgos en párrafos con el nombre en negrita."""
    traits = sorted(sp["traits"], key=lambda t: t["order"])
    rows = [["Creature Type", "Humanoid"]]
    rows += [[t["name"], t["desc"].strip()] for t in traits if t["type"] in ("SIZE", "SPEED")]
    an = "an" if sp["name"][0] in "AEIOU" else "a"
    paras = [f"As {an} {sp['name']}, you have these special traits."]
    for t in traits:
        if t["type"] in ("SIZE", "SPEED"):
            continue
        desc = re.sub(r"\*\*Table: (.+?)\*\*", r"Table: \1", md(t["desc"]).strip())  # el título de tabla, como en los demás
        if not desc.endswith((".", "|", ")")):
            desc += "."  # «You have Darkvision with a range of 60 feet»
        paras.append(f"**{t['name']}.** {desc}")
    return {"name": sp["name"], "rows": rows, "text": "\n\n".join(paras)}


def js(v):
    return json.dumps(v, ensure_ascii=False)


if __name__ == "__main__":
    phb = json.load(open(os.path.join(HERE, "phb-origins-en.json"), encoding="utf-8"))
    sp = {SPECIES_ES[s["name"]]: species(s) for s in fetch("species")}
    sp.update(phb["species"])
    order = sorted(sp)
    out = [
        "// Texto original en inglés de las especies (SRD 5.2, Wizards of the Coast, CC-BY-4.0, vía Open5e; el Aasimar, del",
        "// Manual del Jugador 2024) y de los trasfondos (Manual del Jugador 2024, transcrito y corregido a mano).",
        "// No editar a mano: ver scripts/srd/gen_origins_en.py. Se carga aparte, solo al cambiar el compendio a inglés.",
        "import type { OriginEn } from \"./origins\";",
        "",
        "/** Las diez especies del Manual, por su nombre en español: tipo de criatura, tamaño, velocidad y rasgos. */",
        "export const SPECIES_EN: Record<string, OriginEn> = {",
        *[f"  {js(k)}: {js(sp[k])}," for k in order],
        "};",
        "",
        "/** Los 16 trasfondos del Manual, por su nombre en español: sus datos y su descripción. */",
        "export const BACKGROUNDS_EN: Record<string, OriginEn> = {",
        *[f"  {js(k)}: {js(v)}," for k, v in sorted(phb["backgrounds"].items())],
        "};",
        "",
    ]
    open(sys.argv[1], "w", encoding="utf-8").write("\n".join(out))
    print(len(sp), "especies,", len(phb["backgrounds"]), "trasfondos")
