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

const codificar = (modelo, respuestas) => modelo.preguntas.map((p, i) => modelo.categorias[i].indexOf(respuestas[p]));

// Decisiones que toma el árbol con este caso, de la raíz a la hoja.
function caminoDelArbol(modelo, respuestas, codigos) {
  const nodos = modelo.modelos.arbol[0];
  const pasos = [];
  let i = 0;
  while (nodos[i][0] !== -1) {
    const [q, categoria, izquierda, derecha] = nodos[i];
    const cumple = codigos[q] === categoria;
    i = cumple ? derecha : izquierda;
    pasos.push({
      pregunta: modelo.preguntas[q],
      respuesta: respuestas[modelo.preguntas[q]] ?? "",
      opcion: modelo.categorias[q][categoria],
      cumple,
      probabilidades: nodos[i].slice(4),
    });
  }
  return pasos;
}

function promedio(arboles, codigos, aportes) {
  const p = [0, 0, 0];
  arboles.forEach((nodos) => {
    recorrer(nodos, codigos, aportes, 1 / arboles.length).forEach((v, g) => {
      p[g] += v / arboles.length;
    });
  });
  return p;
}

// `respuestas`: objeto { pregunta: respuesta }. Una respuesta que no existe en la base cuenta como
// "ninguna de las categorías", igual que en scikit-learn.
export function predecir(modelo, respuestas) {
  const codigos = codificar(modelo, respuestas);
  const salida = {};
  for (const nombre of ["bosque", "arbol"]) {
    const aportes = modelo.preguntas.map(() => [0, 0, 0]);
    const p = promedio(modelo.modelos[nombre], codigos, aportes);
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
  salida.arbol.camino = caminoDelArbol(modelo, respuestas, codigos);
  return salida;
}

// Análisis de sensibilidad: cambia una respuesta a la vez y vuelve a calcular el bosque. De cada pregunta
// conserva la opción que cambia el grupo recomendado o, si ninguna lo cambia, la que más baja su probabilidad.
export function sensibilidad(modelo, respuestas, sinDato) {
  const codigos = codificar(modelo, respuestas);
  const aportes = modelo.preguntas.map(() => [0, 0, 0]);
  const calcular = (c) => promedio(modelo.modelos.bosque, c, aportes);
  const base = calcular(codigos);
  const ganador = base.indexOf(Math.max(...base));
  return modelo.preguntas
    .map((pregunta, i) => {
      const pruebas = modelo.categorias[i]
        .map((opcion, k) => ({ opcion, k }))
        .filter(({ opcion, k }) => k !== codigos[i] && opcion !== sinDato)
        .map(({ opcion, k }) => {
          const p = calcular(codigos.map((c, j) => (j === i ? k : c)));
          const nuevo = p.indexOf(Math.max(...p));
          return { opcion, ganador: nuevo, cambia: nuevo !== ganador, probabilidad: p[ganador], probabilidades: p };
        })
        .sort((a, b) => b.cambia - a.cambia || a.probabilidad - b.probabilidad);
      return pruebas.length ? { pregunta, respuesta: respuestas[pregunta] ?? "", caida: base[ganador] - pruebas[0].probabilidad, ...pruebas[0] } : null;
    })
    .filter((x) => x && (x.cambia || x.caida >= 0.005))
    .sort((a, b) => b.cambia - a.cambia || b.caida - a.caida)
    .slice(0, 8);
}
