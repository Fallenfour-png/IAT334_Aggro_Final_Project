import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site from /<repo>/, so its production builds use that base.
// Vercel (which sets VERCEL=1 at build time) serves from the domain root.
export default defineConfig(({ command, mode }) => {
  const onVercel = !!loadEnv(mode, '.', '').VERCEL;
  return {
    base: command === 'build' && !onVercel ? '/IAT334_Aggro_Final_Project/' : '/',
    plugins: [react()],
  };
});
