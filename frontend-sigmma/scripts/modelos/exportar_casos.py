# -*- coding: utf-8 -*-
"""
Convierte los 126 casos de la literatura en el archivo que lee la sección "Casos abiertos".

Uso: python exportar_casos.py <Casos_MAR_Escenario3.xlsx> <enlace_126_casos.csv> <salida.json>

Las respuestas salen de los datos con los que se entrena la Ruta B; la técnica y el artículo de cada
caso, de enlace_126_casos.csv, que es la hoja "Casos_que_aplican" de la base de la autora después de
revisar títulos, nombres y referencias. Los dos archivos comparten el ID.
"""
import json
import sys
from pathlib import Path

import pandas as pd

GRUPOS = {"Intervención de corrientes superficiales": "G1",
          "Recarga mediante pozos y perforaciones": "G2",
          "Infiltración superficial": "G3"}

casos = pd.read_excel(sys.argv[1])
preguntas = [c for c in casos.columns if c not in ("ID", "Grupo_MAR")]
fuentes = pd.read_csv(sys.argv[2], encoding="utf-8-sig", keep_default_na=False).set_index("ID")
# Qué falta confirmar en cada caso marcado "por confirmar". Sin una entrada aquí, el script se detiene.
POR_CONFIRMAR = {3: "la referencia", 55: "el país", 97: "la referencia"}


def limpio(v):
    return " ".join(str(v).split())


filas, articulos = [], {}
for _, f in casos.iterrows():
    a = fuentes.loc[f["ID"]]
    respuestas = [{"Si": "Sí", "SÍ": "Sí"}.get(str(f[p]).strip(), str(f[p]).strip()) for p in preguntas]
    filas.append([int(f["ID"]), GRUPOS[f["Grupo_MAR"].strip()], limpio(a["tecnica"])] + respuestas)
    if a["grupo"] != GRUPOS[f["Grupo_MAR"].strip()]:
        sys.exit(f"El caso {f['ID']} tiene un grupo distinto en {sys.argv[2]}")
    pendiente = POR_CONFIRMAR[f["ID"]] if a["enlace"] != "seguro" else ""
    articulos[int(f["ID"])] = [limpio(a[c]) for c in ("autores", "año", "título", "país", "referencia")] + [pendiente]
salida = {"preguntas": [p.strip() for p in preguntas], "casos": filas, "articulos": articulos}
Path(sys.argv[3]).parent.mkdir(parents=True, exist_ok=True)
Path(sys.argv[3]).write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(filas), "casos")
