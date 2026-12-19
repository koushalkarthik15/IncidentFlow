import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const { PORT = '3000' } = loadEnv(mode, '..', 'PORT');
  return {
    plugins: [react(), tailwind()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('/node_modules/zod/')) return 'validation';
            if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
          },
        },
      },
    },
    server: {
      host: '127.0.0.1',
      strictPort: true,
      proxy: { '/api': 'http://127.0.0.1:' + PORT },
    },
  };
});
