import React, { useEffect, useId, useMemo, useState } from "react";
import { useCasesStore } from "../store/useCasesStore.js";
import { ROUTE_B_STAGES } from "../routeBStages.js";
import { cargarModelo, predecir, sensibilidad } from "./motor.js";
import {
  COLUMNAS, CONFIGURACION, CON_SUELO, ESCENARIOS, GRUPOS, PREGUNTA, PRUEBA, SIN_DATO, TITULO, VALIDACION,
  avisosDeInsumos, completitud, decimal, etiqueta, porcentaje, respuestasDesdeInsumos, resultadosRutaB,
} from "./datos.js";
import { CRITERIOS, GUIA, codigo } from "./guia.js";
import { Camino, ComparacionRutas, Confianza, Influencia, Probabilidades, Resumen, Sensibilidad, Tecnicas } from "./ResultadoRutaB.jsx";
import "./rutaB.css";

const MODELOS = [["arbol", "Árbol de decisión"], ["bosque", "Bosque aleatorio"]];

const irA = (n) => setTimeout(() => document.getElementById(`rb-etapa-${n}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);

function Etapa({ n, siguiente, bloqueo, children }) {
  return (
    <section id={`rb-etapa-${n}`} className={`rb-etapa rb-etapa-${n}`}>
      <div className="rb-etapa-insignia">Etapa {n}</div>
      <h3>{ROUTE_B_STAGES[n - 1].title.split(": ")[1]}</h3>
      {children}
      {siguiente ? (
        <div className="rb-acciones">
          <button type="button" className="rb-calcular" disabled={Boolean(bloqueo)} onClick={siguiente}>Continuar a la Etapa {n + 1}</button>
          {bloqueo ? <span>{bloqueo}</span> : null}
        </div>
      ) : null}
    </section>
  );
}

function Tabla({ titulo, encabezados, filas }) {
  return (
    <div className="rb-tabla">
      <div className="rb-tabla-titulo">{titulo}</div>
      <table>
        <thead><tr>{encabezados.map((e) => <th key={e}>{e}</th>)}</tr></thead>
        <tbody>{filas.map((f) => <tr key={f[0]}>{f.map((c, i) => <td key={encabezados[i]}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function Matriz({ titulo, datos }) {
  return (
    <div className="rb-tabla rb-matriz">
      <div className="rb-tabla-titulo">{titulo}: {decimal(datos.exactitud)} %</div>
      <table>
        <thead><tr><th>Grupo real</th>{GRUPOS.map((g) => <th key={g.id}>Modelo: {g.id}</th>)}</tr></thead>
        <tbody>
          {datos.matriz.map((fila, i) => (
            <tr key={GRUPOS[i].id}>
              <td>{GRUPOS[i].id}</td>
              {fila.map((v, j) => <td key={GRUPOS[j].id} className={i === j ? "es-acierto" : v ? "es-error" : undefined}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Tarjeta de una pregunta: respuesta, estado, de dónde salió el dato y guía con lo que muestra la base de casos.
function Pregunta({ pregunta, valor, origen, opciones, conteos, onResponder }) {
  const guia = GUIA[pregunta];
  const unica = opciones.length === 1;
  const estado = !valor ? "Falta" : valor === SIN_DATO ? "Sin información" : "Completo";
  const id = useId();
  return (
    <div className="rb-pregunta">
      <div className="rb-pregunta-cabeza">
        <span>{codigo(pregunta)}</span>
        <span className={`rb-estado es-${estado.split(" ")[0].toLowerCase()}`}>{estado}</span>
      </div>
      <label htmlFor={id}>{TITULO[pregunta] || pregunta}</label>
      <select id={id} value={valor} disabled={unica} onChange={(ev) => onResponder(ev.target.value)}>
        {!valor ? <option value="">Selecciona una respuesta</option> : null}
        {opciones.filter((o) => o !== SIN_DATO).map((o) => <option key={o} value={o}>{o}</option>)}
        {opciones.includes(SIN_DATO) ? <option value={SIN_DATO}>{etiqueta(SIN_DATO)}</option> : null}
      </select>
      <small>{unica ? "Todos los casos de la base tienen esta respuesta, así que no influye en el resultado." : origen}</small>
      <details>
        <summary>Guía de la variable</summary>
        <p>{guia.ayuda}</p>
        <p><strong>Insumo relacionado:</strong> {guia.insumo}.</p>
        <Tabla
          titulo="Casos de la base con cada respuesta"
          encabezados={["Respuesta", "G1", "G2", "G3"]}
          filas={opciones.map((o, i) => [etiqueta(o), ...conteos[i]])}
        />
      </details>
    </div>
  );
}

export default function RutaBPanel({ escenarioInicial = 1, onResultados, resultadosDisponibles, icono }) {
  const { activeCase, activeCaseId, setCases } = useCasesStore();
  const [escenario, setEscenario] = useState(escenarioInicial);
  const [cargado, setCargado] = useState({ escenario: 0, modelo: null, error: false });
  const [intento, setIntento] = useState(0);
  const [avance, setAvance] = useState(() => (resultadosRutaB(activeCase).length ? 6 : 1));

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
  const resultados = resultadosRutaB(activeCase);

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

  const origen = (p, i) => {
    if (propias?.[p] && modelo.categorias[i].includes(propias[p])) return "Respondida en esta ruta.";
    if (deInsumos[p] && modelo.categorias[i].includes(deInsumos[p])) return "Tomada de los insumos de la Fase 1.";
    return "No está en los insumos. Respóndela aquí si tienes el dato.";
  };

  const faltan = modelo ? modelo.preguntas.filter((p) => !respuestas[p]) : [];
  const calcular = () => {
    const resultado = {
      escenario,
      respuestas,
      ...predecir(modelo, respuestas),
      sensibilidad: sensibilidad(modelo, respuestas, SIN_DATO),
      fecha: new Date().toISOString(),
    };
    guardar((f) => ({ routeB: { ...(f.routeB || {}), [escenario]: resultado } }));
  };

  const resultado = resultados.find((r) => r.escenario === escenario);
  const vigente = Boolean(resultado && modelo && modelo.preguntas.every((p) => resultado.respuestas[p] === respuestas[p]));
  const visible = vigente ? avance : Math.min(avance, 3);
  const continuar = (n) => {
    setAvance(Math.max(avance, n));
    irA(n);
  };
  const avisos = avisosDeInsumos(activeCase);
  const { conocidas, total, indice } = completitud(respuestas);
  const nombreEscenario = ESCENARIOS[escenario - 1].nombre;
  const importancia = modelo
    ? modelo.preguntas.map((p, i) => ({ p, v: modelo.importancia.bosque[i] })).sort((a, b) => b.v - a.v).slice(0, 10)
    : [];
  const textoFalta = faltan.length ? `Falta responder: ${faltan.map((p) => TITULO[p] || p).join(" ")}` : "";

  return (
    <div className="rb-ruta">
      <nav className="rb-pasos" aria-label="Etapas de la Ruta B">
        {ROUTE_B_STAGES.map((e, i) => {
          const n = i + 1;
          return (
            <button key={e.title} type="button" className={`rb-etapa-${n}`} disabled={n > visible} onClick={() => irA(n)}>
              <strong>Etapa {n}</strong>
              <span>{e.title.split(": ")[1]}</span>
            </button>
          );
        })}
      </nav>

      <Etapa n={1} siguiente={visible < 2 ? () => continuar(2) : null}>
        <p>
          Antes de recomendar, los modelos necesitan ejemplos. Esta ruta parte de 126 casos de recarga gestionada documentados en la literatura,
          de los que se conoce el grupo de técnicas que se implementó. En esta etapa esos casos se dejan en un formato que los algoritmos pueden leer.
        </p>
        <h4>1.1 Consolidación y limpieza de la base de casos</h4>
        <p>
          Cada caso se describe con preguntas del esquema conceptual de decisión, las mismas que responderás para tu sitio. La base está
          balanceada, con 42 casos por grupo, para que el modelo no favorezca a ninguno. Cuando un estudio no reporta un dato, la respuesta se
          conserva como «{etiqueta(SIN_DATO)}» y el modelo la trata como una respuesta más. Los casos se pueden consultar en la sección Casos abiertos.
        </p>
        <Tabla
          titulo="Tabla B1. Datos usados en cada escenario de información"
          encabezados={["Escenario", "Casos", "Casos por grupo", "Variables", "Columnas después de codificar"]}
          filas={ESCENARIOS.map((e) => [e.nombre, "126", "42", e.detalle.split(" ")[0], COLUMNAS[e.id]])}
        />
        <h4>1.2 Codificación de las respuestas</h4>
        <p>
          Los algoritmos trabajan con números, no con textos. Por eso cada respuesta se convierte en columnas de unos y ceros (One-Hot Encoding):
          la columna de la respuesta elegida vale 1 y las demás valen 0. Así ninguna opción queda por encima de otra solo por el orden.
        </p>
        <Tabla
          titulo="Tabla B2. Ejemplo de codificación: tipo de acuífero"
          encabezados={["Respuesta", "Libre", "Semiconfinado-confinado", etiqueta(SIN_DATO)]}
          filas={[["Libre", 1, 0, 0], ["Semiconfinado-confinado", 0, 1, 0], [etiqueta(SIN_DATO), 0, 0, 1]]}
        />
      </Etapa>

      {visible >= 2 ? (
        <Etapa n={2} siguiente={visible < 3 ? () => continuar(3) : null} bloqueo={modelo ? textoFalta : "Cargando las variables…"}>
          <p>
            Aquí se define con cuánta información trabaja el modelo. Hay tres escenarios con cada vez más variables, y para cada uno se entrenaron
            modelos propios. Elige el que corresponda a los datos que tienes y responde sus preguntas.
          </p>
          <h4>2.1 Escenario de información</h4>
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
              <h4>2.2 Guía metodológica de diligenciamiento</h4>
              <p>
                Las respuestas que se pueden deducir de los insumos ya vienen marcadas. Revísalas y completa las demás. En esta ruta no asignas
                puntajes ni pesos: tu tarea es describir bien el sitio. Cada tarjeta trae una guía con el significado de la variable y el número de
                casos de la base que tiene cada respuesta.
              </p>
              <div className="rb-estados">
                <span><span className="rb-estado es-completo">Completo</span> La respuesta se conoce.</span>
                <span><span className="rb-estado es-sin">Sin información</span> No se conoce. El modelo la acepta, pero la recomendación pierde respaldo.</span>
                <span><span className="rb-estado es-falta">Falta</span> Hay que elegir una respuesta para poder calcular.</span>
              </div>
              {CRITERIOS.map((c) => {
                const suyas = modelo.preguntas.map((p, i) => ({ p, i })).filter(({ p }) => GUIA[p].criterio === c.id);
                return suyas.length ? (
                  <div key={c.id} className="rb-criterio">
                    <h5>{c.id}. {c.nombre}</h5>
                    <div className="rb-preguntas">
                      {suyas.map(({ p, i }) => (
                        <Pregunta
                          key={p}
                          pregunta={p}
                          valor={respuestas[p]}
                          origen={origen(p, i)}
                          opciones={modelo.categorias[i]}
                          conteos={modelo.frecuencias[i]}
                          onResponder={(v) => responder(p, v)}
                        />
                      ))}
                    </div>
                  </div>
                ) : null;
              })}
              {avisos.map((a) => <p key={a} className="rb-aviso">{a}</p>)}

              <h4>2.3 Índice de completitud</h4>
              <p>
                Tienes información en <strong>{conocidas} de {total} variables ({porcentaje(indice)})</strong>.{" "}
                {indice < 0.6 ? "Es poca información: si puedes, completa más datos o usa un escenario con menos variables." : "Entre más completo esté el caso, mejor respaldada queda la recomendación."}
              </p>
              <Tabla
                titulo={`Tabla B3. Información disponible por criterio, ${nombreEscenario.toLowerCase()}`}
                encabezados={["Criterio", "Con información", "Sin información"]}
                filas={CRITERIOS.map((c) => {
                  const suyas = modelo.preguntas.filter((p) => GUIA[p].criterio === c.id);
                  const si = suyas.filter((p) => respuestas[p] && respuestas[p] !== SIN_DATO).length;
                  return suyas.length ? [`${c.id}. ${c.nombre}`, `${si} de ${suyas.length}`, suyas.length - si] : null;
                }).filter(Boolean)}
              />
            </>
          ) : null}
        </Etapa>
      ) : null}

      {visible >= 3 && modelo ? (
        <Etapa n={3} siguiente={visible < 4 && vigente ? () => continuar(4) : null}>
          <p>
            En la Ruta A tú defines los pesos con la matriz pareada. Aquí los modelos ya aprendieron de los 126 casos qué combinaciones de respuestas
            corresponden a cada grupo. Se usan dos algoritmos que se complementan.
          </p>
          <h4>3.1 Los dos modelos</h4>
          <div className="rb-modelos">
            <div>
              <strong>Árbol de decisión</strong>
              <p>Hace una serie de preguntas de sí o no hasta llegar a un grupo. Es fácil de seguir paso a paso, pero un cambio pequeño en los datos puede llevarlo a otro resultado.</p>
            </div>
            <div>
              <strong>Bosque aleatorio</strong>
              <p>Reúne cientos de árboles, cada uno entrenado con una muestra distinta de los casos, y promedia sus respuestas. Es más estable, por eso la recomendación se toma de este modelo.</p>
            </div>
          </div>
          <Tabla
            titulo={`Tabla B4. Configuración de los modelos, ${nombreEscenario.toLowerCase()}`}
            encabezados={["Parámetro", "Árbol de decisión", "Bosque aleatorio"]}
            filas={CONFIGURACION.map(([nombre, v]) => [nombre, ...v[escenario]])}
          />
          <p className="rb-nota">Los valores se eligieron con una búsqueda sistemática (Grid Search) y validación cruzada interna.</p>

          <h4>3.2 Aplicar los modelos a este caso</h4>
          <div className="rb-acciones">
            <button type="button" className="rb-calcular" disabled={faltan.length > 0} onClick={calcular}>Calcular con la Ruta B</button>
            <span>{textoFalta || `${conocidas} de ${total} respuestas con información.`}</span>
          </div>
          <div aria-live="polite">
            {resultado && !vigente ? <p className="rb-aviso">Cambiaste respuestas después del último cálculo. Vuelve a calcular para ver el resultado.</p> : null}
            {vigente ? <div className="rb-resultado"><Resumen resultado={resultado} /></div> : null}
          </div>
          {vigente ? (
            <>
              <h4>3.3 Recorrido del árbol de decisión</h4>
              <p>Estas son las decisiones que tomó el árbol con tus respuestas, de la primera a la última.</p>
              <Camino resultado={resultado} />
            </>
          ) : null}
        </Etapa>
      ) : null}

      {visible >= 4 ? (
        <Etapa n={4} siguiente={visible < 5 ? () => continuar(5) : null}>
          <p>
            Esta etapa cumple el papel de la razón de consistencia (CR) en la Ruta A: dice cuánto se puede confiar en el resultado. Primero se muestra
            cómo se desempeñan los modelos en general y después la confianza para este caso.
          </p>
          <h4>4.1 Desempeño de los modelos</h4>
          <Tabla
            titulo="Tabla B5. Casos bien clasificados (%)"
            encabezados={["Escenario", "Árbol, prueba", "Bosque, prueba", "Árbol, validación cruzada", "Bosque, validación cruzada"]}
            filas={ESCENARIOS.map((e) => [
              e.nombre, decimal(PRUEBA[e.id].arbol.exactitud), decimal(PRUEBA[e.id].bosque.exactitud), decimal(VALIDACION[e.id].arbol), decimal(VALIDACION[e.id].bosque),
            ])}
          />
          <p className="rb-nota">
            Prueba: se entrena con 80 % de los casos y se evalúa con el 20 % reservado, que son 26. Validación cruzada anidada: se repite el ejercicio
            hasta evaluar los 126 casos, sin usarlos para elegir la configuración. Esta segunda cifra es la más prudente y la que conviene citar.
          </p>
          {escenario === 3 ? (
            <>
              <Tabla
                titulo="Tabla B6. Escenario 3 con y sin la composición del suelo (validación cruzada, %)"
                encabezados={["Variables", "Árbol", "Bosque"]}
                filas={[
                  ["23, sin la composición del suelo (usada aquí)", decimal(VALIDACION[3].arbol), decimal(VALIDACION[3].bosque)],
                  ["24, con la composición del suelo (solo comparación)", decimal(CON_SUELO.arbol), decimal(CON_SUELO.bosque)],
                ]}
              />
              <p>
                La pregunta «{PREGUNTA.suelo}» quedó fuera del modelo. En la base, los 42 casos de pozos responden «No», y en algunos casos la
                respuesta se dedujo de la técnica construida. Incluirla sube la exactitud, pero parte de esa mejora puede deberse a que anticipa el resultado.
              </p>
            </>
          ) : null}
          <h4>4.2 Matrices de confusión</h4>
          <p>Muestran en qué grupos se equivoca cada modelo con los 26 casos de prueba del {nombreEscenario.toLowerCase()}. En la diagonal están los aciertos.</p>
          <div className="rb-matrices">
            {MODELOS.map(([m, nombre]) => <Matriz key={m} titulo={nombre} datos={PRUEBA[escenario][m]} />)}
          </div>
          <h4>4.3 Probabilidad de cada grupo en este caso</h4>
          <Probabilidades resultado={resultado} />
          <h4>4.4 Nivel de confianza</h4>
          <Confianza resultado={resultado} />
        </Etapa>
      ) : null}

      {visible >= 5 ? (
        <Etapa n={5} siguiente={visible < 6 ? () => continuar(6) : null}>
          <p>
            Los modelos no reciben pesos de una persona, pero sí dan más importancia a unas variables que a otras. Esta etapa muestra cuáles pesan
            más en la base de casos, cuáles influyeron en tu sitio y qué tanto cambia el resultado si una respuesta fuera distinta.
          </p>
          <h4>5.1 Importancia general en el bosque aleatorio</h4>
          <div className="rb-barras rb-importancia">
            {importancia.map(({ p, v }) => (
              <div key={p} className="rb-barra">
                <span className="rb-barra-nombre">{TITULO[p] || p}</span>
                <span className="rb-barra-pista"><span style={{ width: `${(v / importancia[0].v) * 100}%` }} /></span>
                <span className="rb-barra-valor">{porcentaje(v)}</span>
              </div>
            ))}
          </div>
          <p className="rb-nota">
            Parte del aprendizaje del modelo que viene de cada variable en el {nombreEscenario.toLowerCase()}.{" "}
            {importancia.length < modelo.preguntas.length ? "Se muestran las diez principales. " : ""}La suma de todas es 100 %.
          </p>
          <h4>5.2 Variables que más influyeron en este caso</h4>
          <Influencia resultado={resultado} />
          <h4>5.3 Análisis de sensibilidad</h4>
          <Sensibilidad resultado={resultado} />
        </Etapa>
      ) : null}

      {visible >= 6 ? (
        <Etapa n={6}>
          <p>La última etapa contrasta el resultado con la Ruta A sobre el mismo caso y presenta las técnicas del grupo recomendado.</p>
          <h4>6.1 Resultado de las dos rutas</h4>
          <ComparacionRutas caso={activeCase} />
          <h4>6.2 Técnicas MAR del grupo recomendado</h4>
          <Tecnicas resultado={resultado} icono={icono} />
          <details className="rb-limites">
            <summary>Alcance y límites de la Ruta B</summary>
            <ul>
              <li>Recomienda uno de los tres grupos de técnicas, no una técnica específica. No reemplaza los estudios de campo ni el criterio profesional.</li>
              <li>Aprendió de 126 casos documentados, 42 de cada grupo. Es una base pequeña: con otros casos las cifras pueden cambiar.</li>
              <li>Cada caso de la base tiene una técnica asignada. Por eso el modelo siempre propone un grupo: indica a cuál se parece más el sitio, no si la recarga es viable.</li>
              <li>
                Los modelos no usan la pregunta «{PREGUNTA.suelo}», porque en algunos casos esa respuesta se dedujo de la técnica construida y le
                daría al modelo una pista del grupo que debe recomendar.
              </li>
              <li>La base registra si un estudio existe o no se conoce; no tiene casos en los que la calidad del agua se haya reportado como «No cumple».</li>
            </ul>
          </details>
          <div className="rb-acciones">
            <button type="button" className="rb-calcular" disabled={!resultadosDisponibles} onClick={onResultados}>Ir a la Fase 3: Resultados</button>
            <span>
              {resultadosDisponibles
                ? "Allí puedes exportar la ficha de la Ruta A, de la Ruta B o de ambas."
                : "La Fase 3 se habilita cuando el caso tiene los insumos mínimos de la Fase 1."}
            </span>
          </div>
        </Etapa>
      ) : null}
    </div>
  );
}
