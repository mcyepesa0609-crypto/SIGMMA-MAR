import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Rutas relativas: funciona en local, en la raíz de un dominio y en GitHub Pages (/repositorio/)
  base: "./",
})
