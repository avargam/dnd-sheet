"""Genera src/data/spellsSrd.ts y src/data/spellsEn.ts a partir del SRD 5.2 (Open5e, srd-2024) y de las traducciones es-*.json.

Uso: python3 scripts/srd/gen.py src/data/spellsSrd.ts src/data/spellsEn.ts
La mecánica (nivel, escuela, clases, tiempo, alcance, componentes, duración, salvación, daño, área) sale de la API de Open5e;
los nombres y los textos en español, resumidos, de es-*.json (clave = id del SRD sin el prefijo «srd-2024_»).
spellsEn.ts guarda el texto original en inglés de los 339 conjuros (para el cambio de idioma del compendio).
"""
import glob, json, os, re, sys, unicodedata, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))


def fetch():
    url, out = "https://api.open5e.com/v2/spells/?document__key=srd-2024&limit=100&format=json", []
    while url:
        req = urllib.request.Request(url, headers={"User-Agent": "srd-spells-generator"})
        with urllib.request.urlopen(req, timeout=30) as r:
            page = json.load(r)
        out += page["results"]
        url = page.get("next")
    return out


src = fetch()
es = {}
for f in sorted(glob.glob(os.path.join(HERE, "es-*.json"))):
    es.update(json.load(open(f)))

# Conjuros que ya están escritos a mano en src/data/spells.ts: clave SRD → id propio.
HAND = {
    "fire-bolt": "rayo-fuego", "mage-hand": "mano-mago", "light": "luz", "sacred-flame": "llama-sagrada",
    "vicious-mockery": "burla-cruel", "produce-flame": "crear-llama", "eldritch-blast": "descarga-sobrenatural",
    "magic-missile": "proyectil-magico", "shield": "escudo", "burning-hands": "manos-ardientes", "mage-armor": "armadura-mago",
    "detect-magic": "detectar-magia", "thunderwave": "onda-atronadora", "cure-wounds": "curar-heridas",
    "healing-word": "palabra-curativa", "bless": "bendecir", "guiding-bolt": "saeta-guia", "shield-of-faith": "escudo-fe",
    "dissonant-whispers": "susurros-disonantes", "faerie-fire": "fuego-feerico", "entangle": "enmaranar", "fog-cloud": "nube-niebla",
    "divine-smite": "castigo-divino", "hunters-mark": "marca-cazador", "hex": "maleficio", "web": "telarana",
    "misty-step": "paso-brumoso", "scorching-ray": "rayo-abrasador", "spiritual-weapon": "arma-espiritual",
    "hold-person": "inmovilizar-persona", "shatter": "romper", "moonbeam": "rayo-luna", "aid": "ayuda", "fireball": "bola-fuego",
    "lightning-bolt": "relampago", "counterspell": "contrahechizo", "spirit-guardians": "espiritus-guardianes",
    "hypnotic-pattern": "patron-hipnotico",
}
CLASS = {"Wizard": "mago", "Sorcerer": "hechicero", "Bard": "bardo", "Druid": "druida", "Cleric": "clerigo",
         "Warlock": "brujo", "Ranger": "explorador", "Paladin": "paladin"}
SCHOOL = {"abjuration": "Abjuración", "conjuration": "Conjuración", "divination": "Adivinación", "enchantment": "Encantamiento",
          "evocation": "Evocación", "illusion": "Ilusión", "necromancy": "Nigromancia", "transmutation": "Transmutación"}
TIME = {"action": "action", "bonus-action": "bonus", "reaction": "reaction"}
SAVE = {"strength": "STR", "dexterity": "DEX", "constitution": "CON", "intelligence": "INT", "wisdom": "WIS", "charisma": "CHA"}
DMG = {"acid": "ácido", "bludgeoning": "contundente", "cold": "frío", "fire": "fuego", "force": "fuerza", "lightning": "relámpago",
       "necrotic": "necrótico", "piercing": "perforante", "poison": "veneno", "psychic": "psíquico", "radiant": "radiante",
       "slashing": "cortante", "thunder": "trueno"}
DUR = {"instantaneous": "Instantánea", "1 minute": "1 minuto", "1 hour": "1 hora", "10 minutes": "10 minutos", "8 hours": "8 horas",
       "24 hours": "24 horas", "until dispelled": "Hasta disiparse", "10 days": "10 días", "1 round": "1 asalto", "1 day": "1 día",
       "until dispelled or triggered": "Hasta disiparse o activarse", "7 days": "7 días", "special": "Especial", "30 days": "30 días",
       "2 hours": "2 horas", "6 rounds": "6 asaltos"}
# Áreas corregidas a mano: la API no trae algunas (cilindros, emanaciones, líneas) y marca como área cosas que no lo son.
AREA = {
    # Medidas que solo limitan el tamaño de una ilusión, un objeto o una protección: no son un área de efecto.
    **{k: None for k in ["freedom-of-movement", "fabricate", "heroes-feast", "magnificent-mansion", "creation", "teleportation-circle",
                          "alarm", "silent-image", "major-image", "programmed-illusion", "phantasmal-force"]},
    "ice-storm": '{ kind: "cylinder", radius: 20, height: 40 }', "flame-strike": '{ kind: "cylinder", radius: 10, height: 40 }',
    "sleet-storm": '{ kind: "cylinder", radius: 20, height: 40 }', "conjure-celestial": '{ kind: "cylinder", radius: 10, height: 40 }',
    "reverse-gravity": '{ kind: "cylinder", radius: 50, height: 100 }', "call-lightning": '{ kind: "sphere", radius: 5 }',
    "sunbeam": '{ kind: "line", length: 60, width: 5 }', "gust-of-wind": '{ kind: "line", length: 60, width: 10 }',
    # «Cuadrado» o «círculo» en el suelo: área plana, no un volumen.
    "black-tentacles": '{ kind: "square", side: 20 }', "grease": '{ kind: "square", side: 10 }',
    "earthquake": '{ kind: "circle", radius: 100 }', "plant-growth": '{ kind: "circle", radius: 100 }',
    "storm-of-vengeance": '{ kind: "circle", radius: 300 }', "move-earth": '{ kind: "square", side: 40 }',
    "guards-and-wards": '{ kind: "square", side: 50 }',
    # Varias áreas iguales que se reparten a gusto.
    "meteor-swarm": '{ kind: "sphere", radius: 40, count: 4 }', "fire-storm": '{ kind: "cube", side: 10, count: 10 }',
    # Áreas que la API no trae.
    "ice-knife": '{ kind: "sphere", radius: 5 }', "glyph-of-warding": '{ kind: "sphere", radius: 20 }',
    "guardian-of-faith": '{ kind: "sphere", radius: 10 }', "magic-circle": '{ kind: "cylinder", radius: 10, height: 20 }',
    "speak-with-plants": '{ kind: "emanation", radius: 30 }', "tiny-hut": '{ kind: "emanation", radius: 10 }',
    "globe-of-invulnerability": '{ kind: "emanation", radius: 10 }', "forcecage": '{ kind: "cube", side: 20 }',
    "control-water": '{ kind: "cube", side: 100 }',
    # Muros: largo × alto × grosor (los de paneles de 10 ft, por su largo total). La variante va en AREA_ALT.
    "wind-wall": '{ kind: "wall", length: 50, height: 15, thickness: 1 }',
    "wall-of-fire": '{ kind: "wall", length: 60, height: 20, thickness: 1 }',
    "wall-of-force": '{ kind: "wall", length: 100, height: 10, thickness: 0.25 }',
    "wall-of-stone": '{ kind: "wall", length: 100, height: 10, thickness: 0.5 }',
    "wall-of-ice": '{ kind: "wall", length: 100, height: 10, thickness: 1 }',
    "blade-barrier": '{ kind: "wall", length: 100, height: 20, thickness: 5 }',
    "wall-of-thorns": '{ kind: "wall", length: 60, height: 10, thickness: 5 }',
    "prismatic-wall": '{ kind: "wall", length: 90, height: 30, thickness: 0.1 }',
    "tsunami": '{ kind: "wall", length: 300, height: 300, thickness: 50 }',
    "aura-of-life": '{ kind: "emanation", radius: 30 }', "antilife-shell": '{ kind: "emanation", radius: 10 }',
    "holy-aura": '{ kind: "emanation", radius: 30 }', "antimagic-field": '{ kind: "emanation", radius: 10 }',
    "pass-without-trace": '{ kind: "emanation", radius: 30 }', "conjure-minor-elementals": '{ kind: "emanation", radius: 15 }',
    "conjure-woodland-beings": '{ kind: "emanation", radius: 10 }',
}
# Segunda forma que permite el conjuro: muro en anillo, o cúpula/globo en vez de muro recto.
AREA_ALT = {
    "wall-of-fire": '{ kind: "ring", diameter: 20, height: 20, thickness: 1 }',
    "blade-barrier": '{ kind: "ring", diameter: 60, height: 20, thickness: 5 }',
    "wall-of-thorns": '{ kind: "ring", diameter: 20, height: 20, thickness: 5 }',
    "wall-of-force": '{ kind: "sphere", radius: 10 }', "wall-of-ice": '{ kind: "sphere", radius: 10 }',
    "prismatic-wall": '{ kind: "sphere", radius: 15 }',
}
CAST_TEXT = {"1minute": "1 minuto", "10minutes": "10 minutos", "1hour": "1 hora"}


def rng(t):
    fixed = {"Self": "Personal", "Touch": "Toque", "Sight": "Vista", "Unlimited": "Ilimitado", "Special": "Especial"}
    if t in fixed:
        return fixed[t]
    m = re.match(r"^(\d+) (feet|mile|miles)$", t)
    if not m:
        sys.exit(f"alcance desconocido: {t}")
    n, u = m.groups()
    return f"{n} ft" if u == "feet" else f"{n} milla{'s' if n != '1' else ''}"


def slug(name):
    s = unicodedata.normalize("NFD", name.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


DICE = re.compile(r"^(\d+)d(\d+)(?: \+ (\d+))?$")


def js(v):
    return json.dumps(v, ensure_ascii=False)


EN_TIME = {"action": "Action", "bonus-action": "Bonus Action", "reaction": "Reaction", "1minute": "1 minute",
           "10minutes": "10 minutes", "1hour": "1 hour"}


def md(t):
    """Normaliza el Markdown de Open5e: **negrita**, *cursiva*, listas «- », tablas «| a | b |» en líneas propias."""
    t = (t or "").replace("\r\n", "\n").strip()
    t = re.sub(r"\*\*_(.+?)_\*\*", r"**\1**", t)
    t = re.sub(r"\*\*\*(.+?)\*\*\*", r"**\1**", t)
    t = re.sub(r"(?<![\w*])_(.+?)_(?![\w*])", r"*\1*", t)
    t = re.sub(r"(?m)^#+ *(.+)$", r"**\1**", t)
    # Algunas tablas vienen en una sola línea: «Table: Omens | Omen | … | |---| | Weal | Good | | … | Texto».
    t = re.sub(r" ?Table: ([^|\n]+?) \|", r"\n\n**\1**\n|", t)
    t = t.replace("| |", "|\n|")
    out = []
    for line in t.split("\n"):
        line = line.strip()
        if line.startswith("|") and not line.endswith("|"):
            cut = line.rindex("|") + 1
            out += [line[:cut], "", line[cut:].strip()]
        else:
            out.append(line)
    t = "\n".join(out)
    t = re.sub(r"(?m)^\|[-| ]+\|$\n?", "", t)  # filas separadoras
    t = re.sub(r"([^|\n])\n(\|)", r"\1\n\n\2", t)  # tabla en su propio bloque
    t = re.sub(r"(\|)\n([^|\n])", r"\1\n\n\2", t)
    return re.sub(r"\n{3,}", "\n\n", t).strip()


def english(s):
    comp = ", ".join(x for x, on in (("V", s["verbal"]), ("S", s["somatic"]), ("M", s["material"])) if on)
    if s["material"] and s["material_specified"]:
        comp += f" ({s['material_specified']})"
    d = {"name": s["name"], "school": s["school"]["name"], "time": EN_TIME[s["casting_time"]], "range": s["range_text"],
         "components": comp, "duration": s["duration"][:1].upper() + s["duration"][1:], "text": md(s["desc"])}
    if s["higher_level"]:
        d["higher"] = md(s["higher_level"])
    return d


rows, classes, ids, en = [], {}, set(), {}
for s in sorted(src, key=lambda s: (s["level"], s["name"])):
    key = s["key"][len("srd-2024_"):]
    cls = sorted({CLASS[c["name"]] for c in s["classes"]})
    if key in HAND:
        classes[HAND[key]] = cls
        en[HAND[key]] = english(s)
        continue
    name, text, *higher = es[key]
    sid = slug(name)
    assert sid not in ids and sid not in HAND.values(), sid
    ids.add(sid)
    classes[sid] = cls
    en[sid] = english(s)
    parts = [f"id: {js(sid)}", f"name: {js(name)}", f"level: {s['level']}", f"school: {js(SCHOOL[s['school']['key']])}",
             f"time: {js(TIME.get(s['casting_time'], 'minute'))}"]
    if s["casting_time"] in CAST_TEXT:
        parts.append(f"castTime: {js(CAST_TEXT[s['casting_time']])}")
    parts.append(f"range: {js(rng(s['range_text']))}")
    comp = []
    if s["verbal"]: comp.append("v: true")
    if s["somatic"]: comp.append("s: true")
    if s["material"]:
        mat = s["material_specified"] or ""
        cost = re.search(r"worth (?:at least )?([\d,]+)\+? ?GP", mat, re.I)
        if cost:
            used = "consume" in mat.lower()
            comp.append(f"m: {js('de ' + cost.group(1).replace(',', '.') + '+ po' + (', se consume' if used else ''))}")
        else:
            comp.append("m: true")
    parts.append("components: { " + ", ".join(comp) + " }")
    parts.append(f"duration: {js(DUR[s['duration']])}")
    if s["concentration"]: parts.append("concentration: true")
    if s["ritual"]: parts.append("ritual: true")
    if s["saving_throw_ability"]: parts.append(f"save: {js(SAVE[s['saving_throw_ability']])}")
    if s["attack_roll"]: parts.append("attack: true")
    m = DICE.match(s["damage_roll"] or "")
    if m and len(s["damage_types"]) == 1:
        d = [f"dice: \"{m.group(1)}d{m.group(2)}\"", f"type: {js(DMG[s['damage_types'][0]])}"]
        if m.group(3): d.append(f"flat: {m.group(3)}")
        if s["level"] == 0:
            if any(o["type"] == "player_level_5" for o in s["casting_options"]): d.append("cantripScales: true")
        else:
            nxt = next((o for o in s["casting_options"] if o["type"] == f"slot_level_{s['level'] + 1}"), None)
            m2 = DICE.match((nxt or {}).get("damage_roll") or "")
            if m2 and m2.group(2) == m.group(2) and int(m2.group(1)) > int(m.group(1)):
                d.append(f"perSlot: \"{int(m2.group(1)) - int(m.group(1))}d{m.group(2)}\"")
        parts.append("damage: { " + ", ".join(d) + " }")
    shape, size = s["shape_type"], s["shape_size"]
    area = None
    if shape and size:
        area = {"sphere": f"{{ kind: \"sphere\", radius: {size} }}", "cube": f"{{ kind: \"cube\", side: {size} }}",
                "cone": f"{{ kind: \"cone\", length: {size} }}", "line": f"{{ kind: \"line\", length: {size}, width: 5 }}"}[shape]
    area = AREA.get(key, area)
    if area:
        self_origin = any(k in area for k in ('"cone"', '"line"', '"emanation"')) or s["range_text"] == "Self"
        parts.append(f"area: {area}")
        if key in AREA_ALT: parts.append(f"areaAlt: {AREA_ALT[key]}")
        parts.append(f"areaFrom: {js('self' if self_origin else 'point')}")
    parts.append(f"text: {js(text)}")
    if higher: parts.append(f"higher: {js(higher[0])}")
    rows.append("  { " + ", ".join(parts) + " },")

CL = sorted(set(CLASS.values()))
out = [
    "// Generado a partir del SRD 5.2 (Wizards of the Coast, CC-BY-4.0, vía Open5e) con textos resumidos en español.",
    "// No editar a mano: los conjuros escritos a mano están en spells.ts y tienen prioridad.",
    "import type { ClassId } from \"../types/character\";",
    "import type { Spell } from \"../types/spells\";",
    "",
    f"/** {len(rows)} conjuros del SRD 5.2 que no están en spells.ts. */",
    "export const SRD_SPELLS: Spell[] = [",
    *rows,
    "];",
    "",
    "/** Listas de clase del SRD 5.2 para todos los conjuros (incluidos los de spells.ts). */",
    "export const SRD_SPELL_CLASSES: Record<string, ClassId[]> = {",
    *[f"  {js(k)}: [{', '.join(js(c) for c in v)}]," for k, v in classes.items()],
    "};",
    "",
]
open(sys.argv[1], "w").write("\n".join(out))
print(len(rows), "conjuros;", len(classes), "con clases")

if len(sys.argv) > 2:
    out = [
        "// Generado a partir del SRD 5.2 (Wizards of the Coast, CC-BY-4.0, vía Open5e): texto original en inglés.",
        "// No editar a mano: ver scripts/srd/gen.py. Se carga aparte, solo al cambiar el compendio a inglés.",
        "import type { SpellEn } from \"../types/spells\";",
        "",
        f"/** Los {len(en)} conjuros del SRD 5.2 en inglés, por id de la app. */",
        "export const SPELLS_EN: Record<string, SpellEn> = {",
        *[f"  {js(k)}: {js(v)}," for k, v in en.items()],
        "};",
        "",
    ]
    open(sys.argv[2], "w").write("\n".join(out))
    print(len(en), "conjuros en inglés")
