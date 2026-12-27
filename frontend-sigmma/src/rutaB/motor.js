// Cálculo de la Ruta B en el navegador.
// Los modelos (JSON) se generan con scripts/modelos/exportar_modelos.py. Cada nodo es
// [pregunta, categoría, izquierda, derecha, p1, p2, p3]; pregunta -1 indica una hoja.

const CARGADORES = {
  1: () => import("./modelos/escenario1.json"),
  2: () => import("./modelos/escenario2.json"),
  3: () => import("./modelos/escenario3.json"),
};

export async function cargarModelo(escenario) {
  return (await CARGADORES[escenario]()).default;
}

// Recorre un árbol. Suma en `aportes` cuánto cambia la probabilidad de cada grupo en cada pregunta.
function recorrer(nodos, respuestas, aportes, peso) {
  let i = 0;
  while (nodos[i][0] !== -1) {
    const [pregunta, categoria, izquierda, derecha] = nodos[i];
    const siguiente = respuestas[pregunta] === categoria ? derecha : izquierda;
    for (let g = 0; g < 3; g += 1) {
      aportes[pregunta][g] += (nodos[siguiente][4 + g] - nodos[i][4 + g]) * peso;
    }
    i = siguiente;
  }
  return nodos[i].slice(4);
}

// `respuestas`: objeto { pregunta: respuesta }. Una respuesta que no existe en la base cuenta como
// "ninguna de las categorías", igual que en scikit-learn.
export function predecir(modelo, respuestas) {
  const codigos = modelo.preguntas.map((p, i) => modelo.categorias[i].indexOf(respuestas[p]));
  const salida = {};
  for (const nombre of ["bosque", "arbol"]) {
    const arboles = modelo.modelos[nombre];
    const aportes = modelo.preguntas.map(() => [0, 0, 0]);
    const p = [0, 0, 0];
    arboles.forEach((nodos) => {
      recorrer(nodos, codigos, aportes, 1 / arboles.length).forEach((v, g) => {
        p[g] += v / arboles.length;
      });
    });
    const ganador = p.indexOf(Math.max(...p));
    salida[nombre] = {
      probabilidades: p,
      ganador,
      influencia: modelo.preguntas
        .map((pregunta, i) => ({ pregunta, respuesta: respuestas[pregunta] ?? "", aporte: aportes[i][ganador] }))
        .filter((x) => Math.abs(x.aporte) >= 0.0005)
        .sort((a, b) => Math.abs(b.aporte) - Math.abs(a.aporte))
        .slice(0, 5),
    };
  }
  return salida;
}
