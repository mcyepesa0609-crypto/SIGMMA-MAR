# -*- coding: utf-8 -*-
"""
Convierte los 126 casos de la literatura en el archivo que lee la sección "Casos abiertos".

Uso: python exportar_casos.py <Casos_MAR_Escenario3.xlsx> <Casos_MAR.xlsx> <salida.json>

Las respuestas salen de los datos con los que se entrena la Ruta B; el nombre de la técnica,
de Casos_MAR.xlsx (los dos archivos comparten el ID).
"""
import json
import sys
from pathlib import Path

import pandas as pd

GRUPOS = {"Intervención de corrientes superficiales": "G1",
          "Recarga mediante pozos y perforaciones": "G2",
          "Infiltración superficial": "G3"}

casos = pd.read_excel(sys.argv[1])
tecnicas = pd.read_excel(sys.argv[2]).set_index("ID")["Técnica MAR"].str.strip()
preguntas = [c for c in casos.columns if c not in ("ID", "Grupo_MAR")]
filas = []
for _, f in casos.iterrows():
    respuestas = [{"Si": "Sí", "SÍ": "Sí"}.get(str(f[p]).strip(), str(f[p]).strip()) for p in preguntas]
    filas.append([int(f["ID"]), GRUPOS[f["Grupo_MAR"].strip()], tecnicas[f["ID"]]] + respuestas)
salida = {"preguntas": [p.strip() for p in preguntas], "casos": filas}
Path(sys.argv[3]).parent.mkdir(parents=True, exist_ok=True)
Path(sys.argv[3]).write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(filas), "casos")
