import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

function bnaDolarScraperPlugin(): Plugin {
  const handler = async (
    req: { url?: string },
    res: {
      statusCode: number;
      setHeader: (name: string, value: string) => void;
      end: (body: string) => void;
    },
    next: () => void
  ) => {
    if (!req.url || !req.url.startsWith('/api/dolar-bna')) {
      next();
      return;
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');

    // 1. Scraping directo del sitio web oficial del Banco de la Nación Argentina (https://www.bna.com.ar/Personas)
    try {
      const response = await fetch('https://www.bna.com.ar/Personas', {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml',
        },
      });

      if (response.ok) {
        const html = await response.text();
        const match = html.match(
          /Dolar\s+U\.?S\.?A[\s\S]*?<td[^>]*>\s*([\d.,]+)\s*<\/td>\s*<td[^>]*>\s*([\d.,]+)\s*<\/td>/i
        );
        if (match) {
          const parseAr = (val: string) => {
            const clean = val.trim();
            return clean.includes(',')
              ? Number(clean.replace(/\./g, '').replace(',', '.'))
              : Number(clean);
          };
          const compra = Math.round(parseAr(match[1]));
          const venta = Math.round(parseAr(match[2]));
          if (Number.isFinite(compra) && Number.isFinite(venta) && venta > 0) {
            res.statusCode = 200;
            res.end(
              JSON.stringify({
                moneda: 'USD',
                casa: 'oficial',
                compra,
                venta,
                source: 'bna-scraping',
                sourceLabel: 'Banco Nación (bna.com.ar)',
                fechaActualizacion: new Date().toISOString(),
              })
            );
            return;
          }
        }
      }
    } catch {
      // Fallback a DolarApi si bna.com.ar no responde
    }

    // 2. Fallback desde el servidor a DolarApi (Oficial BNA)
    try {
      const apiRes = await fetch('https://dolarapi.com/v1/dolares/oficial');
      if (apiRes.ok) {
        const data = (await apiRes.json()) as {
          compra?: number;
          venta?: number;
          fechaActualizacion?: string;
        };
        if (data && Number.isFinite(data.venta) && (data.venta ?? 0) > 0) {
          res.statusCode = 200;
          res.end(
            JSON.stringify({
              moneda: 'USD',
              casa: 'oficial',
              compra: Math.round(data.compra || data.venta! - 50),
              venta: Math.round(data.venta!),
              source: 'dolarapi',
              sourceLabel: 'Banco Nación (Oficial)',
              fechaActualizacion: data.fechaActualizacion || new Date().toISOString(),
            })
          );
          return;
        }
      }
    } catch {
      // ignore
    }

    res.statusCode = 502;
    res.end(JSON.stringify({ error: 'No se pudo conectar con Banco Nación' }));
  };

  return {
    name: 'mefisto-bna-dolar-scraper',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), bnaDolarScraperPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    open: false,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: ['e2e/**', 'node_modules/**'],
  },
});
