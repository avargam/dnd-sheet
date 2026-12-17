"""Texto del SRD compartido por los generadores (gen.py, gen_items.py)."""
import re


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
