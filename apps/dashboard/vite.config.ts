import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiToken = process.env.AGENTTRACE_API_TOKEN;
const proxyHeaders = apiToken ? { Authorization: `Bearer ${apiToken}` } : {};

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/v1': {
        target: process.env.AGENTTRACE_API_URL ?? 'http://127.0.0.1:8080',
        changeOrigin: true,
        headers: proxyHeaders,
      },
    },
  },
});
