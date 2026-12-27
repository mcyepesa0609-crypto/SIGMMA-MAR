import React, { useEffect, useMemo, useRef, useState } from "react";
import { GRUPOS, ordenRutaA, porcentaje, resultadosRutaB, TITULO, etiqueta } from "./rutaB/datos.js";
import "./rutaB/rutaB.css";

// Los casos nuevos se proponen como "issues" del repositorio de GitHub. Se publican cuando quien
// administra el repositorio les pone la etiqueta ETIQUETA; al quitarla, dejan de mostrarse.
const REPOSITORIO = "mcyepesa0609-crypto/SIGMMA-MAR";
const ETIQUETA = "caso-aprobado";
const FORMATO = "sigmma-mar/caso";
const MODULOS = ["geologico", "hidraulico", "hidrologico", "hidrogeoquimico", "caracterizacion", "fuente", "volumen", "infraestructura", "comunidad", "relieve"];
const POR_PAGINA = 15;

const esObjeto = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const texto = (v) => (["string", "number"].includes(typeof v) ? String(v).slice(0, 2000) : "");
const soloTextos = (o) => (esObjeto(o) ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, texto(v)]).filter(([, v]) => v)) : {});

function descargar(nombre, contenido, tipo) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Lo que se hace público: nombre, ubicación, insumos y resultados. Nunca el usuario ni los mapas.
function casoPublico(caso) {
  const insumos = Object.fromEntries(MODULOS.map((m) => [m, soloTextos(caso[m])]).filter(([, v]) => Object.keys(v).length));
  const rutaA = ordenRutaA(caso);
  const rutaB = resultadosRutaB(caso).map((r) => ({
    escenario: r.escenario,
    probabilidades: r.bosque.probabilidades.map((p) => Number(p.toFixed(3))),
  }));
  return {
    formato: FORMATO,
    version: 1,
    nombre: texto(caso.nombre),
    ubicacion: texto(caso.ubicacion),
    insumos,
    respuestasRutaB: soloTextos(caso.phase2?.routeBRespuestas),
    ...(rutaA ? { rutaA: Object.fromEntries(rutaA.map((g) => [g.id, Number(g.puntaje.toFixed(3))])) } : {}),
    ...(rutaB.length ? { rutaB } : {}),
  };
}

// Revisa un caso que viene de un archivo o de GitHub antes de usarlo. Devuelve null si no tiene el formato.
function leerCaso(dato) {
  if (!esObjeto(dato) || dato.formato !== FORMATO || !esObjeto(dato.insumos)) return null;
  const numeros = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
  return {
    nombre: texto(dato.nombre) || "Caso sin nombre",
    ubicacion: texto(dato.ubicacion),
    insumos: Object.fromEntries(MODULOS.map((m) => [m, soloTextos(dato.insumos[m])])),
    respuestasRutaB: soloTextos(dato.respuestasRutaB),
    rutaA: esObjeto(dato.rutaA) && GRUPOS.every((g) => Number.isFinite(dato.rutaA[g.id])) ? dato.rutaA : null,
    rutaB: Array.isArray(dato.rutaB) ? dato.rutaB.filter((r) => esObjeto(r) && [1, 2, 3].includes(r.escenario) && numeros(r.probabilidades)) : [],
  };
}

function leerIssue(issue) {
  const bloque = /```json\s*([\s\S]*?)```/.exec(issue?.body || "");
  if (!bloque) return null;
  try {
    const caso = leerCaso(JSON.parse(bloque[1]));
    return caso && { ...caso, numero: issue.number };
  } catch {
    return null;
  }
}

function resumenResultados(caso) {
  const partes = [];
  if (caso.rutaA) {
    const orden = GRUPOS.map((g) => [g.id, caso.rutaA[g.id]]).sort((a, b) => b[1] - a[1]);
    partes.push(`Ruta A: ${orden[0][0]}`);
  }
  caso.rutaB.forEach((r) => {
    const p = Math.max(...r.probabilidades);
    partes.push(`Ruta B, escenario ${r.escenario}: ${GRUPOS[r.probabilidades.indexOf(p)].id} (${porcentaje(p)})`);
  });
  return partes.join(". ") || "Sin resultados";
}

const limpio = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function Articulo({ datos: [, , titulo, pais, referencia, pendiente] }) {
  const letras = (s) => limpio(s).replace(/[^a-z0-9]/g, "");
  const [, antes, enlace] = /^(.*?)(https?:\/\/\S+)?$/.exec(referencia);
  return (
    <div className="ca-articulo">
      <p><strong>Referencia:</strong> {antes}{enlace ? <a href={enlace} target="_blank" rel="noreferrer">{enlace}</a> : null}</p>
      {letras(referencia).includes(letras(titulo)) ? null : <p><strong>Título registrado en la base:</strong> {titulo}</p>}
      <p><strong>País:</strong> {pais}</p>
      {pendiente ? <p className="rb-aviso">En este caso falta confirmar {pendiente}.</p> : null}
    </div>
  );
}

function Literatura() {
  const [base, setBase] = useState(null);
  const [error, setError] = useState(false);
  const [buscar, setBuscar] = useState("");
  const [grupo, setGrupo] = useState("");
  const [pagina, setPagina] = useState(0);
  const [abierto, setAbierto] = useState(null);

  useEffect(() => {
    fetch("./casos/literatura.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then(setBase)
      .catch(() => setError(true));
  }, []);

  const filtrados = useMemo(() => {
    const q = limpio(buscar.trim());
    return (base?.casos || []).filter((c) => (!grupo || c[1] === grupo) && (!q || limpio([...c, ...base.articulos[c[0]]].join(" ")).includes(q)));
  }, [base, buscar, grupo]);

  if (error) return <p className="rb-aviso">No se pudo cargar la base de casos. Revisa la conexión y recarga la página.</p>;
  if (!base) return <p>Cargando los casos…</p>;

  const columna = (nombre) => base.preguntas.indexOf(nombre) + 3;
  const visibles = [
    ["Objetivo", columna("Objetivo")],
    ["Tipo de acuífero", columna("¿Cuál es el tipo de acuífero?")],
    ["Fuente de agua", columna("¿Cuál es la fuente de agua?")],
  ];
  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const bajarCSV = () => {
    const celda = (v) => `"${String(v).replaceAll('"', '""')}"`;
    const filas = [["ID", "Grupo MAR", "Técnica MAR", ...base.preguntas, "Autor", "Año", "Título del artículo", "País", "Referencia", "Por confirmar"], ...base.casos.map((c) => [...c, ...base.articulos[c[0]]])];
    descargar("casos_MAR_literatura.csv", `\ufeff${filas.map((f) => f.map(celda).join(";")).join("\n")}`, "text/csv;charset=utf-8");
  };

  return (
    <div className="rb-panel">
      <h3>Casos documentados en la literatura</h3>
      <p>
        {base.casos.length} casos reunidos en la revisión bibliográfica de la tesis. Son los mismos con los que aprendió la Ruta B. Cada
        uno indica el artículo o informe del que se tomó: ábrelo con «Ver» para consultar la referencia completa. Un mismo artículo puede aportar
        varios casos.
      </p>
      <div className="ca-filtros">
        <label>
          Buscar
          <input type="search" value={buscar} placeholder="Autor, país, técnica, clima…" onChange={(e) => { setBuscar(e.target.value); setPagina(0); }} />
        </label>
        <label>
          Grupo de técnicas
          <select value={grupo} onChange={(e) => { setGrupo(e.target.value); setPagina(0); }}>
            <option value="">Todos</option>
            {GRUPOS.map((g) => <option key={g.id} value={g.id}>{g.id}. {g.nombre}</option>)}
          </select>
        </label>
      </div>
      <div className="ca-acciones">
        <span>{filtrados.length === 1 ? "1 caso" : `${filtrados.length} casos`}</span>
        <button type="button" onClick={bajarCSV}>Descargar los {base.casos.length} casos para Excel (CSV)</button>
      </div>
      <div className="rb-tabla ca-tabla">
        <table>
          <thead><tr><th>N.º</th><th>Grupo</th><th>Técnica</th><th>Artículo</th>{visibles.map(([n]) => <th key={n}>{n}</th>)}<th><span className="ca-oculto">Detalle</span></th></tr></thead>
          <tbody>
            {filtrados.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA).map((c) => (
              <React.Fragment key={c[0]}>
                <tr>
                  <td>{c[0]}</td><td>{c[1]}</td><td>{c[2]}</td>
                  <td>{base.articulos[c[0]].slice(0, 2).join(", ")}</td>
                  {visibles.map(([n, i]) => <td key={n}>{etiqueta(c[i])}</td>)}
                  <td><button type="button" aria-expanded={abierto === c[0]} onClick={() => setAbierto(abierto === c[0] ? null : c[0])}>{abierto === c[0] ? "Cerrar" : "Ver"}</button></td>
                </tr>
                {abierto === c[0] ? (
                  <tr>
                    <td colSpan={8}>
                      <Articulo datos={base.articulos[c[0]]} />
                      <dl className="ca-ficha">
                        {base.preguntas.map((p, i) => <div key={p}><dt>{TITULO[p] || p}</dt><dd>{etiqueta(c[i + 3])}</dd></div>)}
                      </dl>
                    </td>
                  </tr>
                ) : null}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {!filtrados.length ? <p>Ningún caso coincide con la búsqueda.</p> : null}
      {paginas > 1 ? (
        <div className="ca-acciones">
          <button type="button" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>Anterior</button>
          <span>Página {pagina + 1} de {paginas}</span>
          <button type="button" disabled={pagina + 1 >= paginas} onClick={() => setPagina(pagina + 1)}>Siguiente</button>
        </div>
      ) : null}
    </div>
  );
}

function Referencias() {
  const [tecnicas, setTecnicas] = useState([]);

  useEffect(() => {
    fetch("./casos/referencias.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then(setTecnicas)
      .catch(() => {});
  }, []);

  if (!tecnicas.length) return null;
  const total = tecnicas.reduce((a, t) => a + t.casos, 0);
  return (
    <div className="rb-panel">
      <h3>Referencias de los casos</h3>
      <p>
        La revisión de la tesis (Tabla 2) reunió {total} casos exitosos de MAR. De ellos se tomaron 42 por grupo, 126 en total, para la Ruta B.
        Estas son las referencias de los {total} casos, organizadas por grupo y técnica.
      </p>
      {GRUPOS.map((g) => (
        <React.Fragment key={g.id}>
          <h4>{g.id}. {g.nombre}</h4>
          {tecnicas.filter((t) => t.grupo === g.id).map((t) => (
            <details key={t.tecnica} className="ca-referencias">
              <summary>{t.tecnica} ({t.casos === 1 ? "1 caso" : `${t.casos} casos`})</summary>
              <ul>
                {t.citas.map(([cita, casos, completa]) => (
                  <li key={cita}>
                    {completa || `${cita} (la tesis no trae la referencia completa)`}
                    {casos > 1 ? ` Aporta ${casos} casos.` : ""}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </React.Fragment>
      ))}
    </div>
  );
}

function Comunidad({ onAgregar }) {
  const [estado, setEstado] = useState({ casos: [], fase: "cargando" });

  useEffect(() => {
    fetch(`https://api.github.com/repos/${REPOSITORIO}/issues?labels=${ETIQUETA}&state=all&per_page=100`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((lista) => setEstado({ casos: lista.map(leerIssue).filter(Boolean), fase: "lista" }))
      .catch(() => setEstado({ casos: [], fase: "error" }));
  }, []);

  return (
    <div className="rb-panel">
      <h3>Casos compartidos por investigadores</h3>
      {estado.fase === "cargando" ? <p>Cargando los casos…</p> : null}
      {estado.fase === "error" ? <p className="rb-aviso">No se pudo consultar GitHub en este momento. Vuelve a intentarlo más tarde.</p> : null}
      {estado.fase === "lista" && !estado.casos.length ? <p>Todavía no hay casos compartidos. Puedes proponer el primero más abajo.</p> : null}
      {estado.casos.length ? (
        <div className="rb-tabla ca-tabla">
          <table>
            <thead><tr><th>Caso</th><th>Ubicación</th><th>Resultados</th><th>Acciones</th></tr></thead>
            <tbody>
              {estado.casos.map((c) => (
                <tr key={c.numero}>
                  <td>{c.nombre}</td>
                  <td>{c.ubicacion}</td>
                  <td>{resumenResultados(c)}</td>
                  <td>
                    <button type="button" onClick={() => onAgregar(c)}>Copiar a mis casos</button>{" "}
                    <a href={`https://github.com/${REPOSITORIO}/issues/${c.numero}`} target="_blank" rel="noreferrer">Ver en GitHub</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

function Compartir({ casos, onAgregar }) {
  const propios = Object.entries(casos || {}).filter(([id]) => id !== "nuevo");
  const [elegido, setElegido] = useState("");
  const [aviso, setAviso] = useState("");
  const archivo = useRef(null);
  const id = propios.some(([k]) => k === elegido) ? elegido : propios[0]?.[0] || "";

  const nombreArchivo = `SIGMMA-MAR_${id}.json`;
  const contenido = (sangria) => JSON.stringify(casoPublico(casos[id]), null, sangria);

  const proponer = () => {
    const caso = casos[id];
    const encabezado = "Propongo este caso para la sección Casos abiertos de SIGMMA-MAR.\n\nFuente de los datos (artículo, informe o entidad): \n\n";
    const enlace = (cuerpo) =>
      `https://github.com/${REPOSITORIO}/issues/new?title=${encodeURIComponent(`Caso: ${caso.nombre || id}`)}&body=${encodeURIComponent(cuerpo)}`;
    let url = enlace(`${encabezado}\`\`\`json\n${contenido()}\n\`\`\``);
    if (url.length > 7500) {
      // GitHub no acepta direcciones más largas: el contenido se pega desde el archivo descargado.
      descargar(nombreArchivo, contenido(2), "application/json");
      url = enlace(`${encabezado}\`\`\`json\nPega aquí el contenido del archivo ${nombreArchivo}, que se acaba de descargar.\n\`\`\``);
      setAviso(`El caso es extenso: se descargó ${nombreArchivo}. Ábrelo, copia su contenido y pégalo donde se indica en GitHub.`);
    } else {
      setAviso("Se abrió GitHub en otra pestaña con el caso listo. Completa la fuente de los datos y envíalo.");
    }
    window.open(url, "_blank", "noopener");
  };

  const importar = async (evento) => {
    const elegidoArchivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!elegidoArchivo) return;
    let caso = null;
    try {
      caso = leerCaso(JSON.parse(await elegidoArchivo.text()));
    } catch {
      caso = null;
    }
    if (caso) onAgregar(caso);
    else setAviso("Ese archivo no es un caso de SIGMMA-MAR. Usa uno descargado desde esta página.");
  };

  return (
    <div className="rb-panel">
      <h3>Compartir un caso propio</h3>
      <p>
        Tus casos se guardan solo en este navegador. Desde aquí puedes descargarlos, pasarlos a otro computador o proponerlos para que queden
        públicos. Una propuesta aparece en la lista después de que la administradora de SIGMMA-MAR la revise.
      </p>
      {propios.length ? (
        <>
          <div className="ca-filtros">
            <label>
              Caso
              <select value={id} onChange={(e) => { setElegido(e.target.value); setAviso(""); }}>
                {propios.map(([k, c]) => <option key={k} value={k}>{k}. {c.nombre}</option>)}
              </select>
            </label>
          </div>
          <p>
            Se incluyen el nombre, la ubicación, los insumos y los resultados. No se incluyen el campo Usuario ni los mapas. Para proponerlo
            necesitas una cuenta de GitHub, y tu nombre de usuario de GitHub quedará visible. Comparte solo información que se pueda publicar.
          </p>
        </>
      ) : <p>Todavía no tienes casos guardados. Crea uno en Metodología.</p>}
      <div className="ca-acciones">
        <button type="button" disabled={!id} onClick={proponer}>Proponer en GitHub</button>
        <button type="button" disabled={!id} onClick={() => descargar(nombreArchivo, contenido(2), "application/json")}>Descargar el caso</button>
        <button type="button" onClick={() => archivo.current.click()}>Abrir un caso desde un archivo</button>
        <input ref={archivo} type="file" accept=".json,application/json" hidden onChange={importar} />
      </div>
      {aviso ? <p className="rb-aviso" role="status">{aviso}</p> : null}
    </div>
  );
}

export default function CasosAbiertos({ casos, onAgregarCaso }) {
  return (
    <section>
      <h1 className="metodo-title">Casos abiertos</h1>
      <p className="intro-text">
        Repositorio de casos de recarga gestionada de acuíferos. Cualquier persona puede consultarlos y descargarlos, y proponer casos nuevos.
      </p>
      <Literatura />
      <Referencias />
      <Comunidad onAgregar={onAgregarCaso} />
      <Compartir casos={casos} onAgregar={onAgregarCaso} />
    </section>
  );
}
