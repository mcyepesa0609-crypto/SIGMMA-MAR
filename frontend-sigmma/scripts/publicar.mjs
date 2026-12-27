// Copia la versión compilada (dist) a la raíz del repositorio, que es lo que muestra GitHub Pages.
import { cpSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const raiz = fileURLToPath(new URL("../../", import.meta.url));

rmSync(`${raiz}assets`, { recursive: true, force: true });
for (const nombre of ["index.html", "assets", "images", "casos", "vite.svg"]) {
  cpSync(`${dist}${nombre}`, `${raiz}${nombre}`, { recursive: true });
}
console.log("Listo: sube los cambios a GitHub para actualizar la página.");
