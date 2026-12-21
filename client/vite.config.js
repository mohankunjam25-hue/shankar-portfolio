import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appMode = String(process.env.VITE_APP_MODE || 'both').trim().toLowerCase();

const entryFileMap = {
  public: path.resolve(__dirname, 'src/entries/PublicApp.jsx'),
  admin: path.resolve(__dirname, 'src/entries/AdminApp.jsx'),
  both: path.resolve(__dirname, 'src/entries/CombinedApp.jsx'),
};
const resolvedEntry = entryFileMap[appMode] || entryFileMap.both;

const modeHtmlPlugin = () => ({
  name: 'app-mode-html',
  transformIndexHtml(html) {
    if (appMode !== 'admin') return html;
    return html
      .replace(
        /<title>[\s\S]*?<\/title>/,
        '<title>Studio Console</title>\n    <meta name="robots" content="noindex, nofollow, noarchive" />'
      )
      .replace(
        /<meta\s+name="description"[\s\S]*?\/>/,
        '<meta name="description" content="Private workspace." />'
      )
      .replace(/<!-- Open Graph -->[\s\S]*?<!-- Twitter Card -->/, '<!-- Private -->')
      .replace(/<meta property="og:[\s\S]*?\/>/g, '')
      .replace(/<meta name="twitter:[\s\S]*?\/>/g, '');
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), modeHtmlPlugin()],
  resolve: {
    alias: {
      '@app-entry': resolvedEntry,
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router-dom') || id.includes('react-dom') || id.includes('/react/')) {
              return 'react-vendor';
            }
            if (id.includes('lucide-react')) {
              return 'icons';
            }
            if (id.includes('framer-motion')) {
              return 'motion';
            }
          }
          return undefined;
        },
      },
    },
  },
});
