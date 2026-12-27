import React from "react";
import { CATALOG } from "./catalog/catalog.js";
import "./rutaB/rutaB.css";

const NOMBRES = {
  V14: { superficial: "Superficial", "escorrentia estacional": "Escorrentía estacional", "residual tratada": "Residual tratada", subterranea: "Subterránea", otra: "Otra" },
  V23: { domestico: "Doméstico", industrial: "Industrial", ambiental: "Ambiental", agricola: "Agrícola", mixto: "Mixto" },
  V24: { llanura: "Llanura", valle: "Valle", "colina o meseta": "Colina o meseta", montana: "Montaña" },
  V25: { "arido o semiarido seco": "Árido o semiárido (seco)", "calido seco": "Cálido (seco)", "humedo semihumedo templado": "Húmedo o semihúmedo (templado)", tropical: "Tropical" },
  V34: { urbano: "Urbano", rural: "Rural", mixto: "Mixto", na: "NA" },
  V35: { "beneficio directo": "Beneficio directo", "beneficio indirecto": "Beneficio indirecto", "potencial beneficiario": "Potencial beneficiario" },
};
const INTERPRETACION = ["No favorable", "Poco favorable", "Neutral", "Favorable", "Muy favorable"];

// Muestra los puntajes que usa el cálculo, leídos del catálogo, para que la guía siempre coincida con él.
export default function TablaPuntajes({ id }) {
  const mapa = CATALOG.routeA.variables.find((v) => v.id === id).scoring.mapByGroup;
  return (
    <div className="rb-tabla">
      <table>
        <thead>
          <tr>
            <th>Respuesta</th>
            <th>G1</th>
            <th>G2</th>
            <th>G3</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(NOMBRES[id]).map(([clave, nombre]) => (
            <tr key={clave}>
              <td>{nombre}</td>
              {["G1", "G2", "G3"].map((g) => (
                <td key={g} title={INTERPRETACION[mapa[clave][g]]}>{mapa[clave][g]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
