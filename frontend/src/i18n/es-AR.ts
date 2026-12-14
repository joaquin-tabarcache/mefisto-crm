/**
 * Diccionario tipado Español Rioplatense (es-AR) para Pymes — Mefisto CRM
 * Centraliza el glosario comercial sin jerga corporativa ni anglicismos,
 * funciones de pluralización y el motor de reemplazo de variables en plantillas.
 */

export const ES_AR = {
  nav: {
    today: 'Hoy',
    sales: 'Ventas',
    accounts: 'Cuentas y contactos',
    catalog: 'Catálogo',
    guides: 'Guías de venta',
    tasks: 'Actividades y tareas',
    team: 'Capacidad y metas',
  },
  pipeline: {
    title: 'Embudo de ventas',
    subtitle: 'Seguimiento claro de cada negocio abierto, su monto y el próximo paso para cerrarlo.',
    activePipeline: 'Total en el embudo',
    weightedForecast: 'Venta estimada',
    weightedForecastTooltip: 'Suma de cada negocio según su chance de cerrarse',
    newDeal: 'Nuevo negocio',
    emptyStage: 'Sin negocios en esta etapa',
    quickAdd: 'Sumar negocio',
    moveStageLabel: 'Mover a otra etapa',
    stalledBadge: 'Pasó el tiempo máximo en esta etapa',
    exchangeRateLabel: 'Dólar ref.',
  },
  stages: {
    stg_prospeccion_calificada: 'Primer contacto',
    stg_descubrimiento_bant: 'Entender qué necesita',
    stg_propuesta_roi: 'Propuesta',
    stg_negociacion_legales: 'Negociación',
    stg_cierre_ganado: 'Ganado',
    stg_cierre_perdido: 'Perdido',
  } as Record<string, string>,
  capacity: {
    title: 'Capacidad del equipo y objetivos del mes',
    subtitle: 'Seguimiento de objetivos mensuales, carga de trabajo por vendedor y negocios frenados.',
    coverage: 'Cuánto cubre el embudo de tu objetivo',
    weightedForecast: 'Venta estimada',
    weightedForecastTooltip: 'Suma de cada negocio según su chance de cerrarse',
    quota: 'Objetivo del mes',
    commit: 'Casi cerrado',
    commitSubtitle: 'Negocios en negociación y ventas ya ganadas.',
    bestCase: 'Si sale todo bien',
    bestCaseSubtitle: 'Suma propuestas enviadas, negociación y ganadas.',
    stalledDeals: 'Negocios frenados',
    slaExceeded: 'Pasó el tiempo máximo en esta etapa',
    winRate: 'Porcentaje de ventas ganadas',
    status: {
      safe: 'Con espacio',
      optimal: 'Bien',
      warning: 'Al límite',
      overloaded: 'Sobrecargado',
    },
  },
  accounts: {
    title: 'Cuentas y contactos',
    subtitle: 'Directorio de empresas clientes, estado de la relación y quién toma las decisiones.',
    newAccount: 'Nueva cuenta',
    healthScore: 'Estado de la relación',
    tiers: {
      Enterprise: 'Grande',
      'Mid-Market': 'Mediana',
      Growth: 'Pyme',
    } as Record<string, string>,
    decisionRoles: {
      decision_maker: 'Quien decide',
      champion: 'Impulsor interno',
      influencer: 'Influye en la compra',
      user: 'Usuario diario',
      blocker: 'Pone trabas',
    } as Record<string, string>,
  },
  guides: {
    title: 'Guías de venta',
    subtitle: 'Qué responder cuando un cliente pone frenos y mensajes listos para mandar por WhatsApp o correo.',
    objectionsTitle: 'Qué responder cuando dicen que no',
    templatesTitle: 'Mensajes listos para enviar',
  },
  tasks: {
    title: 'Actividades y tareas',
    subtitle: 'Agenda de llamados, seguimientos pendientes e historial de contactos con cada cliente.',
    interactionsTitle: 'Historial de contactos',
    logInteraction: 'Anotar un contacto',
    newTask: 'Nueva tarea',
  },
  catalog: {
    title: 'Catálogo de productos y servicios',
    subtitle: 'Lista de precios bimonetaria (USD / ARS) sincronizada en vivo con el Dólar Oficial BNA para presupuestos rápidos.',
    newProduct: 'Nuevo ítem',
  },
} as const;

/**
 * Traduce el segmento técnico (Growth / Mid-Market / Enterprise) al vocabulario pyme.
 */
export function formatAccountTier(tier?: string): string {
  if (!tier) return 'Pyme';
  return ES_AR.accounts.tiers[tier] || tier;
}

/**
 * Traduce el rol de decisión de un contacto al vocabulario pyme.
 */
export function formatDecisionRole(role?: string): string {
  if (!role) return 'Contacto';
  return ES_AR.accounts.decisionRoles[role] || role;
}

/**
 * Traduce cargos en inglés heredados a español natural.
 */
export function formatJobTitle(title?: string): string {
  if (!title) return 'Vendedor';
  const normalized = title.trim();
  if (/^Head of Sales$/i.test(normalized)) return 'Jefe de ventas';
  if (/^Senior Account Executive$/i.test(normalized)) return 'Ejecutiva comercial senior';
  if (/^Account Executive$/i.test(normalized)) return 'Ejecutivo comercial';
  return normalized;
}

/**
 * Pluralización correcta en español rioplatense:
 * - pluralize(1, 'negocio') -> '1 negocio'
 * - pluralize(2, 'negocio') -> '2 negocios'
 * - pluralize(1, 'día') -> '1 día'
 * - pluralize(12, 'día') -> '12 días'
 */
export function pluralize(count: number, singular: string, plural?: string): string {
  const safeCount = Number.isFinite(count) ? count : 0;
  const resolvedPlural =
    plural ??
    (singular.endsWith('ón')
      ? `${singular.slice(0, -2)}ones`
      : singular.endsWith('z')
      ? `${singular.slice(0, -1)}ces`
      : /[aeiouáéíóú]$/i.test(singular)
      ? `${singular}s`
      : `${singular}es`);

  return `${safeCount} ${safeCount === 1 ? singular : resolvedPlural}`;
}

export interface TemplateSegment {
  type: 'text' | 'filled' | 'missing';
  content: string;
  variableName?: string;
}

export interface TemplateInterpolationResult {
  renderedText: string;
  segments: TemplateSegment[];
  missingVariables: string[];
  allVariables: string[];
}

/**
 * Reemplaza variables {{variable}} en plantillas de comunicación y reemplaza menciones fijas
 * a "Apex Logistics" por el nombre de la empresa activa.
 * Identifica variables faltantes para resaltarlas en amarillo en la vista previa.
 */
export function interpolateTemplate(
  rawText: string,
  values: Record<string, string | undefined>,
  activeTenantName?: string
): TemplateInterpolationResult {
  if (!rawText) {
    return {
      renderedText: '',
      segments: [],
      missingVariables: [],
      allVariables: [],
    };
  }

  // Reemplazar mención fija a "Apex Logistics LATAM" o "Apex Logistics" por la empresa activa
  const tenantNormalized = activeTenantName
    ? rawText.replace(/Apex Logistics(?:\s+LATAM)?/gi, activeTenantName)
    : rawText;

  const regex = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
  const segments: TemplateSegment[] = [];
  const missingSet = new Set<string>();
  const allSet = new Set<string>();

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(tenantNormalized)) !== null) {
    const fullMatch = match[0];
    const varName = match[1];
    allSet.add(varName);

    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        content: tenantNormalized.slice(lastIndex, match.index),
      });
    }

    const rawVal = values[varName];
    const cleanVal = rawVal !== undefined ? String(rawVal).trim() : '';

    if (cleanVal.length > 0) {
      segments.push({
        type: 'filled',
        content: cleanVal,
        variableName: varName,
      });
    } else {
      missingSet.add(varName);
      segments.push({
        type: 'missing',
        content: fullMatch,
        variableName: varName,
      });
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < tenantNormalized.length) {
    segments.push({
      type: 'text',
      content: tenantNormalized.slice(lastIndex),
    });
  }

  const renderedText = segments.map((s) => s.content).join('');

  return {
    renderedText,
    segments,
    missingVariables: Array.from(missingSet),
    allVariables: Array.from(allSet),
  };
}
