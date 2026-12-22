import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: true },
      '/health/gateway': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: () => '/actuator/health',
      },
      '/health/booking': {
        target: 'http://localhost:8081',
        changeOrigin: true,
        rewrite: () => '/actuator/health',
      },
      '/health/payment': {
        target: 'http://localhost:8082',
        changeOrigin: true,
        rewrite: () => '/actuator/health',
      },
      '/health/notification': {
        target: 'http://localhost:8083',
        changeOrigin: true,
        rewrite: () => '/actuator/health',
      },
    },
  },
});
