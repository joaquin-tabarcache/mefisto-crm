/**
 * Mefisto CRM - Normalización y validación de teléfonos argentinos
 * 
 * Basado en libphonenumber-js y las reglas de numeración E.164 de ENACOM
 * con soporte directo para enlaces WhatsApp (+54 9 ...).
 */

import { parsePhoneNumberFromString, type PhoneNumber } from 'libphonenumber-js';

export interface PhoneValidationResult {
  isValid: boolean;
  e164: string;
  display: string;
  whatsAppDigits: string;
  error?: string;
}

/**
 * Normaliza y valida un número de teléfono argentino.
 * Maneja formatos habituales: 11 4455-6677, 15 4455-6677, +54 9 11 4455 6677, etc.
 */
export function validateAndFormatArgentinePhone(rawPhone: string): PhoneValidationResult {
  if (!rawPhone || !rawPhone.trim()) {
    return {
      isValid: false,
      e164: '',
      display: '',
      whatsAppDigits: '',
      error: 'El teléfono es obligatorio',
    };
  }

  const clean = rawPhone.trim();

  // Intentar parsear como número argentino por defecto
  let parsed: PhoneNumber | undefined;
  try {
    parsed = parsePhoneNumberFromString(clean, 'AR');
  } catch {
    // Si falla el parser directo
  }

  // Si no parseó pero empieza sin +, intentar anteponer +54
  if (!parsed && !clean.startsWith('+')) {
    try {
      // Manejar el caso común de que escriban '15' para celular local
      let adjusted = clean.replace(/[\s()-]/g, '');
      if (adjusted.startsWith('15')) {
        adjusted = '11' + adjusted.slice(2);
      }
      parsed = parsePhoneNumberFromString('+54' + adjusted, 'AR');
    } catch {
      // ignorar
    }
  }

  if (!parsed || !parsed.isValid()) {
    return {
      isValid: false,
      e164: clean,
      display: clean,
      whatsAppDigits: clean.replace(/\D/g, ''),
      error: 'El formato de teléfono no es válido para Argentina (+54)',
    };
  }

  const e164 = parsed.format('E.164');
  const _national = parsed.formatNational();
  const international = parsed.formatInternational();

  // WhatsApp requiere para números móviles argentinos: 54 + 9 + código de área + número
  let whatsAppDigits = e164.replace(/\D/g, '');
  if (whatsAppDigits.startsWith('54') && !whatsAppDigits.startsWith('549')) {
    whatsAppDigits = '549' + whatsAppDigits.slice(2);
  }

  return {
    isValid: true,
    e164,
    display: international,
    whatsAppDigits,
  };
}

/**
 * Verifica si un número de teléfono es válido en Argentina.
 */
export function isValidArgentinePhone(phone: string): boolean {
  if (!phone || !phone.trim()) return false;
  return validateAndFormatArgentinePhone(phone).isValid;
}

/**
 * Formatea un número de teléfono al formato internacional legible (+54 9 11...).
 */
export function formatArgentinePhoneNumber(phone: string): string {
  if (!phone || !phone.trim()) return phone;
  const res = validateAndFormatArgentinePhone(phone);
  return res.isValid ? res.display : phone;
}

/**
 * Genera el enlace de apertura de chat en WhatsApp (wa.me) con mensaje opcional predeterminado.
 */
export function getWhatsAppUrl(phone: string, text?: string): string {
  const result = validateAndFormatArgentinePhone(phone);
  const digits = result.whatsAppDigits || phone.replace(/\D/g, '');
  const baseUrl = `https://wa.me/${digits}`;
  if (!text) return baseUrl;
  return `${baseUrl}?text=${encodeURIComponent(text)}`;
}
