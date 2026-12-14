/**
 * Vercel Serverless Function (Node.js on Fluid Compute, zero external dependencies).
 * Obtiene en vivo la cotización del Dólar Oficial (Banco de la Nación Argentina)
 * con cadena de respaldo: bna.com.ar/Personas -> DolarApi -> Bluelytics.
 */

interface BnaPayload {
  moneda: 'USD';
  casa: 'oficial';
  compra: number;
  venta: number;
  source: 'bna-scraping' | 'dolarapi' | 'bluelytics';
  sourceLabel: string;
  fechaActualizacion: string;
}

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
};

function parseArgentineRate(raw: string): number {
  const clean = raw.trim().replace(/\s+/g, '');
  if (!clean) return NaN;
  return clean.includes(',')
    ? Number(clean.replace(/\./g, '').replace(',', '.'))
    : Number(clean);
}

async function scrapeBnaDirect(): Promise<BnaPayload | null> {
  try {
    const response = await fetch('https://www.bna.com.ar/Personas', {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(4500),
    });

    if (!response.ok) return null;

    const html = await response.text();
    const match = html.match(
      /Dolar\s+U\.?S\.?A[\s\S]*?<td[^>]*>\s*([\d.,]+)\s*<\/td>\s*<td[^>]*>\s*([\d.,]+)\s*<\/td>/i
    );
    if (!match) return null;

    const compra = Math.round(parseArgentineRate(match[1]));
    const venta = Math.round(parseArgentineRate(match[2]));
    if (!Number.isFinite(compra) || !Number.isFinite(venta) || compra <= 0 || venta <= 0) {
      return null;
    }

    return {
      moneda: 'USD',
      casa: 'oficial',
      compra,
      venta,
      source: 'bna-scraping',
      sourceLabel: 'Banco Nación (bna.com.ar)',
      fechaActualizacion: new Date().toISOString(),
    };
  } catch (err) {
    console.error('[api/dolar-bna] BNA direct scrape failed:', err);
    return null;
  }
}

async function fetchDolarApiFallback(): Promise<BnaPayload | null> {
  try {
    const res = await fetch('https://dolarapi.com/v1/dolares/oficial', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('application/json')) return null;

    const data = (await res.json()) as {
      compra?: number;
      venta?: number;
      fechaActualizacion?: string;
    };
    if (!data || !Number.isFinite(data.venta) || (data.venta ?? 0) <= 0) return null;

    const venta = Math.round(data.venta!);
    const compra = Math.round(data.compra && data.compra > 0 ? data.compra : Math.max(1, venta - 50));

    return {
      moneda: 'USD',
      casa: 'oficial',
      compra,
      venta,
      source: 'dolarapi',
      sourceLabel: 'Banco Nación (Oficial)',
      fechaActualizacion: data.fechaActualizacion || new Date().toISOString(),
    };
  } catch (err) {
    console.error('[api/dolar-bna] DolarApi fallback failed:', err);
    return null;
  }
}

async function fetchBluelyticsFallback(): Promise<BnaPayload | null> {
  try {
    const res = await fetch('https://api.bluelytics.com.ar/v2/latest', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('application/json')) return null;

    const data = (await res.json()) as {
      oficial?: { value_buy?: number; value_sell?: number };
      last_update?: string;
    };
    const sell = data?.oficial?.value_sell;
    if (!sell || !Number.isFinite(sell) || sell <= 0) return null;

    const venta = Math.round(sell);
    const buy = data.oficial?.value_buy;
    const compra = Math.round(buy && buy > 0 ? buy : Math.max(1, venta - 50));

    return {
      moneda: 'USD',
      casa: 'oficial',
      compra,
      venta,
      source: 'bluelytics',
      sourceLabel: 'Banco Nación (Oficial)',
      fechaActualizacion: data.last_update || new Date().toISOString(),
    };
  } catch (err) {
    console.error('[api/dolar-bna] Bluelytics fallback failed:', err);
    return null;
  }
}

export async function GET(_request: Request): Promise<Response> {
  const bnaQuote =
    (await scrapeBnaDirect()) ??
    (await fetchDolarApiFallback()) ??
    (await fetchBluelyticsFallback());

  if (bnaQuote) {
    return new Response(JSON.stringify(bnaQuote), {
      status: 200,
      headers: JSON_HEADERS,
    });
  }

  console.error('[api/dolar-bna] All upstream BNA dollar providers failed');
  return new Response(
    JSON.stringify({ error: 'No se pudo conectar con Banco Nación' }),
    {
      status: 502,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  );
}
