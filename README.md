# SIGMMA-MAR

Plataforma web para la selección de técnicas de recarga gestionada de acuíferos (MAR).

Página: https://mcyepesa0609-crypto.github.io/SIGMMA-MAR/

## Cómo está organizado

- `frontend-sigmma/`: código fuente. **Los cambios se hacen aquí.**
- `index.html`, `assets/` e `images/` (en la raíz): versión compilada, que es la que muestra GitHub Pages. No se edita a mano.

## Cómo actualizar la página

Dentro de `frontend-sigmma/`:

1. `npm install` (solo la primera vez)
2. `npm run dev` para ver los cambios en el computador
3. `npm run publicar` para compilar y copiar el resultado a la raíz
4. Subir los cambios a GitHub

## Ruta B

La Ruta B calcula en el navegador con los modelos de `frontend-sigmma/src/rutaB/modelos/`, entrenados con los 126 casos.

- Volver a entrenarlos: `python frontend-sigmma/scripts/modelos/exportar_modelos.py <carpeta con Casos_MAR_Escenario*.xlsx> frontend-sigmma/src/rutaB/modelos prueba.json` (scikit-learn 1.10.0, pandas, openpyxl).
- Comprobar que la página da lo mismo que scikit-learn: `node frontend-sigmma/scripts/modelos/probar_modelos.mjs prueba.json`.
- Las cifras de validación que muestra la página están en `frontend-sigmma/src/rutaB/datos.js`.

## Casos abiertos

- Los 126 casos de la literatura están en `frontend-sigmma/public/casos/literatura.json` (se genera con `scripts/modelos/exportar_casos.py`).
- Las propuestas llegan como *issues* de este repositorio. Para publicar una, revísala y ponle la etiqueta `caso-aprobado`. Para retirarla, quita la etiqueta.
