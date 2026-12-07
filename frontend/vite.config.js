import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base './' works seamlessly on both localhost and GitHub Pages under any repo name.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5173 },
});
