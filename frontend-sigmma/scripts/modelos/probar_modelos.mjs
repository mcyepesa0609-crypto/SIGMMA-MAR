// Comprueba que la página calcula las mismas probabilidades que scikit-learn.
// Uso: node scripts/modelos/probar_modelos.mjs <archivo de prueba de exportar_modelos.py>
import { readFileSync } from "node:fs";
import { predecir } from "../../src/rutaB/motor.js";

const pruebas = JSON.parse(readFileSync(process.argv[2], "utf8"));
let fallas = 0;
for (const { escenario, perfiles, esperado } of pruebas) {
  const modelo = JSON.parse(readFileSync(new URL(`../../src/rutaB/modelos/escenario${escenario}.json`, import.meta.url), "utf8"));
  for (const nombre of ["arbol", "bosque"]) {
    let maxima = 0;
    let grupos = 0;
    perfiles.forEach((perfil, n) => {
      const respuestas = Object.fromEntries(modelo.preguntas.map((p, i) => [p, perfil[i]]));
      const p = predecir(modelo, respuestas)[nombre].probabilidades;
      const e = esperado[nombre][n];
      maxima = Math.max(maxima, ...p.map((v, g) => Math.abs(v - e[g])));
      const empate = [...e].sort((a, b) => b - a);
      if (empate[0] - empate[1] > 1e-4 && p.indexOf(Math.max(...p)) !== e.indexOf(Math.max(...e))) grupos += 1;
    });
    const bien = maxima < 1e-4 && grupos === 0;
    if (!bien) fallas += 1;
    console.log(`${bien ? "OK   " : "FALLA"} escenario ${escenario}, ${nombre}: ${perfiles.length} perfiles, diferencia máxima ${maxima.toExponential(1)}, grupos distintos ${grupos}`);
  }
}
process.exit(fallas ? 1 : 0);
