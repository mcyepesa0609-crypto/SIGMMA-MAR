// Textos, cifras de validación y relación entre los insumos de la Fase 1 y las preguntas de la Ruta B.
// Si se vuelven a entrenar los modelos, las cifras se actualizan aquí.

export const GRUPOS = [
  { id: "G1", nombre: "Intervención de corrientes superficiales" },
  { id: "G2", nombre: "Recarga mediante pozos y perforaciones" },
  { id: "G3", nombre: "Infiltración superficial" },
];

export const ESCENARIOS = [
  { id: 1, nombre: "Escenario 1", detalle: "6 variables", texto: "Información básica" },
  { id: 2, nombre: "Escenario 2", detalle: "17 variables", texto: "Información intermedia" },
  { id: 3, nombre: "Escenario 3", detalle: "23 variables", texto: "Información completa" },
];

// exactitud: validación cruzada anidada sobre los 126 casos (%).
// niveles: validación cruzada repetida (10 particiones, 5 repeticiones) del bosque aleatorio; % de aciertos
// entre los casos cuya probabilidad máxima quedó por encima de `desde`. De mayor a menor.
export const VALIDACION = {
  1: { arbol: 64.1, bosque: 67.3, niveles: [{ desde: 0.7, aciertos: 88 }, { desde: 0, aciertos: 60 }] },
  2: { arbol: 70.1, bosque: 70.8, niveles: [{ desde: 0.7, aciertos: 94 }, { desde: 0.5, aciertos: 80 }, { desde: 0, aciertos: 42 }] },
  3: { arbol: 67.6, bosque: 75.6, niveles: [{ desde: 0.5, aciertos: 93 }, { desde: 0, aciertos: 59 }] },
};
// Prueba sobre los 26 casos reservados (20 %). Matriz: filas = grupo real, columnas = grupo que dio el modelo (G1, G2, G3).
export const PRUEBA = {
  1: { arbol: { exactitud: 84.6, matriz: [[8, 1, 0], [2, 7, 0], [0, 1, 7]] }, bosque: { exactitud: 80.8, matriz: [[8, 1, 0], [2, 6, 1], [0, 1, 7]] } },
  2: { arbol: { exactitud: 69.2, matriz: [[8, 0, 1], [3, 3, 3], [1, 0, 7]] }, bosque: { exactitud: 73.1, matriz: [[7, 2, 0], [2, 5, 2], [1, 0, 7]] } },
  3: { arbol: { exactitud: 69.2, matriz: [[8, 0, 1], [3, 3, 3], [1, 0, 7]] }, bosque: { exactitud: 73.1, matriz: [[7, 2, 0], [2, 5, 2], [0, 1, 7]] } },
};

// Columnas binarias que resultan de codificar las respuestas (One-Hot Encoding).
export const COLUMNAS = { 1: 20, 2: 50, 3: 73 };

// Configuración de los modelos operativos, igual a la de scripts/modelos/exportar_modelos.py.
export const CONFIGURACION = [
  ["Número de árboles", { 1: ["1", "1000"], 2: ["1", "500"], 3: ["1", "200"] }],
  ["Profundidad máxima", { 1: ["8", "Sin límite"], 2: ["3", "4"], 3: ["5", "6"] }],
  ["Mínimo de casos para dividir una rama", { 1: ["10", "5"], 2: ["20", "20"], 3: ["20", "10"] }],
  ["Mínimo de casos en una hoja", { 1: ["1", "2"], 2: ["12", "10"], 3: ["5", "10"] }],
  ["Variables que compara en cada división", { 1: ["50 %", "log₂"], 2: ["70 %", "Raíz cuadrada"], 3: ["Todas", "log₂"] }],
  ["Medida para elegir la división", { 1: ["Entropía", "Gini"], 2: ["Gini", "Gini"], 3: ["Entropía", "Gini"] }],
];

// Escenario 3 si se incluye la composición del suelo. Solo sirve de comparación: esa respuesta a veces se dedujo
// de la técnica construida, así que los modelos de la página no la usan.
export const CON_SUELO = { arbol: 87.0, bosque: 89.7 };

export function nivelDeConfianza(escenario, probabilidad) {
  const { aciertos } = VALIDACION[escenario].niveles.find((n) => probabilidad >= n.desde);
  return { aciertos, nombre: aciertos >= 85 ? "Alta" : aciertos >= 65 ? "Media" : "Baja" };
}

const lleno = (v) => String(v ?? "").trim() !== "";
const tieneDatos = (o) => Object.values(o || {}).some(lleno);
const empieza = (v, opciones) => opciones.find((o) => String(v ?? "").startsWith(o)) || "";
const modulo = (c, id) => c?.phase1?.modules?.[id] || c?.[id] || {};
const siNo = (v) => (v === "Si" || v === "Sí" ? "Sí" : "");

export const PREGUNTA = {
  objetivo: "Objetivo",
  suelo: "¿La composición del suelo permite la infiltración del agua?",
  volumenMenor: "¿El volumen de agua a recargar es menor que la capacidad de almacenamiento del acuífero?",
  calidadRecarga: "¿La calidad del agua cumple con la normativa para recargar?",
  calidadUso: "¿La calidad del agua cumple con la normativa para el uso final?",
};

export const TITULO = {
  Objetivo: "¿Cuál es el objetivo de la recarga?",
};

export const etiqueta = (respuesta) => (respuesta === "Desconocido" ? "No se conoce o no se tiene" : respuesta);

// Respuestas que se pueden deducir de los insumos ya diligenciados. Lo que no se puede deducir queda sin llenar.
export function respuestasDesdeInsumos(caso) {
  const hidraulico = modulo(caso, "hidraulico");
  const caracterizacion = modulo(caso, "caracterizacion");
  const fuente = modulo(caso, "fuente");
  const volumen = modulo(caso, "volumen");
  const uso = modulo(caso, "comunidad").uso_final_del_agua;
  const relieve = modulo(caso, "relieve");
  const fuentes = { Subterránea: "Subterránea u otra fuente", Otra: "Subterránea u otra fuente" };
  const r = {
    "¿Cuál es el tipo de acuífero?": { Libre: "Libre", "Semiconfinado - confinado": "Semiconfinado-confinado" }[hidraulico.Tipo_unidad],
    "¿Cuál es la fuente de agua?": fuentes[fuente.tipo_de_fuente] || fuente.tipo_de_fuente,
    [PREGUNTA.calidadRecarga]: String(fuente.categoria_calidad_mar ?? "").startsWith("Apta") ? "Sí" : "",
    "¿Conoce el uso final de agua?": lleno(uso) ? "Sí" : "",
    "¿Cuál es el uso final del agua?": uso === "Mixto" ? "" : uso,
    [PREGUNTA.calidadUso]: siNo(fuente.cumple_norma_para_uso),
    "¿Existe o realizaron caracterización del acuífero?": tieneDatos(caracterizacion) ? "Sí" : "",
    "¿Existe o realizaron un modelo geológico?": tieneDatos(modulo(caso, "geologico")) ? "Sí" : "",
    "¿Existe o realizaron un modelo hidrológico?": tieneDatos(modulo(caso, "hidrologico")) ? "Sí" : "",
    "¿Existe o realizaron un modelo hidrogeoquímico?": tieneDatos(modulo(caso, "hidrogeoquimico")) ? "Sí" : "",
    "¿Cómo es la permeabilidad del acuífero?": empieza(hidraulico.permeabilidad || caracterizacion.permeabilidad, ["Muy alta", "Alta", "Media", "Baja"]),
    "¿Cómo es la porosidad del acuífero?": empieza(hidraulico.porosidad || caracterizacion.porosidad, ["Muy alta", "Alta", "Regular", "Mala"]),
    "¿Conoce la capacidad de almacenamiento del acuífero?": siNo(volumen.conoce_capacidad_almacenamiento),
    "¿Conoce el volumen de agua a recargar?": siNo(volumen.conoce_volumen_recarga),
    [PREGUNTA.volumenMenor]: siNo(volumen.volumen_menor_capacidad),
    "¿Qué relieve domina en la zona de estudio?": relieve.relieve_dominante === "No evaluado" ? "" : relieve.relieve_dominante,
    "¿Cuál es el clima que domina en la zona de estudio?": { "Á": "Árido o semiárido", C: "Cálido", H: "Húmedo-semihúmedo", T: "Tropical" }[String(relieve.Clima ?? "")[0]],
  };
  return Object.fromEntries(Object.entries(r).filter(([, v]) => lleno(v)));
}

// Condiciones del sitio que la base de casos no puede representar.
export function avisosDeInsumos(caso) {
  const fuente = modulo(caso, "fuente");
  const avisos = [];
  if (fuente.categoria_calidad_mar === "No apta" || ["No", "Parcial"].includes(fuente.cumple_norma_para_uso)) {
    avisos.push("En los insumos el agua no cumple, o cumple solo en parte, con la calidad requerida. Ningún caso de la base tiene esa condición, por lo que la Ruta B no la tiene en cuenta. Revisa este punto con la Ruta A.");
  }
  if (modulo(caso, "volumen").volumen_menor_capacidad === "No") {
    avisos.push("En los insumos el volumen a recargar supera la capacidad del acuífero. En todos los casos de la base ocurre lo contrario, por lo que la Ruta B no puede evaluar esa condición.");
  }
  return avisos;
}

// Resultados de la Ruta B guardados en el caso. Descarta los calculados con el modelo anterior, que usaba la
// composición del suelo.
export const resultadosRutaB = (caso) =>
  Object.values(caso?.phase2?.routeB || {}).filter((r) => !(PREGUNTA.suelo in (r.respuestas || {})));

// Resultado de la Ruta A guardado en el caso, ordenado de mayor a menor.
export function ordenRutaA(caso) {
  const totales = caso?.phase2?.wlcResults?.commitTotals;
  if (!totales) return null;
  const orden = GRUPOS.map((g) => ({ ...g, puntaje: Number(totales[g.id]) })).filter((g) => Number.isFinite(g.puntaje));
  if (orden.length < 3 || orden.every((g) => g.puntaje === 0)) return null;
  return orden.sort((a, b) => b.puntaje - a.puntaje);
}

export const SIN_DATO = "Desconocido";

export function completitud(respuestas) {
  const valores = Object.values(respuestas);
  const conocidas = valores.filter((v) => v && v !== SIN_DATO).length;
  return { conocidas, total: valores.length, indice: valores.length ? conocidas / valores.length : 0 };
}

// Qué tan estable es el resultado cuando cambia una sola respuesta.
export function textoSensibilidad(cambios, grupo) {
  const n = cambios.filter((c) => c.cambia).length;
  if (!n) return `Ningún cambio de una sola respuesta modifica el resultado: ${grupo} sigue en primer lugar en todas las pruebas.`;
  return n === 1
    ? `El grupo recomendado cambia si se modifica una de las respuestas. Conviene verificar bien ese dato.`
    : `El grupo recomendado cambia al modificar cualquiera de ${n} respuestas. Conviene verificar bien esos datos.`;
}

export const porcentaje = (v) => `${(v * 100).toFixed(1).replace(".", ",")}\u00a0%`;
export const decimal = (v, n = 1) => Number(v).toFixed(n).replace(".", ",");

// El porcentaje del árbol es la proporción de casos de su rama, no una medida de acierto.
export const ramaArbol = (arbol) =>
  `${decimal(arbol.probabilidades[arbol.ganador] * 100, 0)} % de los casos de la base que siguen la misma rama son de ${GRUPOS[arbol.ganador].id}.`;
