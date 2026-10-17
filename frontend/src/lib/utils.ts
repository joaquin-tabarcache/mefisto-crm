import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const EXCHANGE_RATE_KEY = 'mefisto_crm_pref_exchange_rate';
export const DEFAULT_USD_ARS_RATE = 1180;

export function getStoredExchangeRate(): number {
  if (typeof window === 'undefined') return DEFAULT_USD_ARS_RATE;
  try {
    const raw = localStorage.getItem(EXCHANGE_RATE_KEY);
    if (!raw) return DEFAULT_USD_ARS_RATE;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_USD_ARS_RATE;
  } catch {
    return DEFAULT_USD_ARS_RATE;
  }
}

export function setStoredExchangeRate(rate: number): void {
  if (typeof window === 'undefined') return;
  try {
    if (Number.isFinite(rate) && rate > 0) {
      localStorage.setItem(EXCHANGE_RATE_KEY, String(Math.round(rate)));
    }
  } catch {
    // ignore
  }
}

/**
 * Convierte un monto en ARS o USD a USD usando el tipo de cambio de referencia.
 */
export function toUsdEquivalent(
  amount: number,
  currency: string = 'USD',
  exchangeRate: number = getStoredExchangeRate()
): number {
  if (currency.toUpperCase() === 'ARS') {
    const safeRate = exchangeRate > 0 ? exchangeRate : DEFAULT_USD_ARS_RATE;
    return Math.round(amount / safeRate);
  }
  return amount;
}

/**
 * Formatea montos en estándar argentino (es-AR):
 * - Miles separados por punto (.)
 * - Decimales separados por coma (,)
 * - USD: US$ 120.000
 * - ARS: $ 120.000
 */
export function formatCurrency(amount: number, currency: string = 'USD'): string {
  const code = currency.toUpperCase();
  const formattedNumber = new Intl.NumberFormat('es-AR', {
    maximumFractionDigits: 0,
  }).format(amount);

  if (code === 'USD') {
    return `US$ ${formattedNumber}`;
  }
  if (code === 'ARS') {
    return `$ ${formattedNumber}`;
  }
  return `${currency} ${formattedNumber}`;
}

export function formatNumber(value: number, decimals: number = 0): string {
  return new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatPercentage(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}
