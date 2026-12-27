// Guía de cada pregunta de la Ruta B: criterio y variable del esquema conceptual a los que corresponde,
// insumo de la Fase 1 donde está el dato y qué se espera en la respuesta.

export const CRITERIOS = [
  { id: "C1", nombre: "Objetivo" },
  { id: "C2", nombre: "Condiciones hidrogeológicas" },
  { id: "C3", nombre: "Fuente y calidad del agua" },
  { id: "C4", nombre: "Viabilidad técnica" },
  { id: "C5", nombre: "Aspectos socioambientales" },
];

const modelo = (tema) => `Responde «Sí» si hay un ${tema} de la zona, propio o de un estudio previo.`;

export const GUIA = {
  "Objetivo": { criterio: "C1", variable: "V1", insumo: "Definición del proyecto", ayuda: "Es el propósito principal de la recarga. Si hay varios, elige el que justifica el proyecto." },
  "¿Existe o realizaron caracterización del acuífero?": { criterio: "C2", variable: "V2", insumo: "Caracterización del acuífero", ayuda: "Síntesis del sistema acuífero: extensión, espesores, límites, tipo de acuífero y parámetros hidráulicos representativos." },
  "¿Existe o realizaron un modelo geológico?": { criterio: "C2", variable: "V3", insumo: "Modelo geológico", ayuda: `${modelo("modelo geológico")} Muestra la distribución y el espesor de las unidades y las estructuras que las afectan.` },
  "¿Existe o realizaron un modelo hidrológico?": { criterio: "C2", variable: "V4", insumo: "Modelo hidrológico", ayuda: `${modelo("modelo o balance hidrológico")} Cuantifica precipitación, evapotranspiración, escorrentía e infiltración.` },
  "¿Existe o realizaron un modelo numérico?": { criterio: "C2", variable: "V5", insumo: "Modelo hidráulico", ayuda: `${modelo("modelo numérico de flujo")} Simula cómo se mueve y se almacena el agua subterránea.` },
  "¿Existe o realizaron un modelo hidrogeoquímico?": { criterio: "C2", variable: "V6", insumo: "Modelo hidrogeoquímico", ayuda: `${modelo("modelo hidrogeoquímico")} Describe el tipo de agua y los procesos químicos dominantes.` },
  "¿Cuál es la escala que define su acuífero?": { criterio: "C2", variable: "V7", insumo: "Caracterización del acuífero", ayuda: "Área del acuífero: muy pequeño hasta 100 km², pequeño entre 100 y 500 km², mediano entre 500 y 5000 km², y grande por encima de ese valor." },
  "¿Cuál es el tipo de acuífero?": { criterio: "C2", variable: "V8", insumo: "Modelo hidráulico", ayuda: "En un acuífero libre el agua puede entrar desde la superficie. En uno semiconfinado o confinado hay una capa poco permeable encima." },
  "¿Cómo es la permeabilidad del acuífero?": { criterio: "C2", variable: "V11", insumo: "Modelo hidráulico o caracterización del acuífero", ayuda: "Facilidad con la que el agua circula por el acuífero. Usa el valor representativo de los ensayos o de la literatura." },
  "¿Cómo es la porosidad del acuífero?": { criterio: "C2", variable: "V12", insumo: "Modelo hidráulico o caracterización del acuífero", ayuda: "Espacio disponible para almacenar agua: muy alta por encima de 50 %, alta entre 30 y 50 %, regular entre 10 y 30 %, y mala por debajo de 10 %." },
  "¿La composición del suelo permite la infiltración del agua?": { criterio: "C2", variable: "", insumo: "Volumen - capacidad (infiltración en la zona no saturada)", ayuda: "Indica si el agua puede pasar desde la superficie hasta el acuífero. Capas de arcilla o roca poco permeable suelen impedirlo." },
  "¿Cuál es la fuente de agua?": { criterio: "C3", variable: "V14", insumo: "Fuente de agua", ayuda: "Origen del agua que se usaría para recargar. Si hay varias fuentes, elige la que aporta el mayor volumen." },
  "¿Conoce la calidad del agua del acuífero?": { criterio: "C3", variable: "V17", insumo: "Modelo hidrogeoquímico", ayuda: "Responde «Sí» si hay análisis fisicoquímicos o microbiológicos del agua subterránea." },
  "¿La calidad del agua cumple con la normativa para recargar?": { criterio: "C3", variable: "V16", insumo: "Fuente de agua", ayuda: "Compara la calidad del agua de recarga con la norma aplicable. Cuenta también el agua que cumple después de un pretratamiento." },
  "¿Realizan estudio de la mezcla de agua?": { criterio: "C3", variable: "V18", insumo: "Modelo hidrogeoquímico", ayuda: "Evalúa las reacciones entre el agua de recarga y la del acuífero, como precipitación de minerales o colmatación." },
  "¿Realizan estudio post-mezcla o se evalúa hacerlo?": { criterio: "C3", variable: "V18", insumo: "Modelo hidrogeoquímico", ayuda: "Seguimiento de la calidad del agua después de la mezcla, ya realizado o previsto en el proyecto." },
  "¿La calidad del agua cumple con la normativa para el uso final?": { criterio: "C3", variable: "", insumo: "Fuente de agua", ayuda: "Compara la calidad del agua con la norma del uso que tendrá: doméstico, agrícola, industrial o ambiental." },
  "¿Conoce la capacidad de almacenamiento del acuífero?": { criterio: "C4", variable: "V19", insumo: "Volumen - capacidad", ayuda: "Volumen que el acuífero puede recibir sin impactos negativos, estimado con su geometría, niveles y parámetros." },
  "¿Conoce el volumen de agua a recargar?": { criterio: "C4", variable: "V20", insumo: "Volumen - capacidad", ayuda: "Volumen disponible en la fuente para la recarga, con su variación entre épocas secas y húmedas." },
  "¿El volumen de agua a recargar es menor que la capacidad de almacenamiento del acuífero?": { criterio: "C4", variable: "V21", insumo: "Volumen - capacidad", ayuda: "Compara los dos valores anteriores." },
  "¿Conoce el uso final de agua?": { criterio: "C5", variable: "V22", insumo: "Comunidad - Uso final", ayuda: "Responde «Sí» si el proyecto ya definió para qué se usará el agua recargada." },
  "¿Cuál es el uso final del agua?": { criterio: "C5", variable: "V23", insumo: "Comunidad - Uso final", ayuda: "Uso principal del agua. Si el uso es mixto, elige el que demanda el mayor volumen." },
  "¿Qué relieve domina en la zona de estudio?": { criterio: "C2", variable: "V24", insumo: "Relieve - clima", ayuda: "Forma del terreno que predomina. Condiciona la escorrentía, la infiltración y las obras posibles." },
  "¿Cuál es el clima que domina en la zona de estudio?": { criterio: "C2", variable: "V25", insumo: "Relieve - clima", ayuda: "Tipo de clima según la clasificación de Köppen que predomina en la zona." },
};

export const codigo = (pregunta) => [GUIA[pregunta]?.criterio, GUIA[pregunta]?.variable].filter(Boolean).join(" · ");
