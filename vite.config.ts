import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Don't inherit the v1 site's PostCSS/Tailwind 3 config from the parent folder.
  css: { postcss: { plugins: [] } },
  server: { port: 5174 },
});
