import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, mkdirSync, existsSync } from 'fs';

// Simple manifest copy plugin
function manifestPlugin() {
  return {
    name: 'manifest-plugin',
    writeBundle() {
      const outDir = 'dist';
      if (!existsSync(outDir)) {
        mkdirSync(outDir, { recursive: true });
      }
      copyFileSync('public/manifest.json', `${outDir}/manifest.json`);
      
      // Copy icons if they exist
      const iconsDir = `${outDir}/icons`;
      if (!existsSync(iconsDir)) {
        mkdirSync(iconsDir, { recursive: true });
      }
      
      // Try to copy icons
      ['16', '48', '128'].forEach(size => {
        try {
          copyFileSync(`public/icons/icon${size}.png`, `${iconsDir}/icon${size}.png`);
        } catch (e) {
          console.warn(`Icon ${size} not found - you'll need to add it manually`);
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [
    react(),
    manifestPlugin(),
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'index.html'),
        content: resolve(__dirname, 'src/content/content-main.ts'),
        background: resolve(__dirname, 'src/background/service-worker.ts'),
      },
      output: {
        entryFileNames: (chunk) => {
          if (chunk.name === 'content') return 'content.js';
          if (chunk.name === 'background') return 'background.js';
          return 'assets/[name]-[hash].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
});
