import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base './' sorgt dafür, dass die App auch unter einer GitHub-Pages-Unteradresse
// (z. B. /schwarm/) ohne weitere Einstellung läuft.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1000 },
});
