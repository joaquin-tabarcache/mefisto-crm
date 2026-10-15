/**
 * Mefisto CRM - Validador de CUIT/CUIL Argentino (ARCA / AFIP)
 * 
 * Implementa el cálculo de dígito verificador por módulo 11
 * según la especificación tributaria argentina.
 */

export interface CuitValidationResult {
  isValid: boolean;
  cleanCuit: string;
  formattedCuit: string;
  error?: string;
}

const CUIT_MULTIPLIERS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

/**
 * Limpia y normaliza un CUIT eliminando guiones, espacios y caracteres no numéricos.
 */
export function sanitizeCuit(cuit: string): string {
  return cuit.replace(/\D/g, '');
}

/**
 * Formatea un CUIT de 11 dígitos al estándar argentino XX-XXXXXXXX-X.
 */
export function formatCuit(cuit: string): string {
  const clean = sanitizeCuit(cuit);
  if (clean.length !== 11) return cuit;
  return `${clean.slice(0, 2)}-${clean.slice(2, 10)}-${clean.slice(10, 11)}`;
}

/**
 * Valida un CUIT calculando su dígito verificador mediante el algoritmo Módulo 11.
 */
export function validateCuit(cuit: string): CuitValidationResult {
  if (!cuit) {
    return { isValid: false, cleanCuit: '', formattedCuit: '', error: 'El CUIT es obligatorio' };
  }

  const clean = sanitizeCuit(cuit);

  if (clean.length !== 11) {
    return {
      isValid: false,
      cleanCuit: clean,
      formattedCuit: clean,
      error: 'El CUIT debe tener exactamente 11 dígitos',
    };
  }

  // Prefijos válidos para personas físicas y jurídicas en Argentina:
  // 20, 23, 24, 27 (personas físicas)
  // 30, 33, 34 (empresas / personas jurídicas)
  const validPrefixes = ['20', '23', '24', '27', '30', '33', '34'];
  const prefix = clean.slice(0, 2);
  if (!validPrefixes.includes(prefix)) {
    return {
      isValid: false,
      cleanCuit: clean,
      formattedCuit: formatCuit(clean),
      error: `El prefijo "${prefix}" no corresponde a un CUIT argentino válido`,
    };
  }

  // Algoritmo módulo 11
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(clean[i], 10) * CUIT_MULTIPLIERS[i];
  }

  const remainder = sum % 11;
  let expectedVerifier = 11 - remainder;

  if (expectedVerifier === 11) {
    expectedVerifier = 0;
  } else if (expectedVerifier === 10) {
    // Casos especiales históricos de colisión de CUIT
    expectedVerifier = 9;
  }

  const actualVerifier = parseInt(clean[10], 10);
  const isValid = expectedVerifier === actualVerifier;

  return {
    isValid,
    cleanCuit: clean,
    formattedCuit: formatCuit(clean),
    error: isValid ? undefined : 'El dígito verificador del CUIT no es válido',
  };
}
