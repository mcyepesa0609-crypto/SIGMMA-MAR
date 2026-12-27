import React, { useEffect, useMemo, useState } from "react";
import { useCasesStore } from "../store/useCasesStore.js";
import { cargarModelo, predecir } from "./motor.js";
import { ESCENARIOS, PREGUNTA, SIN_SUELO, TITULO, VALIDACION, avisosDeInsumos, decimal, etiqueta, respuestasDesdeInsumos } from "./datos.js";
import { ComparacionRutas, ResultadoRutaB } from "./ResultadoRutaB.jsx";
import "./rutaB.css";

const SIN_DATO = "Desconocido";

export default function RutaBPanel() {
  const { activeCase, activeCaseId, setCases } = useCasesStore();
  const [escenario, setEscenario] = useState(1);
  const [cargado, setCargado] = useState({ escenario: 0, modelo: null, error: false });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    cargarModelo(escenario)
      .then((modelo) => vigente && setCargado({ escenario, modelo, error: false }))
      .catch(() => vigente && setCargado({ escenario, modelo: null, error: true }));
    return () => {
      vigente = false;
    };
  }, [escenario, intento]);

  const modelo = cargado.escenario === escenario ? cargado.modelo : null;
  const propias = activeCase?.phase2?.routeBRespuestas;
  const deInsumos = useMemo(() => respuestasDesdeInsumos(activeCase), [activeCase]);
  const resultados = activeCase?.phase2?.routeB || {};

  // Prioridad: lo que la persona respondió aquí, lo que se deduce de los insumos y, si no hay nada, "no se conoce".
  const respuestas = useMemo(() => {
    if (!modelo) return {};
    return Object.fromEntries(
      modelo.preguntas.map((p, i) => {
        const opciones = modelo.categorias[i];
        const valor = [propias?.[p], deInsumos[p], SIN_DATO, opciones.length === 1 ? opciones[0] : ""].find((v) => opciones.includes(v));
        return [p, valor || ""];
      })
    );
  }, [modelo, propias, deInsumos]);

  if (!activeCase || !activeCaseId) return null;

  const guardar = (cambio) =>
    setCases((prev) => {
      const caso = prev[activeCaseId];
      return { ...prev, [activeCaseId]: { ...caso, phase2: { ...(caso?.phase2 || {}), ...cambio(caso?.phase2 || {}) } } };
    });

  const responder = (pregunta, valor) => guardar((f) => ({ routeBRespuestas: { ...(f.routeBRespuestas || {}), [pregunta]: valor } }));

  const faltan = modelo ? modelo.preguntas.filter((p) => !respuestas[p]) : [];
  const calcular = () => {
    const resultado = { escenario, respuestas, ...predecir(modelo, respuestas), fecha: new Date().toISOString() };
    guardar((f) => ({ routeB: { ...(f.routeB || {}), [escenario]: resultado } }));
  };

  const resultado = resultados[escenario];
  const vigente = resultado && modelo && modelo.preguntas.every((p) => resultado.respuestas[p] === respuestas[p]);
  const avisos = avisosDeInsumos(activeCase);
  const conocidas = modelo ? modelo.preguntas.filter((p) => respuestas[p] && respuestas[p] !== SIN_DATO).length : 0;

  return (
    <div className="rb-panel">
      <h3>Evaluar este caso con la Ruta B</h3>
      <p>
        Elige el escenario según la información que tengas. Las respuestas que se pueden deducir de los insumos ya vienen marcadas; revísalas,
        completa las demás y calcula.
      </p>

      <div className="rb-escenarios" role="group" aria-label="Escenario de información">
        {ESCENARIOS.map((e) => (
          <button key={e.id} type="button" aria-pressed={e.id === escenario} onClick={() => setEscenario(e.id)}>
            <strong>{e.nombre}</strong>
            <span>{e.texto}: {e.detalle}</span>
          </button>
        ))}
      </div>

      {cargado.error && cargado.escenario === escenario ? (
        <p className="rb-aviso">
          No se pudo cargar el modelo. Revisa la conexión. <button type="button" onClick={() => setIntento((n) => n + 1)}>Intentar de nuevo</button>
        </p>
      ) : null}
      {!modelo && !cargado.error ? <p>Cargando el modelo…</p> : null}

      {modelo ? (
        <>
          <div className="rb-preguntas">
            {modelo.preguntas.map((p, i) => {
              const unica = modelo.categorias[i].length === 1;
              const opciones = modelo.categorias[i].filter((o) => o !== SIN_DATO);
              return (
                <label key={p}>
                  <span>{TITULO[p] || p}</span>
                  <select value={respuestas[p]} disabled={unica} onChange={(ev) => responder(p, ev.target.value)}>
                    {!respuestas[p] ? <option value="">Selecciona una respuesta</option> : null}
                    {opciones.map((o) => <option key={o} value={o}>{o}</option>)}
                    {modelo.categorias[i].includes(SIN_DATO) ? <option value={SIN_DATO}>{etiqueta(SIN_DATO)}</option> : null}
                  </select>
                  {unica ? <small>Todos los casos de la base tienen esta respuesta, así que no influye en el resultado.</small> : null}
                </label>
              );
            })}
          </div>

          {avisos.map((a) => <p key={a} className="rb-aviso">{a}</p>)}

          <div className="rb-acciones">
            <button type="button" className="rb-calcular" disabled={faltan.length > 0} onClick={calcular}>
              Calcular con la Ruta B
            </button>
            <span>
              {faltan.length
                ? `Falta responder: ${faltan.map((p) => TITULO[p] || p).join(" ")}`
                : `${conocidas} de ${modelo.preguntas.length} respuestas con información.`}
            </span>
          </div>

          <div aria-live="polite">
            {resultado && !vigente ? <p className="rb-aviso">Cambiaste respuestas después del último cálculo. Vuelve a calcular para ver el resultado.</p> : null}
            {vigente ? (
              <>
                <ResultadoRutaB resultado={resultado} />
                <ComparacionRutas caso={activeCase} />
              </>
            ) : null}
          </div>

          <details className="rb-limites">
            <summary>Alcance y límites de la Ruta B</summary>
            <ul>
              <li>Recomienda uno de los tres grupos de técnicas, no una técnica específica. No reemplaza los estudios de campo ni el criterio profesional.</li>
              <li>Aprendió de 126 casos documentados, 42 de cada grupo. Es una base pequeña: con otros casos las cifras pueden cambiar.</li>
              <li>Cada caso de la base tiene una técnica asignada. Por eso el modelo siempre propone un grupo: indica a cuál se parece más el sitio, no si la recarga es viable.</li>
              <li>
                Validación cruzada anidada (árbol / bosque):{" "}
                {ESCENARIOS.map((e) => `${e.nombre.toLowerCase()}, ${decimal(VALIDACION[e.id].arbol)} % y ${decimal(VALIDACION[e.id].bosque)} %`).join("; ")}.
              </li>
              <li>
                En el escenario 3 pesa mucho la pregunta «{PREGUNTA.suelo}». En la base, los 42 casos de pozos responden «No». Sin esa pregunta la
                exactitud baja a {decimal(SIN_SUELO.arbol)} % en el árbol y a {decimal(SIN_SUELO.bosque)} % en el bosque.
              </li>
              <li>La base registra si un estudio existe o no se conoce; no tiene casos en los que la calidad del agua se haya reportado como «No cumple».</li>
            </ul>
          </details>
        </>
      ) : null}
    </div>
  );
}
