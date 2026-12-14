import {
  DEFAULT_USD_ARS_RATE,
  getStoredExchangeRate,
  setStoredExchangeRate,
} from '../lib/utils';

export interface BnaDollarQuote {
  compra: number;
  venta: number;
  fechaActualizacion: string;
  source: 'bna-scraping' | 'dolarapi' | 'bluelytics' | 'cache' | 'manual';
  sourceLabel: string;
}

const BNA_QUOTE_STORAGE_KEY = 'mefisto_crm_bna_quote';

/**
 * Parsea un número en formato argentino ("1.480,00" o "1480,00" o "1480.00") a float.
 */
export type BimonetaryCurrency = 'USD' | 'ARS';

/**
 * Convierte un monto entre USD y ARS usando la cotización Venta del Dólar BNA.
 * Mantiene redondeo limpio: enteros en ARS y hasta 2 decimales en USD (enteros si es exacto).
 */
export function convertBimonetaryPrice(
  amount: number,
  from: BimonetaryCurrency,
  to: BimonetaryCurrency,
  bnaSellRate: number
): number {
  const safeAmount = Number.isFinite(amount) && amount >= 0 ? amount : 0;
  if (from === to) return safeAmount;
  const safeRate = Number.isFinite(bnaSellRate) && bnaSellRate > 0 ? bnaSellRate : DEFAULT_USD_ARS_RATE;
  if (from === 'USD' && to === 'ARS') {
    return Math.round(safeAmount * safeRate);
  }
  // ARS -> USD
  const rawUsd = safeAmount / safeRate;
  return rawUsd >= 100 ? Math.round(rawUsd) : Math.round(rawUsd * 100) / 100;
}

/**
 * Genera un número de presupuesto determinístico no nulo (ej. P-2026-4821) a partir del ID del negocio.
 * Nunca devuelve P-0000 aunque el ID no contenga dígitos.
 */
export function generateDeterministicQuoteNumber(
  dealId: string,
  year: number = new Date().getFullYear()
): string {
  let hash = 5381;
  for (let i = 0; i < dealId.length; i += 1) {
    hash = ((hash << 5) + hash + dealId.charCodeAt(i)) >>> 0;
  }
  const sequence = (hash % 8999) + 1001; // Rango garantizado 1001..9999
  return `P-${year}-${sequence}`;
}

export function parseArgentineRateNumber(raw: string): number {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return NaN;
  // Si tiene coma como separador decimal (ej. "1.480,00" o "1480,00")
  if (cleaned.includes(',')) {
    const normalized = cleaned.replace(/\./g, '').replace(',', '.');
    return Number(normalized);
  }
  return Number(cleaned);
}

/**
 * Extrae la cotización del Dólar U.S.A (Billetes) directamente del HTML oficial
 * de https://www.bna.com.ar/Personas
 */
export function parseBnaHtml(html: string): { compra: number; venta: number; fecha?: string } | null {
  if (!html || typeof html !== 'string') return null;

  const dateMatch = html.match(/class=["']date["'][^>]*>([^<]+)</i);
  const match = html.match(
    /Dolar\s+U\.?S\.?A[\s\S]*?<td[^>]*>\s*([\d.,]+)\s*<\/td>\s*<td[^>]*>\s*([\d.,]+)\s*<\/td>/i
  );

  if (!match) return null;

  const compra = parseArgentineRateNumber(match[1]);
  const venta = parseArgentineRateNumber(match[2]);

  if (!Number.isFinite(compra) || !Number.isFinite(venta) || compra <= 0 || venta <= 0) {
    return null;
  }

  return {
    compra: Math.round(compra),
    venta: Math.round(venta),
    fecha: dateMatch?.[1]?.trim(),
  };
}

export function getCachedBnaQuote(): BnaDollarQuote {
  const currentRate = getStoredExchangeRate();
  if (typeof window === 'undefined') {
    return {
      compra: currentRate - 50,
      venta: currentRate,
      fechaActualizacion: new Date().toISOString(),
      source: 'cache',
      sourceLabel: 'Referencia local',
    };
  }

  try {
    const raw = localStorage.getItem(BNA_QUOTE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BnaDollarQuote;
      if (parsed && Number.isFinite(parsed.venta) && parsed.venta > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }

  return {
    compra: Math.max(1, currentRate - 50),
    venta: currentRate || DEFAULT_USD_ARS_RATE,
    fechaActualizacion: new Date().toISOString(),
    source: 'cache',
    sourceLabel: 'Banco Nación (Ref.)',
  };
}

export function saveBnaQuote(quote: BnaDollarQuote, updateActiveRate: boolean = true): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(BNA_QUOTE_STORAGE_KEY, JSON.stringify(quote));
    if (updateActiveRate && Number.isFinite(quote.venta) && quote.venta > 0) {
      setStoredExchangeRate(quote.venta);
    }
    window.dispatchEvent(new CustomEvent('mefisto-bna-updated', { detail: quote }));
  } catch {
    // ignore
  }
}

function isJsonResponse(res: Response): boolean {
  const contentType = res.headers?.get?.('content-type') || '';
  return contentType.toLowerCase().includes('application/json');
}

/**
 * Obtiene en vivo el valor actual del Dólar Oficial del Banco de la Nación Argentina:
 * 1) Intenta web scraping directo de https://www.bna.com.ar/Personas vía `/api/dolar-bna`.
 * 2) Si no responde o devuelve HTML (ej. fallback SPA), consulta `https://dolarapi.com/v1/dolares/oficial`.
 * 3) Como tercer respaldo consulta `https://api.bluelytics.com.ar/v2/latest`.
 */
export async function fetchBnaOfficialDollar(
  updateActiveRate: boolean = true
): Promise<BnaDollarQuote> {
  // 1. Intentar endpoint de web scraping directo contra bna.com.ar/Personas
  try {
    const res = await fetch('/api/dolar-bna', {
      headers: { Accept: 'application/json' },
    });
    if (res.ok && isJsonResponse(res)) {
      const data = (await res.json()) as {
        compra?: number;
        venta?: number;
        fechaActualizacion?: string;
        source?: BnaDollarQuote['source'];
        sourceLabel?: string;
      };
      if (data && Number.isFinite(data.venta) && (data.venta ?? 0) > 0) {
        const quote: BnaDollarQuote = {
          compra: Math.round(data.compra || data.venta! - 50),
          venta: Math.round(data.venta!),
          fechaActualizacion: data.fechaActualizacion || new Date().toISOString(),
          source: data.source || 'bna-scraping',
          sourceLabel: data.sourceLabel || 'Banco Nación (bna.com.ar)',
        };
        saveBnaQuote(quote, updateActiveRate);
        return quote;
      }
    }
  } catch {
    // Continuar al respaldo CORS directo
  }

  // 2. Respaldo directo en navegador: DolarApi.com (Oficial Banco Nación)
  try {
    const res = await fetch('https://dolarapi.com/v1/dolares/oficial', {
      headers: { Accept: 'application/json' },
    });
    if (res.ok && isJsonResponse(res)) {
      const data = (await res.json()) as {
        compra?: number;
        venta?: number;
        fechaActualizacion?: string;
      };
      if (data && Number.isFinite(data.venta) && (data.venta ?? 0) > 0) {
        const quote: BnaDollarQuote = {
          compra: Math.round(data.compra || data.venta! - 50),
          venta: Math.round(data.venta!),
          fechaActualizacion: data.fechaActualizacion || new Date().toISOString(),
          source: 'dolarapi',
          sourceLabel: 'Banco Nación (Oficial)',
        };
        saveBnaQuote(quote, updateActiveRate);
        return quote;
      }
    }
  } catch {
    // Continuar a Bluelytics
  }

  // 3. Tercer respaldo: Bluelytics API
  try {
    const res = await fetch('https://api.bluelytics.com.ar/v2/latest', {
      headers: { Accept: 'application/json' },
    });
    if (res.ok && isJsonResponse(res)) {
      const data = (await res.json()) as {
        oficial?: { value_buy?: number; value_sell?: number };
        last_update?: string;
      };
      if (data?.oficial?.value_sell && Number.isFinite(data.oficial.value_sell)) {
        const quote: BnaDollarQuote = {
          compra: Math.round(data.oficial.value_buy || data.oficial.value_sell - 50),
          venta: Math.round(data.oficial.value_sell),
          fechaActualizacion: data.last_update || new Date().toISOString(),
          source: 'bluelytics',
          sourceLabel: 'Banco Nación (Oficial)',
        };
        saveBnaQuote(quote, updateActiveRate);
        return quote;
      }
    }
  } catch {
    // Ignorar error de red y devolver caché
  }

  return getCachedBnaQuote();
}
