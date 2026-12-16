import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiBaseUrl = env.VITE_API_URL || 'http://localhost:3000/api/v1';
  const apiOrigin = new URL(apiBaseUrl).origin;

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      host: true,
      proxy: {
        '/image-proxy': {
          target: apiOrigin,
          changeOrigin: true,
          secure: apiOrigin.startsWith('https://'),
          rewrite: (requestPath) =>
            requestPath.replace(/^\/image-proxy/, ''),
          configure: (proxy) => {
            proxy.on('proxyRes', (proxyRes) => {
              delete proxyRes.headers['cross-origin-resource-policy'];
            });
          },
        },
      },
    },
  };
});
