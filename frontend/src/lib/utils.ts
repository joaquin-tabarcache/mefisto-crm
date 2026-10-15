import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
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
