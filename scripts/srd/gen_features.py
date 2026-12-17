"""Genera src/data/classFeatures.ts (español) y src/data/classFeaturesEn.ts (original en inglés) con los rasgos
de clase y de las subclases del SRD 5.2 (Open5e, srd-2024).

Uso: python3 scripts/srd/gen_features.py src/data/classFeatures.ts src/data/classFeaturesEn.ts

Nombres y resúmenes en español: features-es-*.json (clave = clave de Open5e sin «srd-2024_»). Un rasgo sin traducción
detiene el script. «{tabla}» se reemplaza por la tabla de conjuros del rasgo con los nombres de los conjuros de la app.
"""
import glob, json, os, re, sys, urllib.request

from srdtext import md

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

CLASS_ID = {
    "Barbarian": "barbaro", "Bard": "bardo", "Cleric": "clerigo", "Druid": "druida", "Fighter": "guerrero", "Monk": "monje",
    "Paladin": "paladin", "Ranger": "explorador", "Rogue": "picaro", "Sorcerer": "hechicero", "Warlock": "brujo", "Wizard": "mago",
}
# Subclases del SRD → nombre de la lista de la app (data/origins.ts).
SUBCLASS = {
    "Path of the Berserker": "Senda del Berserker", "College of Lore": "Colegio del Conocimiento", "Life Domain": "Dominio de la Vida",
    "Circle of the Land": "Círculo de la Tierra", "Champion": "Campeón", "Warrior of the Open Hand": "Mano Abierta",
    "Oath of Devotion": "Juramento de Devoción", "Hunter": "Cazador", "Thief": "Ladrón", "Draconic Sorcery": "Hechicería Dracónica",
    "Fiend Patron": "Patrón Infernal", "Evoker": "Evocador",
}
# Niveles que faltan o vienen mal en Open5e (Manual 2024).
LEVELS = {
    "bard_bard-subclass": [3], "monk_deflect-attacks": [3], "monk_stunning-strike": [5], "monk_unarmored-movement": [2],
    "sorcerer_metamagic": [2, 10, 17], "sorcerer_metamagic-options": [2], "warlock_eldritch-invocation-options": [1],
}
# Nombres en inglés con erratas en Open5e.
NAMES_EN = {"fighter_studied-attacks": "Studied Attacks", "monk_unarmored-movement": "Unarmored Movement", "warlock_magical-cunning": "Magical Cunning"}
# Textos cruzados en Open5e: el Santuario trae el de Recuperación natural y la Guarda trae el del Santuario.
SKIP = {"druid_wild-shape-uses"}  # «Cantrips Known»: columna de tabla, no es un rasgo
LANDS = {"Arid Land": "Tierra árida", "Polar Land": "Tierra polar", "Temperate Land": "Tierra templada", "Tropical Land": "Tierra tropical"}


def fetch():
    url, out = "https://api.open5e.com/v2/classes/?document__key=srd-2024&limit=50&format=json", []
    while url:
        req = urllib.request.Request(url, headers={"User-Agent": "srd-features-generator"})
        with urllib.request.urlopen(req, timeout=60) as r:
            page = json.load(r)
        out += page["results"]
        url = page.get("next")
    return out


def spell_names():
    """Nombre en inglés del SRD → nombre del conjuro en la app (data/spells.ts y spellsSrd.ts)."""
    src = lambda p: open(os.path.join(ROOT, "src", "data", p), encoding="utf-8").read()
    en = dict(re.findall(r'^  "([^"]+)": \{"name": "([^"]+)"', src("spellsEn.ts"), re.M))
    es = dict(re.findall(r'\{ id: "([^"]+)", name: "([^"]+)"', src("spells.ts") + src("spellsSrd.ts")))
    return {name: es[i] for i, name in en.items() if i in es}


def spell_table(desc, names):
    """Tablas «|Nivel|Conjuros|» del rasgo → tabla en español (con un título por tabla si hay varias, como las tierras)."""
    out = []
    for title, body in re.findall(r"(?:Table: ([^|]+?) )?(\|[^|]*Level\|[^|]+\| \|---\|---\|(?: \|[^|]+\|[^|]+\|)+)", desc):
        rows = re.findall(r"\|(\d+)\|([^|]+)\|", body)
        if not rows:
            continue
        if title and title.strip() in LANDS:
            out.append(f"**{LANDS[title.strip()]}**")
        lines = ["| Nivel | Conjuros |"]
        for lvl, spells in rows:
            es = []
            for s in (x.strip() for x in spells.split(",")):
                if s not in names:
                    sys.exit(f"Conjuro sin nombre en la app: {s}")
                es.append(names[s])
            lines.append(f"| {lvl} | {', '.join(es)} |")
        out.append("\n".join(lines))
    if not out:
        sys.exit("Rasgo con {tabla} sin tabla de conjuros")
    return "\n\n".join(out)


def blocks(text):
    """Separa con una línea en blanco las listas «- » del texto que las rodea."""
    out, prev = [], None
    for line in text.split("\n"):
        kind = "blank" if not line.strip() else "list" if line.startswith("- ") else "text"
        if prev and "blank" not in (prev, kind) and (prev == "list") != (kind == "list"):
            out.append("")
        out.append(line)
        prev = kind
    return "\n".join(out)


def main(es_path, en_path):
    es = {}
    for f in sorted(glob.glob(os.path.join(HERE, "features-es-*.json"))):
        es.update(json.load(open(f, encoding="utf-8")))
    es.pop("_nota", None)
    names = spell_names()
    classes = fetch()
    raw = {}
    for c in classes:
        parent = c["subclass_of"]["name"] if c["subclass_of"] else c["name"]
        sub = SUBCLASS[c["name"]] if c["subclass_of"] else None
        for f in c["features"]:
            if f["feature_type"] not in ("CLASS_LEVEL_FEATURE", "CLASS_FEATURE_OPTION_LIST") or f["name"].endswith("Spell List"):
                continue
            key = f["key"].removeprefix("srd-2024_")
            if key in SKIP:
                continue
            raw[key] = (CLASS_ID[parent], sub, f)
    # Textos cruzados del Círculo de la Tierra.
    ward = "druid_circle-of-the-land_natures-ward"
    sanctuary = "druid_circle-of-the-land_natures-sanctuary"
    en_text = {k: f["desc"] for k, (_, _, f) in raw.items()}
    en_text[sanctuary] = raw[ward][2]["desc"]
    en_text[ward] = (
        "You are immune to the Poisoned condition, and you have Resistance to a damage type associated with your current "
        "land choice in the Circle Spells feature, as shown in the Nature's Ward table.\n\n"
        "|Land Type|Resistance|\n|---|---|\n|Arid|Fire|\n|Polar|Cold|\n|Temperate|Lightning|\n|Tropical|Poison|"
    )

    missing = sorted(set(raw) - set(es))
    extra = sorted(set(es) - set(raw))
    if missing or extra:
        sys.exit(f"Sin traducción: {missing}\nTraducciones sin rasgo: {extra}")

    feats, en = [], {}
    for key, (cls, sub, f) in raw.items():
        levels = LEVELS.get(key) or sorted({g["level"] for g in f["gained_at"]})
        if not levels:
            sys.exit(f"Rasgo sin nivel: {key}")
        text = es[key]["text"]
        if "{tabla}" in text:
            text = text.replace("{tabla}", spell_table(re.sub(r"\s+", " ", f["desc"]), names))
        # Listas en su propio bloque (RichText las reconoce así).
        text = blocks(text)
        feats.append({"key": key, "classId": cls, **({"subclass": sub} if sub else {}), "levels": levels, "name": es[key]["name"], "text": text})
        en[key] = {"name": NAMES_EN.get(key, f["name"]), "text": md(en_text[key])}
    order = list(CLASS_ID.values())
    feats.sort(key=lambda x: (order.index(x["classId"]), x.get("subclass") or "", x["levels"][0], x["name"]))

    js = lambda v: json.dumps(v, ensure_ascii=False)
    with open(es_path, "w", encoding="utf-8") as out:
        out.write("// Generado a partir del SRD 5.2 (Wizards of the Coast, CC-BY-4.0, vía Open5e). No editar a mano: ver scripts/srd/gen_features.py.\n")
        out.write('import type { ClassFeature } from "../types/features";\n\n')
        out.write(f"/** {len(feats)} rasgos de clase y de las subclases del SRD 5.2: nombre y resumen en español (traducción propia). */\n")
        out.write("export const CLASS_FEATURES: ClassFeature[] = [\n")
        for x in feats:
            out.write(f"  {js(x)},\n")
        out.write("];\n")
    with open(en_path, "w", encoding="utf-8") as out:
        out.write("// Generado a partir del SRD 5.2 (Wizards of the Coast, CC-BY-4.0, vía Open5e): texto original en inglés.\n")
        out.write("// No editar a mano: ver scripts/srd/gen_features.py. Se carga aparte, solo al cambiar el compendio a inglés.\n")
        out.write('import type { ClassFeatureEn } from "../types/features";\n\n')
        out.write("export const CLASS_FEATURES_EN: Record<string, ClassFeatureEn> = {\n")
        for k in sorted(en):
            out.write(f"  {js(k)}: {js(en[k])},\n")
        out.write("};\n")
    print(f"{len(feats)} rasgos")


if __name__ == "__main__":
    main(*sys.argv[1:3])
