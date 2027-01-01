import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(() => ({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': import.meta.dirname,
    },
  },
  build: {
    // Nowoczesne przeglądarki — bez zbędnych polyfilli; mniejszy i szybszy bundle.
    target: 'es2020',
    cssCodeSplit: true,
    sourcemap: false,
    chunkSizeWarningLimit: 300,
    rollupOptions: {
      output: {
        // Wszystkie assety z hashem w /assets/ → serwer nadaje im immutable (1 rok).
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
        manualChunks(id) {
          // jsPDF celowo poza chunkami współdzielonymi — ładowany dynamicznie
          // dopiero po kliknięciu "Pobierz PDF" (nie przy starcie strony).
          if (id.includes('jspdf')) return undefined;
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/scheduler/')
          ) {
            return 'react';
          }
          if (
            id.includes('node_modules/react-router') ||
            id.includes('node_modules/@remix-run/router')
          ) {
            return 'router';
          }
          // Duże biblioteki osobno — inaczej jeden vendor-chunk zjada cały zysk
          // z podziału (1,2 MB). Każda z nich zmienia się rzadko → osobny, długi cache.
          if (id.includes('node_modules/@supabase/')) return 'supabase';
          if (id.includes('node_modules/@google/genai') || id.includes('node_modules/@google/generative-ai')) return 'genai';
          if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) return 'motion';
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3')) return 'charts';
          if (id.includes('node_modules/lucide-react')) return 'icons';
          if (id.includes('node_modules/')) return 'vendor';
          return undefined;
        },
      },
    },
  },
  server: {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    hmr: process.env.DISABLE_HMR !== 'true',
  },
}));
