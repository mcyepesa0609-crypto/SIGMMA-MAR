import React, { useState } from "react";
import { TECH_GROUPS } from "../marTechniques";
import {
  ESCENARIOS, GRUPOS, TITULO, VALIDACION, completitud, decimal, etiqueta, nivelDeConfianza, ordenRutaA, porcentaje, ramaArbol, textoSensibilidad,
} from "./datos.js";
import "./rutaB.css";

const nombrePregunta = (p) => TITULO[p] || p;

export function Resumen({ resultado }) {
  const { escenario, bosque, respuestas } = resultado;
  const grupo = GRUPOS[bosque.ganador];
  const probabilidad = bosque.probabilidades[bosque.ganador];
  const confianza = nivelDeConfianza(escenario, probabilidad);
  const { conocidas, total, indice } = completitud(respuestas);
  return (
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
      <div>
        <div className="rb-rotulo">Información diligenciada</div>
        <div className="rb-grupo">{porcentaje(indice)}</div>
        <div>{conocidas} de {total} variables con respuesta conocida.</div>
      </div>
    </div>
  );
}

export function Probabilidades({ resultado }) {
  const { bosque, arbol } = resultado;
  const coincide = arbol.ganador === bosque.ganador;
  return (
    <>
      <div className="rb-barras" role="img" aria-label={GRUPOS.map((g, i) => `${g.id} ${porcentaje(bosque.probabilidades[i])}`).join(", ")}>
        {GRUPOS.map((g, i) => (
          <div key={g.id} className={i === bosque.ganador ? "rb-barra es-ganador" : "rb-barra"} title={`${g.nombre}: ${porcentaje(bosque.probabilidades[i])}`}>
            <span className="rb-barra-nombre"><strong>{g.id}</strong> {g.nombre}</span>
            <span className="rb-barra-pista"><span style={{ width: `${bosque.probabilidades[i] * 100}%` }} /></span>
            <span className="rb-barra-valor">{porcentaje(bosque.probabilidades[i])}</span>
          </div>
        ))}
      </div>
      <p>
        {coincide
          ? `El árbol de decisión llega al mismo grupo: ${ramaArbol(arbol)}`
          : `El árbol de decisión no coincide y recomienda ${GRUPOS[arbol.ganador].id}, ${GRUPOS[arbol.ganador].nombre.toLowerCase()}: ${ramaArbol(arbol)} Cuando los dos modelos discrepan hay más error, así que conviene revisar los datos y contrastar con la Ruta A.`}
      </p>
    </>
  );
}

export function Confianza({ resultado }) {
  const { escenario, bosque } = resultado;
  const { niveles, bosque: exactitud } = VALIDACION[escenario];
  const probabilidad = bosque.probabilidades[bosque.ganador];
  const actual = niveles.find((n) => probabilidad >= n.desde);
  return (
    <>
      <p>
        La confianza se lee en los casos de prueba: de los que obtuvieron una probabilidad parecida a la de este sitio, qué parte clasificó bien el modelo.
      </p>
      <div className="rb-tabla">
        <table>
          <thead><tr><th>Probabilidad del grupo recomendado</th><th>Aciertos</th><th>Confianza</th></tr></thead>
          <tbody>
            {niveles.map((n, i) => (
              <tr key={n.desde} className={n === actual ? "rb-fila-actual" : undefined}>
                <td>
                  {i === 0 ? `${n.desde * 100} % o más` : n.desde ? `Entre ${n.desde * 100} % y ${niveles[i - 1].desde * 100} %` : `Menos de ${niveles[i - 1].desde * 100} %`}
                  {n === actual ? <strong> (este caso: {porcentaje(probabilidad)})</strong> : null}
                </td>
                <td>{n.aciertos} de cada 100</td>
                <td>{nivelDeConfianza(escenario, n.desde).nombre}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="rb-nota">
        En general, el bosque aleatorio de este escenario acierta en {decimal(exactitud)} % de los casos (validación cruzada anidada, 126 casos).
      </p>
    </>
  );
}

export function Influencia({ resultado }) {
  const { bosque } = resultado;
  const maximo = Math.max(...bosque.influencia.map((x) => Math.abs(x.aporte)), 0.001);
  return (
    <>
      <ol className="rb-influencia">
        {bosque.influencia.map((x) => (
          <li key={x.pregunta}>
            <span>{nombrePregunta(x.pregunta)} <strong>{etiqueta(x.respuesta)}</strong></span>
            <span className="rb-aporte">
              <span className="rb-aporte-pista"><span className={x.aporte < 0 ? "resta" : ""} style={{ width: `${(Math.abs(x.aporte) / maximo) * 100}%` }} /></span>
              {x.aporte > 0 ? "a favor" : "en contra"}, {decimal(Math.abs(x.aporte) * 100)} puntos
            </span>
          </li>
        ))}
      </ol>
      <p className="rb-nota">
        Los puntos indican cuánto subió o bajó la probabilidad de {GRUPOS[bosque.ganador].id} por cada respuesta en este caso.
      </p>
    </>
  );
}

export function Camino({ resultado }) {
  const { camino } = resultado.arbol;
  if (!camino) return <p className="rb-aviso">Vuelve a calcular el caso en la Fase 2 para ver este detalle.</p>;
  return (
    <>
      <ol className="rb-camino">
        {camino.map((c, i) => (
          <li key={`${c.pregunta}${c.opcion}`}>
            <span className="rb-rotulo">Decisión {i + 1}</span>
            <span>{nombrePregunta(c.pregunta)}</span>
            <span>
              ¿Es «{etiqueta(c.opcion)}»? <strong>{c.cumple ? "Sí" : `No, es «${etiqueta(c.respuesta)}»`}</strong>
            </span>
            <span className="rb-nota">
              Casos de la base en esa rama: {GRUPOS.map((g, k) => `${g.id} ${decimal(c.probabilidades[k] * 100, 0)} %`).join(", ")}.
            </span>
          </li>
        ))}
        <li className="es-final">
          <span className="rb-rotulo">Resultado del árbol</span>
          <strong>{GRUPOS[resultado.arbol.ganador].id}. {GRUPOS[resultado.arbol.ganador].nombre}</strong>
        </li>
      </ol>
      <p className="rb-nota">El árbol es fácil de seguir, pero el bosque aleatorio es más estable. Por eso la recomendación se toma del bosque.</p>
    </>
  );
}

export function Sensibilidad({ resultado }) {
  const { sensibilidad, bosque } = resultado;
  if (!sensibilidad) return <p className="rb-aviso">Vuelve a calcular el caso en la Fase 2 para ver este detalle.</p>;
  const base = bosque.probabilidades[bosque.ganador];
  const { id } = GRUPOS[bosque.ganador];
  return (
    <>
      <p>
        Se cambia una respuesta a la vez, se deja igual el resto y se vuelve a calcular. Así se ve qué datos sostienen la recomendación.{" "}
        <strong>{textoSensibilidad(sensibilidad, id)}</strong>
      </p>
      {sensibilidad.length ? (
        <div className="rb-tabla">
          <table>
            <thead><tr><th>Variable</th><th>Respuesta actual</th><th>Si fuera</th><th>Probabilidad de {id}</th><th>Grupo recomendado</th></tr></thead>
            <tbody>
              {sensibilidad.map((c) => (
                <tr key={c.pregunta}>
                  <td>{nombrePregunta(c.pregunta)}</td>
                  <td>{etiqueta(c.respuesta)}</td>
                  <td>{c.opcion}</td>
                  <td>{porcentaje(base)} → {porcentaje(c.probabilidad)}</td>
                  <td>{c.cambia ? <strong>Cambia a {GRUPOS[c.ganador].id}</strong> : `Sigue ${id}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="rb-nota">Se muestran hasta ocho variables, primero las que cambian el resultado. De cada una se muestra la respuesta que más afecta a {id}.</p>
    </>
  );
}

export function Tecnicas({ resultado, icono }) {
  const grupo = TECH_GROUPS[resultado.bosque.ganador];
  return (
    <>
      <p>{grupo.short} La Ruta B recomienda el grupo; la técnica se elige después, con los estudios de detalle del sitio.</p>
      <div className="rb-tecnicas">
        {grupo.techniques.map((t) => (
          <div key={t.id}>
            {icono?.(t) ? <img src={icono(t)} alt="" loading="lazy" /> : null}
            <div>
              <strong>{t.id} {t.name}</strong>
              <p>{t.definition}</p>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

const SECCIONES = [
  ["Resumen y distribución de probabilidades", (r) => <><Resumen resultado={r} /><h4>Probabilidad de cada grupo</h4><Probabilidades resultado={r} /></>],
  ["Nivel de confianza", (r) => <Confianza resultado={r} />],
  ["Importancia de las variables", (r) => <Influencia resultado={r} />],
  ["Recorrido del árbol de decisión", (r) => <Camino resultado={r} />],
  ["Análisis de sensibilidad", (r) => <Sensibilidad resultado={r} />],
  ["Técnicas MAR del grupo recomendado", (r, icono) => <Tecnicas resultado={r} icono={icono} />],
];

// Tarjeta de la Ruta B en la Fase 3, con la misma forma que la de la Ruta A.
export function PanelResultadosB({ caso, icono }) {
  const resultados = Object.values(caso?.phase2?.routeB || {});
  const [seccion, setSeccion] = useState(0);
  const [elegido, setElegido] = useState(null);
  const resultado = resultados.find((r) => r.escenario === elegido) || resultados[resultados.length - 1];
  return (
    <div className="rb-ejecutada">
      <div className="rb-ejecutada-rotulo">{resultado ? "Ruta ejecutada" : "Ruta sin ejecutar"}</div>
      <div className="rb-ejecutada-titulo">Ruta B</div>
      {resultado ? (
        <>
          {resultados.length > 1 ? (
            <div className="rb-ejecutada-escenarios" role="group" aria-label="Escenario calculado">
              {resultados.map((r) => (
                <button key={r.escenario} type="button" aria-pressed={r === resultado} onClick={() => setElegido(r.escenario)}>
                  {ESCENARIOS[r.escenario - 1].nombre}
                </button>
              ))}
            </div>
          ) : null}
          <ul>
            {SECCIONES.map(([nombre], i) => (
              <li key={nombre}>
                <button type="button" aria-pressed={i === seccion} onClick={() => setSeccion(i)}>{nombre}</button>
              </li>
            ))}
          </ul>
          <div className="rb-panel">
            <h3>{SECCIONES[seccion][0]}</h3>
            {SECCIONES[seccion][1](resultado, icono)}
          </div>
        </>
      ) : (
        <p>Este caso todavía no se ha calculado con la Ruta B. Hazlo en Metodología, Fase 2, Ruta B.</p>
      )}
    </div>
  );
}

// Contraste entre el puntaje de la Ruta A y los escenarios calculados de la Ruta B.
export function ComparacionRutas({ caso }) {
  const rutaA = ordenRutaA(caso);
  const escenarios = Object.values(caso?.phase2?.routeB || {});
  if (!escenarios.length) return null;
  const empate = rutaA && rutaA[0].puntaje === rutaA[1].puntaje;
  const iguales = rutaA && !empate ? escenarios.filter((r) => GRUPOS[r.bosque.ganador].id === rutaA[0].id).length : 0;
  return (
    <div className="rb-comparacion">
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
                <td><strong>{empate ? "Empate" : rutaA[0].id}</strong></td>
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
      {rutaA && !empate ? (
        <p>
          {iguales === escenarios.length
            ? `Las dos rutas dejan en primer lugar a ${rutaA[0].id}, ${rutaA[0].nombre.toLowerCase()}. Llegar al mismo grupo por dos métodos distintos respalda la recomendación.`
            : "Las dos rutas no recomiendan siempre el mismo grupo. Revisa los datos que más influyen en cada una antes de decidir: la Ruta A refleja los pesos que asignaste y la Ruta B, los casos de la base."}
        </p>
      ) : null}
      <p className="rb-nota">
        Las cifras de las dos rutas no se pueden restar entre sí: la Ruta A da un puntaje de aptitud y la Ruta B una probabilidad.
        Lo que se compara es el grupo que cada una deja en primer lugar.
      </p>
    </div>
  );
}
