/**
 * Mefisto CRM - Formateo de fechas para Argentina (es-AR)
 * 
 * Basado en date-fns con localización en español rioplatense.
 * Convierte formatos ISO a fechas amigables legibles ("15 oct 2026", "hace 3 días", "vence mañana").
 */

import { format, formatDistanceToNow, isToday, isTomorrow, isYesterday, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

/**
 * Parsea con seguridad cualquier string de fecha ISO o timestamp.
 */
function toDate(dateInput: string | Date): Date {
  if (typeof dateInput === 'string') {
    // Si viene solo año-mes-día "2026-10-15", parsear asegurando hora local
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
      const [year, month, day] = dateInput.split('-').map(Number);
      return new Date(year, month - 1, day, 12, 0, 0);
    }
    return parseISO(dateInput);
  }
  return dateInput;
}

/**
 * Formatea una fecha al estilo estándar argentino: "15 oct 2026".
 */
export function formatDateDisplay(dateInput: string | Date): string {
  try {
    const d = toDate(dateInput);
    if (isNaN(d.getTime())) return String(dateInput);
    return format(d, 'd MMM yyyy', { locale: es });
  } catch {
    return String(dateInput);
  }
}

/**
 * Formato extendido con hora: "15 oct 2026, 14:30".
 */
export function formatDateTimeDisplay(dateInput: string | Date): string {
  try {
    const d = toDate(dateInput);
    if (isNaN(d.getTime())) return String(dateInput);
    return format(d, "d MMM yyyy, HH:mm 'hs'", { locale: es });
  } catch {
    return String(dateInput);
  }
}

/**
 * Formatea el estado de vencimiento de una tarea de forma humana:
 * - "Vence hoy"
 * - "Vence mañana"
 * - "Venció ayer"
 * - "Venció hace 4 días"
 * - "Vence el 20 nov 2026"
 */
export function formatDueDateRelative(dueDateInput: string | Date): {
  text: string;
  isOverdue: boolean;
  isDueToday: boolean;
} {
  try {
    const d = toDate(dueDateInput);
    if (isNaN(d.getTime())) {
      return { text: String(dueDateInput), isOverdue: false, isDueToday: false };
    }

    if (isToday(d)) {
      return { text: 'Vence hoy', isOverdue: false, isDueToday: true };
    }
    if (isTomorrow(d)) {
      return { text: 'Vence mañana', isOverdue: false, isDueToday: false };
    }
    if (isYesterday(d)) {
      return { text: 'Venció ayer', isOverdue: true, isDueToday: false };
    }

    const now = new Date();
    const isPast = d.getTime() < now.getTime();

    if (isPast) {
      const distance = formatDistanceToNow(d, { locale: es, addSuffix: true });
      return {
        text: `Venció ${distance}`,
        isOverdue: true,
        isDueToday: false,
      };
    }

    return {
      text: `Vence el ${formatDateDisplay(d)}`,
      isOverdue: false,
      isDueToday: false,
    };
  } catch {
    return { text: String(dueDateInput), isOverdue: false, isDueToday: false };
  }
}
