// Etapas de la Ruta B, según el capítulo metodológico de la tesis.
export const ROUTE_B_STAGES = [
  {
    title: "Etapa 1: Preparación de datos",
    highlights: [
      "Consolidación: 126 casos MAR documentados, 42 por grupo",
      "Limpieza: revisión de datos faltantes",
      "Codificación: One-Hot Encoding para variables categóricas",
    ],
    purpose: "Convertir los casos en un formato que los modelos puedan procesar",
    result: "Base de datos codificada con el grupo MAR de cada caso",
  },
  {
    title: "Etapa 2: Ingeniería de datos",
    highlights: [
      "Escenario 1: 6 variables básicas",
      "Escenario 2: 17 variables intermedias",
      "Escenario 3: 23 variables completas",
      "División estratificada: 80 % entrenamiento y 20 % prueba",
    ],
    purpose: "Evaluar cuánto influye la cantidad de información en la decisión",
    result: "Conjunto de variables para cada escenario",
  },
  {
    title: "Etapa 3: Entrenamiento de modelos",
    highlights: [
      "Árboles de decisión con profundidad controlada",
      "Bosques aleatorios (Random Forest)",
      "Ajuste de hiperparámetros con Grid Search y validación cruzada interna",
    ],
    purpose: "Aprender patrones de los casos históricos",
    result: "Modelos entrenados para cada escenario",
  },
  {
    title: "Etapa 4: Validación y evaluación",
    highlights: [
      "Exactitud de prueba sobre el 20 % de los casos reservado",
      "Validación cruzada estratificada de 5, 10 y 15 particiones",
      "Matrices de confusión por grupo MAR",
    ],
    purpose: "Medir el desempeño predictivo y su estabilidad",
    result: "Métricas por escenario y por modelo",
  },
  {
    title: "Etapa 5: Importancia de variables",
    highlights: ["Variables que más influyen en la predicción", "Análisis de sensibilidad: qué pasa si cambia una respuesta"],
    purpose: "Identificar qué condiciones pesan más en la decisión",
    result: "Orden de importancia de las variables",
  },
  {
    title: "Etapa 6: Comparación entre rutas",
    highlights: ["Contraste entre la Ruta A y la Ruta B sobre el mismo caso y escenario"],
    purpose: "Verificar si ambas rutas recomiendan el mismo grupo",
    result: "Grupo MAR recomendado por cada ruta",
  },
];
