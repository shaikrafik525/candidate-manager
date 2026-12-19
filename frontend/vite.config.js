import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // same-origin in dev: the browser talks to Vite, Vite forwards /api to the Spring Boot app
    proxy: {
      '/api': {
        target: process.env.API_URL || 'http://localhost:8090',
        // the browser only talks to Vite, so drop the Origin header: the API then sees a plain same-origin call
        configure: (proxy) => proxy.on('proxyReq', (proxyRequest) => proxyRequest.removeHeader('origin')),
      },
    },
  },
  test: { environment: 'jsdom', setupFiles: './src/setupTests.js', globals: true, include: ['src/**/*.test.{js,jsx}'] },
});
