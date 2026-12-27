// Regla de la Ruta A cuando un criterio no tiene datos (la misma del artículo): el criterio sale del
// cálculo y su peso se reparte entre los demás en proporción a sus pesos.
// La idoneidad queda siempre en escala de 0 a 4.
const GRUPOS = ["g1", "g2", "g3"];

export function criterioEvaluado(fila) {
  if (!fila || fila.status === "Bloqueado") return false;
  return GRUPOS.some((g) => Number.isFinite(fila[g])) || fila.status === "Completo" || fila.status === "Parcial";
}

// `filas`: Map id -> { g1, g2, g3, status }. `pesos`: Map id -> peso AHP.
export function repartirPesos(pesos, filas) {
  const peso = (id) => Number(pesos.get(id)) || 0;
  const ids = [...pesos.keys()];
  const evaluados = ids.filter((id) => criterioEvaluado(filas.get(id)));
  const suma = evaluados.reduce((acc, id) => acc + peso(id), 0);
  return {
    pesos: new Map(ids.map((id) => [id, suma > 0 && evaluados.includes(id) ? peso(id) / suma : 0])),
    sinDatos: ids.filter((id) => !evaluados.includes(id)).map((id) => ({ id, peso: peso(id) })),
    hayResultado: suma > 0,
  };
}

export function textoSinDatos(sinDatos, nombre = (id) => id) {
  if (!sinDatos?.length) return "";
  const lista = sinDatos.map(({ id }) => `${id} (${nombre(id)})`);
  const nombres = lista.length > 1 ? `${lista.slice(0, -1).join(", ")} y ${lista.at(-1)}` : lista[0];
  const total = (sinDatos.reduce((acc, { peso }) => acc + peso, 0) * 100).toFixed(1).replace(".", ",");
  return lista.length > 1
    ? `Criterios sin evaluar por falta de información: ${nombres}. Representan el ${total} % del peso, que se repartió entre los demás criterios en proporción a sus pesos.`
    : `Criterio sin evaluar por falta de información: ${nombres}. Representa el ${total} % del peso, que se repartió entre los demás criterios en proporción a sus pesos.`;
}
