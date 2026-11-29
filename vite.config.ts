import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

function versionPlugin(): Plugin {
  return {
    name: 'version-json-generator',
    buildStart() {
      const buildId = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const payload = JSON.stringify(
        {
          buildId,
          builtAt: new Date().toISOString(),
        },
        null,
        2
      );

      const pubDir = path.resolve(process.cwd(), 'public');
      if (!fs.existsSync(pubDir)) {
        fs.mkdirSync(pubDir, { recursive: true });
      }
      fs.writeFileSync(path.join(pubDir, 'version.json'), payload, 'utf-8');
    },
    generateBundle() {
      const buildId = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify(
          {
            buildId,
            builtAt: new Date().toISOString(),
          },
          null,
          2
        ),
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), versionPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  server: {
    // Proxy /api calls from the Vite dev server to the Express backend.
    proxy: {
      '/api': {
        target: 'http://localhost:5050',
        changeOrigin: true,
      },
    },
  },
});
