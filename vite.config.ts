import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  // 构建产物部署在 GitHub Pages 子路径 /san-su-xing-ji/ 下；本地开发仍用根路径
  base: command === 'build' ? '/san-su-xing-ji/' : '/',
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
  },
}));