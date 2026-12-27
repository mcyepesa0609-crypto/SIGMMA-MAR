# -*- coding: utf-8 -*-
"""
Entrena los modelos operativos de la Ruta B y los guarda en JSON para la página.

Uso:  python exportar_modelos.py <carpeta con Casos_MAR_Escenario*.xlsx> <carpeta de salida> [archivo de prueba]

Son los mismos modelos (hiperparámetros y semilla) de verificar_ruta_b.py, entrenados
con los 126 casos. El archivo de prueba guarda perfiles con las probabilidades de
scikit-learn, para comprobar que la página calcula lo mismo (probar_modelos.mjs).
Entorno: scikit-learn 1.10.0, pandas, openpyxl.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import OneHotEncoder
from sklearn.tree import DecisionTreeClassifier

SEMILLA = 42
GRUPOS = {"Intervención de corrientes superficiales": "G1",
          "Recarga mediante pozos y perforaciones": "G2",
          "Infiltración superficial": "G3"}
# Esta respuesta a veces se dedujo de la técnica construida, así que le daría al modelo una pista del grupo
# que debe recomendar. Los modelos se entrenan sin ella.
EXCLUIDA = "¿La composición del suelo permite la infiltración del agua?"
CRITICAS_E2 = ("permeab", "porosidad", "caracteriz", "modelo", "uso final",
               "tipo de ac", "fuente", "calidad")

# escenario: {modelo: (clasificador, copias, columnas críticas)}
MODELOS = {
    1: {"arbol": (DecisionTreeClassifier(random_state=SEMILLA, criterion="entropy", max_depth=8,
                                         min_samples_split=10, max_features=0.5), 0, None),
        "bosque": (RandomForestClassifier(random_state=SEMILLA, n_estimators=1000, max_features="log2",
                                          min_samples_split=5, min_samples_leaf=2), 2, None)},
    2: {"arbol": (DecisionTreeClassifier(random_state=SEMILLA, criterion="gini", max_depth=3,
                                         min_samples_split=20, min_samples_leaf=12, ccp_alpha=0.0005,
                                         max_features=0.7), 2, CRITICAS_E2),
        "bosque": (RandomForestClassifier(random_state=SEMILLA, n_estimators=500, max_features="sqrt",
                                          max_depth=4, min_samples_split=20, min_samples_leaf=10), 2, CRITICAS_E2)},
    3: {"arbol": (DecisionTreeClassifier(random_state=SEMILLA, criterion="entropy", max_depth=5,
                                         min_samples_split=20, min_samples_leaf=5, ccp_alpha=0.01,
                                         max_features=1.0, class_weight="balanced"), 0, None),
        "bosque": (RandomForestClassifier(random_state=SEMILLA, n_estimators=200, max_features="log2",
                                          max_depth=6, min_samples_split=10, min_samples_leaf=10,
                                          class_weight="balanced"), 0, None)},
}


def cargar(carpeta, escenario):
    datos = pd.read_excel(Path(carpeta) / f"Casos_MAR_Escenario{escenario}.xlsx")
    X = datos.iloc[:, 2:].astype(str)
    X.columns = [c.strip() for c in X.columns]
    X = X.apply(lambda s: s.str.strip().replace({"Si": "Sí", "SÍ": "Sí"}))
    return X, datos["Grupo_MAR"].str.strip()


def ponderar(X, copias, claves):
    cols = [c for c in X if claves is None or any(k in c for k in claves)]
    return pd.concat([X] + [X[cols].add_suffix(f"__w{i + 1}") for i in range(copias)], axis=1)


def exportar_arbol(t, rasgos, orden):
    """[pregunta, categoría, izquierda, derecha, p1, p2, p3] por nodo; pregunta -1 en las hojas."""
    nodos = []
    for i in range(t.node_count):
        p = t.value[i][0][orden]
        p = [round(float(v), 5) for v in p / p.sum()]
        if t.children_left[i] == -1:
            nodos.append([-1, 0, 0, 0] + p)
        else:
            q, c = rasgos[t.feature[i]]
            nodos.append([q, c, int(t.children_left[i]), int(t.children_right[i])] + p)
    return nodos


def main():
    carpeta, salida = sys.argv[1], Path(sys.argv[2])
    salida.mkdir(parents=True, exist_ok=True)
    azar, prueba = np.random.default_rng(SEMILLA), []
    for e, modelos in MODELOS.items():
        X, y = cargar(carpeta, e)
        X = X.drop(columns=EXCLUIDA, errors="ignore")
        preguntas = list(X.columns)
        categorias = [sorted(X[c].unique()) for c in preguntas]
        datos = {"escenario": e, "casos": len(X), "preguntas": preguntas, "categorias": categorias, "modelos": {}}
        # Los 126 casos, perfiles al azar y perfiles con respuestas que la base no tiene
        extra = pd.DataFrame([{c: azar.choice(cs) for c, cs in zip(preguntas, categorias)} for _ in range(150)])
        nuevo = extra.head(50).copy()
        for i in range(len(nuevo)):
            nuevo.iloc[i, azar.integers(len(preguntas))] = "Respuesta nueva"
        perfiles = pd.concat([X, extra, nuevo], ignore_index=True)
        # Casos de cada grupo con cada respuesta: datos["frecuencias"][pregunta][categoría] = [G1, G2, G3]
        datos["frecuencias"] = [[[int(((X[c] == v) & (y == g)).sum()) for g in GRUPOS] for v in cs]
                                for c, cs in zip(preguntas, categorias)]
        datos["importancia"], esperado = {}, {}
        for nombre, (clf, copias, claves) in modelos.items():
            Xp = ponderar(X, copias, claves)
            ohe = OneHotEncoder(handle_unknown="ignore", sparse_output=False)
            clf.fit(ohe.fit_transform(Xp), y)
            rasgos = [(preguntas.index(col.split("__w")[0]), categorias[preguntas.index(col.split("__w")[0])].index(cat))
                      for col, cats in zip(Xp.columns, ohe.categories_) for cat in cats]
            # Importancia de cada pregunta: suma de la que tienen sus categorías y sus copias (total 1)
            pesos = [0.0] * len(preguntas)
            for (q, _), v in zip(rasgos, clf.feature_importances_):
                pesos[q] += float(v)
            datos["importancia"][nombre] = [round(v, 4) for v in pesos]
            orden = [list(clf.classes_).index(g) for g in GRUPOS]
            arboles = clf.estimators_ if nombre == "bosque" else [clf]
            datos["modelos"][nombre] = [exportar_arbol(a.tree_, rasgos, orden) for a in arboles]
            esperado[nombre] = clf.predict_proba(ohe.transform(ponderar(perfiles, copias, claves)))[:, orden].round(6).tolist()
        texto = json.dumps(datos, ensure_ascii=False, separators=(",", ":"))
        (salida / f"escenario{e}.json").write_text(texto, encoding="utf-8")
        prueba.append({"escenario": e, "perfiles": perfiles.to_numpy().tolist(), "esperado": esperado})
        print(f"Escenario {e}: {len(preguntas)} preguntas, {len(texto) / 1024:.0f} KB")
    if len(sys.argv) > 3:
        Path(sys.argv[3]).write_text(json.dumps(prueba, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main()
