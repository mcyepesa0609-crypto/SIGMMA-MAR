"""Pasa la Tabla 2 de la tesis (casos por técnica y sus referencias) a public/casos/referencias.json.

Uso: python3 exportar_referencias.py tesis.docx enlace_126_casos.csv salida.json   (requiere python-docx)

Cinco citas de la Tabla 2 no están en la bibliografía de la tesis. Su referencia se toma del enlace de
casos, donde se confirmó el título con la base de la autora.
"""
import csv
import json
import re
import sys
import unicodedata

import docx

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
GRUPOS = {"Intervención": "G1", "Recarga": "G2", "Infiltración": "G3"}
# Cita de la Tabla 2: ID del caso que trae su referencia
RECUPERADAS = {"Philip, 2002": "42", "Homonnay, 2002": "38", "Anandan et al., 2010": "54", "Clark et al., 2015": "96", "Drewes et al., 2003": "93"}


def texto(e):
    return "".join(t.text or "" for t in e.iter(W + "t")).strip()


def limpio(s):
    s = unicodedata.normalize("NFD", s)
    return "".join(c for c in s if not unicodedata.combining(c)).lower().replace("’", "'")


def separar(celda):
    """Una cita por elemento: [autores, año, número de casos]."""
    celda = re.sub(r"(\d{4})\.\s*(?=[A-Z])", r"\1; ", celda.strip().rstrip("."))
    citas = []
    for parte in filter(None, (p.strip() for p in celda.split(";"))):
        doble = parte.endswith("(2)")
        autores = re.split(r",?\s*\d{4}", parte)[0]
        for anio in re.findall(r"\d{4}", parte):
            citas.append([autores, anio, 2 if doble else 1])
    return citas


def completa(autores, anio, bibliografia):
    """Referencia completa, solo si una y solo una coincide con autores y año."""
    nombres = [limpio(a).strip() for a in re.split(r"&|et al\.?", autores) if a.strip()]
    hay = [b for b in bibliografia if limpio(b).startswith(nombres[0]) and re.search(rf"\({anio}[a-z]?[,)]", b)]
    if "&" in autores:
        hay = [b for b in hay if nombres[1] in limpio(b).split("(")[0]]
    # "2022a" y "2022b" del mismo trabajo cuentan como una sola referencia
    distintas = {re.sub(r"\(\d{4}[a-z]?", "", limpio(b))[:200] for b in hay}
    return re.sub(r"\((\d{4})[a-z]\)", r"(\1)", hay[0]) if len(distintas) == 1 else ""


def main(origen, enlace, salida):
    with open(enlace, encoding="utf-8-sig", newline="") as f:
        por_id = {c["ID"]: c["referencia"] for c in csv.DictReader(f)}
    d = docx.Document(origen)
    parrafos = [texto(p) for p in d.element.body.iter(W + "p")]
    inicio = max(i for i, t in enumerate(parrafos) if t.upper() == "REFERENCIAS")
    bibliografia = [t for t in parrafos[inicio + 1 :] if t]
    tecnicas, grupo = [], "G1"
    for tr in list(d.tables[1]._tbl.iter(W + "tr"))[1:-1]:
        celdas = [texto(tc) for tc in tr.iter(W + "tc")]
        grupo = GRUPOS.get((celdas[0].split() or [""])[0], grupo)
        total, tecnica, citas = celdas[-3:]
        lista = [[f"{a}, {y}", n, completa(a, y, bibliografia) or por_id.get(RECUPERADAS.get(f"{a}, {y}"), "")] for a, y, n in separar(citas)]
        tecnicas.append({"grupo": grupo, "tecnica": tecnica, "casos": int(total), "citas": lista})
        print(grupo, tecnica, total, "suma", sum(c[1] for c in lista), "sin referencia completa:", [c[0] for c in lista if not c[2]])
    json.dump(tecnicas, open(salida, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main(*sys.argv[1:4])
