"""Genera el equipo común (itemsSrd.ts, en español, e itemsEn.ts, el original) y los objetos mágicos (magicItemsSrd.ts y magicItemsEn.ts) a partir del SRD 5.2.

Uso: python3 scripts/srd/gen_items.py src/data/itemsSrd.ts src/data/magicItemsSrd.ts src/data/magicItemsEn.ts src/data/itemsEn.ts
Los datos salen de la API de Open5e (srd-2024). Los nombres y resúmenes del equipo en español, de es-items.json
(clave = id del SRD sin «srd-2024_»); armas y armaduras arman su resumen con sus datos. Su original en inglés (categoría,
datos de las tablas del libro y descripción) va aparte, en itemsEn.ts. Los objetos mágicos llevan
nombre, tipo, rareza y sintonía en español (es-magic.json) y un resumen en español (es-magic-text-*.json, clave =
nombre en inglés del grupo); la descripción original en inglés, con su línea de tipo y rareza y los nombres de las variantes, va aparte, en magicItemsEn.ts. Un objeto sin resumen
detiene el script. Sus variantes (Arma +1, +2 o +3 de cada arma, Armadura de mithral de cada armadura…) se agrupan en
una sola entrada.
"""
import glob, json, os, re, sys, urllib.request

from srdtext import md

HERE = os.path.dirname(os.path.abspath(__file__))


def fetch(ep):
    url, out = f"https://api.open5e.com/v2/{ep}/?document__key=srd-2024&limit=200&format=json", []
    while url:
        req = urllib.request.Request(url, headers={"User-Agent": "srd-items-generator"})
        with urllib.request.urlopen(req, timeout=60) as r:
            page = json.load(r)
        out += page["results"]
        url = page.get("next")
    return out


def js(v):
    return json.dumps(v, ensure_ascii=False)


def key_of(x):
    return x["key"][len("srd-2024_"):]


STAT_LINE = re.compile(r"^\*\*(AC|Initiative|HP|Speed|Skills|Resistances|Vulnerabilities|Immunities|Gear|Senses|Languages|CR)\*\* ")
HEAD_STATS = ("AC", "Initiative", "HP", "Speed")
ABILITIES = ("Str", "Dex", "Con", "Int", "Wis", "Cha")


def stat_block(lines):
    """Perfil de criatura citado («> …») con el formato de los perfiles de los conjuros: nombre, tipo, AC/HP/Speed en
    lista, características en una tabla horizontal («16 (+3)») y el resto de datos en lista; las salvaciones solo si
    alguna no coincide con el modificador."""
    title, pre, head, rest, scores, saves, body = None, [], [], [], [], [], []
    for l in (l.strip() for l in lines):
        if not l or re.match(r"^\|[-| ]+\|$", l):
            continue
        if l.startswith("#"):
            heading = f"**{l.lstrip('# ').strip('*')}**"
            if title: body.append(heading)
            else: title = heading
        elif l.startswith("|"):
            c = [x.strip() for x in l.strip("|").split("|")]
            if c[0] in ABILITIES:
                mod, save = (x.replace("-", "−") for x in c[2:4])
                scores.append(f"{c[1]} ({mod})")
                if save != mod: saves.append(f"{c[0]} {save}")
        elif m := STAT_LINE.match(l):
            (head if m.group(1) in HEAD_STATS else rest).append("- " + re.sub(r"^\*\*Speed\*\* Speed ", "**Speed** ", l))
        else:
            # «**_Reaping Scythe. Melee Attack Roll:_**» → «**Reaping Scythe.** *Melee Attack Roll:*», como en los conjuros.
            l = re.sub(r"^\*\*_(.+?\.) ((?:Melee|Ranged|Melee or Ranged) Attack Roll:)_\*\*", r"**\1** *\2*", l)
            (body if head else pre).append(l)
    if saves: rest.insert(0, "- **Saving Throws** " + ", ".join(saves))
    table = f"| {' | '.join(a.upper() for a in ABILITIES)} |\n| {' | '.join(scores)} |" if len(scores) == 6 else ""
    return "\n\n".join(x for x in [title, *pre, "\n".join(head), table, "\n".join(rest), *body] if x)


def quote_blocks(t):
    """Cambia cada perfil citado con «> » por su stat_block."""
    return re.sub(r"(?m)(?:^>.*(?:\n|$))+", lambda m: "\n\n" + stat_block(re.sub(r"(?m)^> ?", "", m.group(0)).split("\n")) + "\n\n", t)


def close_rows(t):
    """Una fila sin la barra final («| 8 | Eyelike fixtures… | The light turns off.») md la partiría en fila y párrafo:
    si a la fila le falta justo una barra respecto de la anterior, se cierra."""
    lines = t.split("\n")
    for i in range(1, len(lines)):
        l, prev = lines[i].rstrip(), lines[i - 1].rstrip()
        if l.startswith("|") and not l.endswith("|") and prev.startswith("|") and prev.endswith("|") and l.count("|") == prev.count("|") - 1:
            lines[i] = l + " |"
    return "\n".join(lines)


# Erratas del texto de la API.
TYPOS = {"as close\n\nto you as possible": "as close to you as possible"}


def md_item(t):
    """Markdown normalizado (como en los conjuros) y celdas de tabla sin el relleno de espacios de la API."""
    for bad, good in TYPOS.items():
        t = t.replace(bad, good)
    t = md(close_rows(quote_blocks(t)))
    return "\n".join(re.sub(r" *\| *", " | ", l).strip() if l.startswith("|") else l for l in t.split("\n"))


DMG = {"acid": "ácido", "bludgeoning": "contundente", "cold": "frío", "fire": "fuego", "force": "fuerza", "lightning": "relámpago",
       "necrotic": "necrótico", "piercing": "perforante", "poison": "veneno", "psychic": "psíquico", "radiant": "radiante",
       "slashing": "cortante", "thunder": "trueno"}
PROP = {"Finesse": "Sutil", "Light": "Ligera", "Heavy": "Pesada", "Two-Handed": "A dos manos", "Reach": "Alcance",
        "Loading": "Recarga", "Thrown": "Arrojadiza", "Versatile": "Versátil", "Ammunition": "Munición"}
MASTERY = {"Cleave": "Hender", "Graze": "Rozar", "Nick": "Mellar", "Push": "Empujar", "Sap": "Socavar", "Slow": "Lentificar",
           "Topple": "Derribar", "Vex": "Vejar"}
AMMO = {"Arrow": "flecha", "Bolt": "virote", "Bullet": "bala", "Needle": "aguja"}
ARMOR_KIND = {"light": "ligera", "medium": "intermedia", "heavy": "pesada", "shield": "escudo"}
RARITY = {"common": "Común", "uncommon": "Poco común", "rare": "Raro", "very-rare": "Muy raro", "legendary": "Legendario", "artifact": "Artefacto"}
RARITY_RANK = list(RARITY)
MAGIC_TYPE = {"weapon": "Arma", "armor": "Armadura", "ring": "Anillo", "wand": "Varita", "staff": "Bastón", "rod": "Vara",
              "potion": "Poción", "wondrous-item": "Objeto maravilloso"}
# Equipo que no va al compendio: monturas y vehículos (no son inventario) y objetos mágicos que la API repite como equipo.
SKIP_CATEGORIES = {"Mount", "Land Vehicle", "Waterborne Vehicle"}
SKIP_KEYS = {"airship", "ioun-stone", "potion-of-giant-strength", "potions-of-healing"}
CONSUMABLE = {"acid", "alchemists-fire", "antitoxin", "holy-water", "oil", "poison-basic", "potion-of-healing", "spell-scroll",
              "ball-bearings", "caltrops", "candle", "torch", "rations", "net", "feed-per-day", "paper", "parchment", "ink"}


def num(x):
    f = float(x or 0)
    return int(f) if f == int(f) else f


def cost(gp):
    """Coste en po, pp o pc según convenga («15 po», «5 pp», «1 pc»)."""
    gp = float(gp or 0)
    if gp <= 0:
        return None
    if gp >= 1:
        return f"{num(gp):,} po".replace(",", ".")
    if gp * 10 >= 1 and abs(gp * 10 - round(gp * 10)) < 1e-9:
        return f"{round(gp * 10)} pp"
    return f"{round(gp * 100)} pc"


def weapon_stats(w):
    props, s = [], {"dice": w["damage_dice"], "damageType": DMG[w["damage_type"]["key"]], "martial": not w["is_simple"]}
    names = {p["property"]["name"]: p["detail"] for p in w["properties"]}
    s["ranged"] = "Ammunition" in names
    for name, detail in names.items():
        if name in MASTERY:
            s["mastery"] = MASTERY[name]
            continue
        label = PROP[name]
        if name == "Finesse": s["finesse"] = True
        if name == "Light": s["light"] = True
        if name == "Versatile":
            s["versatile"] = detail
            label += f" ({detail})"
        elif name in ("Thrown", "Ammunition"):
            rng = f"{w['range']}/{w['long_range']}"
            s["range"] = rng
            ammo = (detail or "").split("; ")[-1]
            label += f" ({rng}{', ' + AMMO[ammo] if name == 'Ammunition' and ammo in AMMO else ''})"
        elif name == "Two-Handed" and detail:
            label += " (salvo montado)"
        props.append(label)
    s["properties"] = props
    return s


def weapon_text(s):
    dmg = f"{s['dice']} {s['damageType']}"
    kind = f"Arma {'marcial' if s['martial'] else 'sencilla'} {'a distancia' if s['ranged'] else 'cuerpo a cuerpo'}"
    parts = [f"{kind}. {dmg}" + (f"; {', '.join(p.lower() for p in s['properties'])}" if s["properties"] else "") + "."]
    if s.get("mastery"):
        parts.append(f"Maestría: {s['mastery']}.")
    return " ".join(parts)


def armor_stats(a):
    s = {"kind": "shield" if key_of(a) == "shield" else a["category"], "ac": a["ac_base"]}  # la API da el escudo como «heavy»
    if a.get("strength_score_required"): s["strength"] = a["strength_score_required"]
    if a.get("grants_stealth_disadvantage"): s["stealthDisadvantage"] = True
    return s


def armor_text(s):
    if s["kind"] == "shield":
        return f"Escudo: +{s['ac']} a la AC mientras lo empuñas."
    ac = {"light": f"AC {s['ac']} + mod. DEX", "medium": f"AC {s['ac']} + mod. DEX (máx. 2)", "heavy": f"AC {s['ac']}"}[s["kind"]]
    extra = []
    if s.get("strength"): extra.append(f"STR {s['strength']} mínima (si no, −10 ft de velocidad)")
    if s.get("stealthDisadvantage"): extra.append("desventaja en Sigilo")
    return f"Armadura {ARMOR_KIND[s['kind']]}: {ac}." + (f" {'. '.join(e[0].upper() + e[1:] for e in extra)}." if extra else "")


WEAPON_ICON = {"sword": ["longsword", "shortsword", "greatsword", "rapier", "scimitar"],
               "dagger": ["dagger", "sickle", "dart"],
               "bow": ["longbow", "shortbow", "light-crossbow", "heavy-crossbow", "hand-crossbow", "sling", "blowgun", "pistol", "musket"],
               "staff": ["quarterstaff"],
               "axe": ["battleaxe", "greataxe", "handaxe", "club", "greatclub", "flail", "mace", "maul", "morningstar", "light-hammer",
                       "war-pick", "warhammer"]}
WEAPON_ICON = {k: icon for icon, ks in WEAPON_ICON.items() for k in ks}


def gear_icon(k, cat):
    if k in WEAPON_ICON: return WEAPON_ICON[k]
    if k == "torch": return "tool"
    if cat == "Weapon": return "sword"
    if k == "shield": return "shield"
    if cat == "Armor": return "armor"
    if k.startswith("musical-instrument"): return "instrument"
    if k.startswith("holy-symbol") or k == "holy-water": return "holy"
    if cat == "Potion" or k in ("acid", "alchemists-fire", "oil", "poison-basic", "antitoxin", "perfume", "vial", "flask", "bottle-glass", "ink"):
        return "potion"
    if k in ("spell-scroll", "paper", "parchment", "map", "case-map-or-scroll"): return "scroll"
    if k == "book": return "book"
    if k.startswith("druidic-focus"): return "staff" if "staff" in k else "wand"
    if cat in ("Equipment Pack",) or k in ("backpack", "pouch", "sack", "basket", "quiver", "component-pouch", "case-crossbow-bolt", "chest", "barrel"):
        return "bag"
    if k in ("clothes-fine", "clothes-travelers", "costume", "robe", "blanket", "bedroll", "tent"): return "cloak"
    return "tool"


def gear_kind(k, cat):
    if cat == "Weapon": return "consumible" if k in CONSUMABLE else "arma"
    if cat == "Armor": return "escudo" if k == "shield" else "armadura"
    if cat == "Ammunition": return "municion"
    if cat == "Tools": return "herramienta"
    if cat == "Equipment Pack": return "paquete"
    if cat == "Spellcasting Focus" or k.startswith("holy-symbol"): return "canalizador"
    return "consumible" if k in CONSUMABLE else "equipo"


def gear(items, weapons, armor, es):
    rows, stats_w, stats_a = [], {}, {}
    for it in sorted(items, key=lambda i: es.get(key_of(i), [i["name"]])[0]):
        k, cat = key_of(it), it["category"]["name"]
        if cat in SKIP_CATEGORIES or k in SKIP_KEYS:
            continue
        name, *summary = es[k]
        d = {"key": k, "name": name, "nameEn": it["name"], "kind": gear_kind(k, cat), "icon": gear_icon(k, cat)}
        if k in weapons:
            d["weapon"] = stats_w[k] = weapon_stats(weapons[k])
            text = weapon_text(d["weapon"])
        elif k in armor:
            d["armor"] = stats_a[k] = armor_stats(armor[k])
            text = armor_text(d["armor"])
        else:
            text = summary[0]
        d["text"] = text
        d["en"] = gear_en(it, weapons, armor)
        w = num(it["weight"])
        if w: d["weight"] = w
        c = cost(it["cost"])
        if c: d["cost"] = c
        rows.append(d)
    return rows, stats_w, stats_a


def cost_en(gp):
    """Coste como en el libro: «15 GP», «5 SP», «1 CP»."""
    gp = float(gp or 0)
    if gp <= 0:
        return None
    if gp >= 1:
        return f"{num(gp):,} GP"
    if gp * 10 >= 1 and abs(gp * 10 - round(gp * 10)) < 1e-9:
        return f"{round(gp * 10)} SP"
    return f"{round(gp * 100)} CP"


def gear_en(it, weapons, armor):
    """Original en inglés de un objeto de equipo: su categoría, los datos de las tablas del libro y la descripción
    (las armas y armaduras no tienen descripción, solo su fila de la tabla)."""
    k, cat = key_of(it), it["category"]["name"]
    d, rows = {}, []
    if k in weapons:
        w = weapons[k]
        d["meta"] = f"{'Simple' if w['is_simple'] else 'Martial'} {'Ranged' if any(p['property']['name'] == 'Ammunition' for p in w['properties']) else 'Melee'} Weapon"
        props = [p["property"]["name"] + (f" ({p['detail']})" if p["detail"] else "") for p in w["properties"] if p["property"]["type"] != "Mastery"]
        mastery = [p["property"]["name"] for p in w["properties"] if p["property"]["type"] == "Mastery"]
        rows.append(["Damage", f"{w['damage_dice']} {w['damage_type']['name']}"])
        if props: rows.append(["Properties", ", ".join(props)])
        if mastery: rows.append(["Mastery", mastery[0]])
    elif k in armor:
        a = armor[k]
        shield = k == "shield"
        d["meta"] = "Shield" if shield else f"{a['category'].capitalize()} Armor"
        rows.append(["Armor Class (AC)", f"+{a['ac_base']}" if shield else a["ac_display"]])
        if a.get("strength_score_required"): rows.append(["Strength", f"Str {a['strength_score_required']}"])
        if a.get("grants_stealth_disadvantage"): rows.append(["Stealth", "Disadvantage"])
    else:
        d["meta"] = cat
        t = it["desc"].strip()
        # Herramientas: «Ability: … Utilize: … Craft: …» en líneas, como en el libro.
        if t.startswith("Ability: "):
            t = re.sub(r"\.? (Utilize|Craft): ", r"\n**\1:** ", t).replace("Ability: ", "**Ability:** ", 1)
        d["text"] = md(t)
    w = num(it["weight"])
    if w: rows.append(["Weight", f"{w} lb."])
    c = cost_en(it["cost"])
    if c: rows.append(["Cost", c])
    if rows: d["rows"] = rows
    return d


# Nombres en inglés de los grupos de variantes cuyo prefijo común no sirve de nombre.
GROUP_EN = {"Ammunition of": "Ammunition of Slaying", "Berserker": "Berserker Axe", "Dancing": "Dancing Sword", "Demon": "Demon Armor",
            "Dwarven": "Dwarven Plate", "Glaive of Life Stealing": "Sword of Life Stealing", "Glaive of Sharpness": "Sword of Sharpness",
            "Glaive of Wounding": "Sword of Wounding", "Half Plate Armor of Etherealness": "Armor of Etherealness",
            "Vicious": "Vicious Weapon", "Vorpal": "Vorpal Sword"}


def group_name(v):
    names = [i["name"] for i in v]
    if len(v) == 1:
        return names[0]
    if all(re.search(r"\(\+\d\)$", n) for n in names):
        if v[0]["category"]["key"] == "weapon":
            return "Ammunition +1, +2, or +3" if names[0].startswith("Ammunition") else "Weapon +1, +2, or +3"
        return "Shield +1, +2, or +3" if names[0].startswith("Shield") else "Armor +1, +2, or +3"
    pre = os.path.commonprefix(names).rstrip(" (")
    if not all(n == pre or n.startswith(pre + " ") for n in names):
        pre = " ".join(pre.split()[:-1])
    pre = pre.strip() or names[0]
    return GROUP_EN.get(pre, pre)


def rarity_range(rs):
    rs = sorted(set(rs), key=RARITY_RANK.index)
    return RARITY[rs[0]] if len(rs) == 1 else f"{RARITY[rs[0]]} a {RARITY[rs[-1]].lower()}"


def charges(desc):
    m = re.search(r"has (\d+) charges", desc)
    if not m:
        return None
    c = {"max": int(m.group(1))}
    r = re.search(r"regains (all|\d+d\d+(?: ?\+ ?\d+)?|\d+) expended charges? (daily at dawn|when you finish a Long Rest|when you finish a Short or Long Rest)", desc)
    if r:
        if r.group(1) != "all": c["recharge"] = r.group(1).replace(" ", "")
        c["reset"] = {"daily at dawn": "dawn", "when you finish a Long Rest": "long"}.get(r.group(2), "short")
    return c


CLASS_ES = {"Bard": "bardo", "Cleric": "clérigo", "Druid": "druida", "Paladin": "paladín", "Sorcerer": "hechicero",
            "Warlock": "brujo", "Wizard": "mago", "Spellcaster": "lanzador de conjuros"}


def attunement_es(detail):
    """«Requires Attunement by a Sorcerer, Warlock, or Wizard» → «por un hechicero, brujo o mago»."""
    if not detail:
        return None
    who = re.sub(r"^Requires Attunement by an? ", "", detail.strip())
    if who.startswith("Dwarf"):
        return "por un enano o una criatura sintonizada con un Cinturón enano"
    names = [CLASS_ES[w] for w in re.split(r",? or |, ", who)]
    return "por un " + (names[0] if len(names) == 1 else ", ".join(names[:-1]) + " o " + names[-1])


RARITY_EN = {"common": "Common", "uncommon": "Uncommon", "rare": "Rare", "very-rare": "Very Rare", "legendary": "Legendary", "artifact": "Artifact"}


def meta_en(v):
    """Línea de tipo, rareza y sintonía como en el libro: «Wondrous Item, Rare (Requires Attunement by a Wizard)»."""
    first = v[0]
    cat = first["category"]["name"]
    base = (first.get("weapon") or first.get("armor") or {}).get("name") if len(v) == 1 else None
    if base and base != first["name"]: cat += f" ({base})"
    ranks = sorted({i["rarity"]["key"] for i in v}, key=RARITY_RANK.index)
    bonus = {i["rarity"]["key"]: re.search(r"\+(\d)\)?$", i["name"]) for i in v}
    if len(ranks) == 1:
        rarity = RARITY_EN[ranks[0]]
    elif all(bonus.values()):
        parts = [f"{RARITY_EN[r]} (+{bonus[r].group(1)})" for r in ranks]
        rarity = ", ".join(parts[:-1]) + (", or " if len(parts) > 2 else " or ") + parts[-1]
    else:
        rarity = "Rarity Varies"
    att = first.get("attunement_detail") or ("Requires Attunement" if first["requires_attunement"] else None)
    return f"{cat}, {rarity}" + (f" ({att})" if att else "")


def desc_en(v):
    """Descripción del grupo: si las variantes traen textos distintos (las figurillas de poder maravilloso), el texto
    común y después lo propio de cada una, sin repetir párrafos."""
    norm = lambda s: re.sub(r"\s+", " ", s).strip()
    out, seen = [], set()
    for i in v:
        for para in re.split(r"\n\s*\n", i["desc"].strip()):
            if norm(para) not in seen:
                seen.add(norm(para))
                out.append(para)
    return "\n\n".join(out)


def magic(items, es_magic, es_text, gear_names, weapon_keys, armor_keys):
    variants_es = es_magic["_variants"]
    norm = lambda s: re.sub(r"\s+", " ", s).strip()
    groups = {}
    for i in sorted(items, key=lambda i: i["name"]):
        groups.setdefault((norm(i["desc"])[:400], i["category"]["key"]), []).append(i)
    rows = []
    for v in groups.values():
        en = group_name(v)
        first = v[0]
        meta, desc = meta_en(v), desc_en(v)
        has_base = [i for i in v if i.get("weapon") or i.get("armor")]
        if len(v) > 1 and has_base:
            v = [i for i in v if i.get("weapon") or i.get("armor") or i["name"] != en]  # «Defender» suelto: la versión sin arma concreta
        d = {"key": re.sub(r"[^a-z0-9]+", "-", en.lower()).strip("-"), "name": es_magic[en], "nameEn": en,
             "type": MAGIC_TYPE[first["category"]["key"]], "rarity": rarity_range(i["rarity"]["key"] for i in v)}
        if first["requires_attunement"]:
            d["attunement"] = attunement_es(first.get("attunement_detail")) or True
        ch = charges(first["desc"])
        if ch: d["charges"] = ch
        if len(v) > 1:
            out = []
            for i in v:
                var = {"key": key_of(i), "rarity": RARITY[i["rarity"]["key"]]}
                b = re.search(r"\+(\d)\)?$", i["name"])
                if b: var["bonus"] = int(b.group(1))
                base = (i.get("weapon") or {}).get("key") or (i.get("armor") or {}).get("key")
                base = base and base[len("srd-2024_"):]
                if base in weapon_keys: var["weapon"] = base
                if base in armor_keys: var["armor"] = base
                paren = re.search(r"\(([^)+]+)\)$", i["name"])
                slay = re.match(r"Ammunition of (\w+) Slaying", i["name"])
                if base:
                    label = gear_names[base]
                elif paren:
                    label = variants_es.get(paren.group(1), paren.group(1))
                elif slay:
                    label = variants_es[slay.group(1)]
                else:
                    label = ""  # solo cambia el bono (Varita del mago de guerra +1, +2, +3)
                var["label"] = (label + (f" +{var['bonus']}" if "bonus" in var else "")).strip()
                w = num(i["weight"])
                if w: var["weight"] = w
                out.append(var)
            d["variants"] = out
        else:
            if first.get("weapon"): d["weapon"] = key_of(first["weapon"])
            if first.get("armor"): d["armor"] = key_of(first["armor"])
            w = num(first["weight"])
            if w: d["weight"] = w
        d["text"] = es_text.get(en)
        d["textEn"] = {"meta": meta, "text": md_item(desc)}
        if len(v) > 1: d["textEn"]["variants"] = {key_of(i): i["name"] for i in v}
        rows.append(d)
    missing = sorted(d["nameEn"] for d in rows if not d["text"])
    extra = sorted(set(es_text) - {d["nameEn"] for d in rows})
    if missing or extra:
        sys.exit(f"Objetos mágicos sin resumen: {missing}\nResúmenes sin objeto: {extra}")
    return sorted(rows, key=lambda d: d["name"])


if __name__ == "__main__":
    items, weapons, armor, magic_items = fetch("items"), fetch("weapons"), fetch("armor"), fetch("magicitems")
    weapons = {key_of(w): w for w in weapons}
    armor = {key_of(a): a for a in armor}
    es = json.load(open(os.path.join(HERE, "es-items.json")))
    es_magic = json.load(open(os.path.join(HERE, "es-magic.json")))
    rows, stats_w, stats_a = gear(items, weapons, armor, es)
    names = {r["key"]: r["name"] for r in rows}
    out = [
        "// Generado a partir del SRD 5.2 (Wizards of the Coast, CC-BY-4.0, vía Open5e). No editar a mano: ver scripts/srd/gen_items.py.",
        "import type { SrdGear } from \"../types/items\";",
        "",
        f"/** {len(rows)} objetos de equipo del SRD 5.2 (armas, armaduras, equipo de aventura, herramientas y paquetes), en español. */",
        "export const SRD_GEAR: SrdGear[] = [",
        *[f"  {js({k: v for k, v in r.items() if k != 'en'})}," for r in rows],
        "];",
        "",
    ]
    open(sys.argv[1], "w").write("\n".join(out))
    out = [
        "// Generado a partir del SRD 5.2 (Wizards of the Coast, CC-BY-4.0, vía Open5e): texto original en inglés.",
        "// No editar a mano: ver scripts/srd/gen_items.py. Se carga aparte, solo al cambiar el compendio a inglés.",
        "import type { SrdGearEn } from \"../types/items\";",
        "",
        f"/** Original en inglés de los {len(rows)} objetos de equipo del SRD 5.2, por clave. */",
        "export const GEAR_EN: Record<string, SrdGearEn> = {",
        *[f"  {js(r['key'])}: {js(r['en'])}," for r in rows],
        "};",
        "",
    ]
    open(sys.argv[4], "w").write("\n".join(out))
    print(len(rows), "objetos de equipo")
    es_text = {}
    for f in sorted(glob.glob(os.path.join(HERE, "es-magic-text-*.json"))):
        es_text.update(json.load(open(f, encoding="utf-8")))
    es_text.pop("_nota", None)
    mrows = magic(magic_items, es_magic, es_text, names, set(stats_w), set(stats_a))
    out = [
        "// Generado a partir del SRD 5.2 (Wizards of the Coast, CC-BY-4.0, vía Open5e). No editar a mano: ver scripts/srd/gen_items.py.",
        "// Se carga aparte, solo al abrir los objetos mágicos del compendio.",
        "import type { SrdMagicItem } from \"../types/items\";",
        "",
        f"/** {len(mrows)} objetos mágicos del SRD 5.2 (sus variantes agrupadas), con datos y resumen en español (traducción propia). */",
        "export const SRD_MAGIC_ITEMS: SrdMagicItem[] = [",
        *[f"  {js({k: v for k, v in r.items() if k != 'textEn'})}," for r in mrows],
        "];",
        "",
    ]
    open(sys.argv[2], "w").write("\n".join(out))
    out = [
        "// Generado a partir del SRD 5.2 (Wizards of the Coast, CC-BY-4.0, vía Open5e): texto original en inglés.",
        "// No editar a mano: ver scripts/srd/gen_items.py. Se carga aparte, solo al cambiar el compendio a inglés.",
        "",
        "import type { SrdMagicItemEn } from \"../types/items\";",
        "",
        f"/** Texto original en inglés de los {len(mrows)} objetos mágicos del SRD 5.2, por clave. */",
        "export const MAGIC_ITEMS_EN: Record<string, SrdMagicItemEn> = {",
        *[f"  {js(r['key'])}: {js(r['textEn'])}," for r in mrows],
        "};",
        "",
    ]
    open(sys.argv[3], "w").write("\n".join(out))
    print(len(mrows), "objetos mágicos;", sum(len(r.get("variants", [])) or 1 for r in mrows), "con variantes")
