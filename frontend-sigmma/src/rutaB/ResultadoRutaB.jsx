import React from "react";
import { ESCENARIOS, GRUPOS, TITULO, VALIDACION, decimal, etiqueta, nivelDeConfianza, ordenRutaA, porcentaje, ramaArbol } from "./datos.js";

function Barras({ probabilidades, ganador }) {
  return (
    <div className="rb-barras" role="img" aria-label={GRUPOS.map((g, i) => `${g.id} ${porcentaje(probabilidades[i])}`).join(", ")}>
      {GRUPOS.map((g, i) => (
        <div key={g.id} className={i === ganador ? "rb-barra es-ganador" : "rb-barra"} title={`${g.nombre}: ${porcentaje(probabilidades[i])}`}>
          <span className="rb-barra-nombre"><strong>{g.id}</strong> {g.nombre}</span>
          <span className="rb-barra-pista"><span style={{ width: `${probabilidades[i] * 100}%` }} /></span>
          <span className="rb-barra-valor">{porcentaje(probabilidades[i])}</span>
        </div>
      ))}
    </div>
  );
}

// Resultado de un escenario: grupo recomendado, probabilidades, confianza y variables que más influyeron.
export function ResultadoRutaB({ resultado }) {
  const { escenario, bosque, arbol } = resultado;
  const grupo = GRUPOS[bosque.ganador];
  const probabilidad = bosque.probabilidades[bosque.ganador];
  const confianza = nivelDeConfianza(escenario, probabilidad);
  const coincide = arbol.ganador === bosque.ganador;
  const maximo = Math.max(...bosque.influencia.map((x) => Math.abs(x.aporte)), 0.001);
  return (
    <div className="rb-resultado">
      <div className="rb-resumen">
        <div>
          <div className="rb-rotulo">Grupo recomendado · {ESCENARIOS[escenario - 1].nombre}</div>
          <div className="rb-grupo">{grupo.id}. {grupo.nombre}</div>
          <div>Probabilidad de {porcentaje(probabilidad)} según el bosque aleatorio.</div>
        </div>
        <div>
          <div className="rb-rotulo">Confianza</div>
          <div className="rb-grupo">{confianza.nombre}</div>
          <div>Con una probabilidad como esta, el modelo acertó en {confianza.aciertos} de cada 100 casos de prueba.</div>
        </div>
      </div>

      <h4>Probabilidad de cada grupo</h4>
      <Barras probabilidades={bosque.probabilidades} ganador={bosque.ganador} />
      <p>
        {coincide
          ? `El árbol de decisión llega al mismo grupo: ${ramaArbol(arbol)}`
          : `El árbol de decisión no coincide y recomienda ${GRUPOS[arbol.ganador].id}, ${GRUPOS[arbol.ganador].nombre.toLowerCase()}: ${ramaArbol(arbol)} Cuando los dos modelos discrepan hay más error, así que conviene revisar los datos y contrastar con la Ruta A.`}
      </p>

      <h4>Variables que más influyeron</h4>
      <ol className="rb-influencia">
        {bosque.influencia.map((x) => (
          <li key={x.pregunta}>
            <span>
              {TITULO[x.pregunta] || x.pregunta} <strong>{etiqueta(x.respuesta)}</strong>
            </span>
            <span className="rb-aporte">
              <span className="rb-aporte-pista"><span className={x.aporte < 0 ? "resta" : ""} style={{ width: `${(Math.abs(x.aporte) / maximo) * 100}%` }} /></span>
              {x.aporte > 0 ? "a favor" : "en contra"}, {decimal(Math.abs(x.aporte) * 100)} puntos
            </span>
          </li>
        ))}
      </ol>
      <p className="rb-nota">
        Los puntos indican cuánto subió o bajó la probabilidad de {grupo.id} por cada respuesta en este caso. En general, el bosque aleatorio de este
        escenario acierta en {decimal(VALIDACION[escenario].bosque)} % de los casos y el árbol en {decimal(VALIDACION[escenario].arbol)} % (validación cruzada anidada, 126 casos).
      </p>
    </div>
  );
}

// Contraste entre el puntaje de la Ruta A y los escenarios calculados de la Ruta B.
export function ComparacionRutas({ caso }) {
  const rutaA = ordenRutaA(caso);
  const escenarios = Object.values(caso?.phase2?.routeB || {});
  if (!escenarios.length) return null;
  return (
    <div className="rb-comparacion">
      <h4>Comparación de las dos rutas</h4>
      <div className="rb-tabla">
        <table>
          <thead>
            <tr><th>Ruta</th>{GRUPOS.map((g) => <th key={g.id}>{g.id}</th>)}<th>Recomienda</th></tr>
          </thead>
          <tbody>
            {rutaA ? (
              <tr>
                <td>Ruta A, puntaje de 0 a 4</td>
                {GRUPOS.map((g) => <td key={g.id}>{decimal(rutaA.find((x) => x.id === g.id).puntaje, 2)}</td>)}
                <td><strong>{rutaA[0].puntaje === rutaA[1].puntaje ? "Empate" : rutaA[0].id}</strong></td>
              </tr>
            ) : (
              <tr><td>Ruta A</td><td colSpan={4}>Todavía no se ha calculado en este caso.</td></tr>
            )}
            {escenarios.map((r) => (
              <tr key={r.escenario}>
                <td>Ruta B, {ESCENARIOS[r.escenario - 1].nombre.toLowerCase()}</td>
                {r.bosque.probabilidades.map((p, i) => <td key={GRUPOS[i].id}>{porcentaje(p)}</td>)}
                <td><strong>{GRUPOS[r.bosque.ganador].id}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="rb-nota">
        Las cifras de las dos rutas no se pueden restar entre sí: la Ruta A da un puntaje de aptitud y la Ruta B una probabilidad.
        Lo que se compara es el grupo que cada una deja en primer lugar.
      </p>
    </div>
  );
}
