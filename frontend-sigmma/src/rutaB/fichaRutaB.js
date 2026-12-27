// Fichas en PDF de la Ruta B y de la comparación entre rutas.
import { ESCENARIOS, GRUPOS, TITULO, VALIDACION, decimal, etiqueta, nivelDeConfianza, ordenRutaA, porcentaje, ramaArbol } from "./datos.js";

const AZUL = [11, 60, 93];
const TEXTO = [19, 42, 58];

export async function exportarFicha(caso, tipo) {
  const resultados = Object.values(caso?.phase2?.routeB || {});
  const rutaA = ordenRutaA(caso);
  if (!resultados.length) {
    alert("Este caso todavía no se ha calculado con la Ruta B. Ábrelo en Metodología, Fase 2, Ruta B, y calcula.");
    return;
  }
  if (tipo === "comparativa" && !rutaA) {
    alert("Para comparar falta calcular la Ruta A de este caso en Metodología, Fase 2.");
    return;
  }
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margen = 48;
  const ancho = doc.internal.pageSize.getWidth() - margen * 2;
  const alto = doc.internal.pageSize.getHeight();
  let y = 60;

  const espacio = (n) => {
    if (y + n > alto - 50) {
      doc.addPage();
      y = 56;
    }
  };
  const escribir = (texto, { tam = 10.5, negrita = false, color = TEXTO, despues = 6 } = {}) => {
    doc.setFont("helvetica", negrita ? "bold" : "normal");
    doc.setFontSize(tam);
    doc.setTextColor(...color);
    doc.splitTextToSize(texto, ancho).forEach((linea) => {
      espacio(tam * 1.4);
      doc.text(linea, margen, y);
      y += tam * 1.4;
    });
    y += despues;
  };
  const titulo = (texto) => {
    espacio(60);
    y += 8;
    escribir(texto, { tam: 13, negrita: true, color: AZUL });
  };
  const barras = (valores, maximo, formato, mayor) => {
    GRUPOS.forEach((g, i) => {
      espacio(20);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(...TEXTO);
      doc.text(`${g.id}. ${g.nombre}`, margen, y);
      doc.setFillColor(...(i === mayor ? [18, 114, 154] : [143, 176, 194]));
      doc.rect(margen + 235, y - 9, Math.max((valores[i] / maximo) * 190, 0.5), 11, "F");
      doc.text(formato(valores[i]), margen + 435, y);
      y += 19;
    });
    y += 4;
  };

  escribir("SIGMMA-MAR", { tam: 11, negrita: true, color: [18, 114, 154], despues: 10 });
  escribir(tipo === "comparativa" ? "Ficha comparativa: Ruta A y Ruta B" : "Ficha de la Ruta B", { tam: 19, negrita: true, color: AZUL });
  escribir(`Caso: ${caso.nombre || caso.id} (${caso.id})`, { despues: 0 });
  if (caso.ubicacion) escribir(`Ubicación: ${caso.ubicacion}`, { despues: 0 });
  escribir(`Fecha de la ficha: ${new Date().toLocaleDateString("es-CO", { dateStyle: "long" })}`);

  if (tipo === "comparativa") {
    titulo("Ruta A: proceso analítico jerárquico y combinación lineal ponderada");
    const puntajes = GRUPOS.map((g) => rutaA.find((x) => x.id === g.id).puntaje);
    const empate = rutaA[0].puntaje === rutaA[1].puntaje;
    barras(puntajes, 4, (v) => `${decimal(v, 2)} de 4`, empate ? -1 : puntajes.indexOf(rutaA[0].puntaje));
    escribir(empate ? "Los dos primeros grupos quedaron empatados." : `La Ruta A deja en primer lugar a ${rutaA[0].id}, ${rutaA[0].nombre.toLowerCase()}.`);
  }

  resultados.forEach((r) => {
    const g = r.bosque.ganador;
    const p = r.bosque.probabilidades[g];
    const confianza = nivelDeConfianza(r.escenario, p);
    const e = ESCENARIOS[r.escenario - 1];
    titulo(`Ruta B, ${e.nombre.toLowerCase()} (${e.detalle})`);
    escribir(`Grupo recomendado: ${GRUPOS[g].id}. ${GRUPOS[g].nombre}`, { negrita: true });
    barras(r.bosque.probabilidades, 1, porcentaje, g);
    escribir(`Confianza ${confianza.nombre.toLowerCase()}: con una probabilidad como esta, el modelo acertó en ${confianza.aciertos} de cada 100 casos de prueba.`);
    escribir(`El árbol de decisión recomienda ${GRUPOS[r.arbol.ganador].id}: ${ramaArbol(r.arbol)}`);
    if (tipo === "comparativa") {
      escribir(rutaA[0].id === GRUPOS[g].id ? "Coincide con la Ruta A." : `No coincide con la Ruta A, que deja en primer lugar a ${rutaA[0].id}.`);
    } else {
      escribir("Variables que más influyeron:", { negrita: true, despues: 2 });
      r.bosque.influencia.forEach((x) =>
        escribir(`${TITULO[x.pregunta] || x.pregunta} ${etiqueta(x.respuesta)}: ${decimal(Math.abs(x.aporte) * 100)} puntos ${x.aporte > 0 ? "a favor" : "en contra"}.`, { despues: 1 })
      );
      y += 8;
      escribir("Respuestas usadas:", { negrita: true, despues: 2 });
      Object.entries(r.respuestas).forEach(([pregunta, respuesta]) => escribir(`${TITULO[pregunta] || pregunta} ${etiqueta(respuesta)}.`, { tam: 9, despues: 0 }));
      y += 6;
    }
  });

  titulo("Alcance");
  escribir(
    `La Ruta B aprendió de 126 casos documentados (42 por grupo). Exactitud del bosque aleatorio en validación cruzada anidada: ${resultados
      .map((r) => `${ESCENARIOS[r.escenario - 1].nombre.toLowerCase()}, ${decimal(VALIDACION[r.escenario].bosque)} %`)
      .join("; ")}. Recomienda un grupo de técnicas, no confirma que la recarga sea viable y no reemplaza los estudios de campo.`
  );
  if (tipo === "comparativa") escribir("El puntaje de la Ruta A y la probabilidad de la Ruta B miden cosas distintas: se compara el grupo que queda en primer lugar, no las cifras.");

  doc.save(`SIGMMA-MAR_${caso.id}_${tipo === "comparativa" ? "comparativa" : "ruta-b"}.pdf`);
}
