import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ command }) => ({
  plugins: [react(), ...(command === 'build' ? [viteSingleFile()] : [])],
  server: { port: 5180, strictPort: true },
  preview: { port: 5180, strictPort: true },
  build: { target: 'es2020', cssCodeSplit: false, assetsInlineLimit: 100000000 },
}));
