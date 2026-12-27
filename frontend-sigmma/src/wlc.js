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

// Variables con respuestas que la escala de la tesis (Tabla 6) califica con 0: "no favorable, limitante crítico".
// Ese 0 cuenta en el promedio. "No evaluado", vacío o "no aplica" no cuentan, porque son falta de dato.
const CON_CERO_REAL = new Set(["V9", "V14", "V15", "V16", "V19", "V21", "V24", "V36", "V37"]);

export function esCeroReal(variable, grupo) {
  if (!variable || !CON_CERO_REAL.has(variable.id)) return false;
  if (variable.groupImpact?.[grupo] === 0 || /no aplica/i.test(variable.reason || "")) return false;
  const valores = (variable.inputs || []).map((i) => String(i?.value ?? "").trim()).filter((v) => v && !/^no[_ ]reportado$/i.test(v));
  if (!valores.length || valores.some((v) => /^no evaluad/i.test(v))) return false;
  return variable.id !== "V9" || valores.some((v) => /^muy alta/i.test(v));
}

// V33 queda aparte: que exista el pozo ya es un dato, aunque su estado no se haya evaluado.
const sinEvaluar = (variable) =>
  variable?.id !== "V33" && (variable?.inputs || []).some((i) => /^no evaluad/i.test(String(i?.value ?? "").trim()));

export const cuentaEnPromedio = (puntaje, variable, grupo, esManual = false) =>
  Number.isFinite(puntaje) && (esManual || (puntaje !== 0 ? !sinEvaluar(variable) : esCeroReal(variable, grupo)));

// Requisitos que el promedio puede ocultar y que se avisan aparte.
export function requisitosIncumplidos(caso) {
  const fuente = caso?.phase1?.modules?.fuente || caso?.fuente || {};
  const avisos = [];
  if (fuente.categoria_calidad_mar === "No apta") avisos.push("La calidad del agua de la fuente está registrada como «No apta».");
  if (fuente.cumple_norma_para_uso === "No") avisos.push("La fuente no cumple la norma para el uso previsto.");
  return avisos.length
    ? `Requisito incumplido. ${avisos.join(" ")} Resuélvelo antes de avanzar, aunque la idoneidad sea alta: el promedio con otras variables puede ocultarlo.`
    : "";
}
