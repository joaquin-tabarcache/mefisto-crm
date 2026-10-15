/**
 * Mefisto CRM — Datos iniciales (mock) de la demo.
 *
 * Snapshot de los datos: 2026-10-05. Todas las fechas son ISO 8601.
 *
 * CONVENCIONES
 * - IDs con prefijo por agregado: `ten_` `usr_` `stg_` `acc_` `ctc_` `del_` `int_` `tsk_` `pb_` `tpl_`.
 * - `User.avatar` guarda iniciales (2 letras). No hay binarios en el repo; la UI las renderiza
 *   como avatar de texto y puede sustituirlas por una URL real.
 * - `Stage.winProbability` es fracción 0-1 (según `types/crm.ts`); `Deal.calculatedProbability`
 *   es porcentaje 0-100. No es una inconsistencia de los datos, es la convención de los tipos.
 * - Aislamiento por tenant: todo registro cuelga de un padre del MISMO tenant. Las cuentas de
 *   Valo y de Cortex tienen reps propios porque `Account.assignedRepId` es obligatorio y la
 *   asignación cruzada de tenant violaría el aislamiento (RLS en ARCHITECTURE.md §7.1).
 *   Los 3 usuarios de Apex son los del brief (Gerardo, Sofía, Lucas) con su cuota y su tope de deals.
 *
 * MODELO DE PROBABILIDAD DEL DEAL (`Deal.calculatedProbability`, 0-100)
 *   probabilidad = clamp(0, 100,
 *       etapaBase * 100
 *     + sentimiento   (positivo +5 | neutral 0 | escéptico -5)
 *     + rol           (champion +7 | decision_maker +3 | influencer 0 | user -2 | blocker -8)
 *     + prioridad     (alta +5 | media 0 | baja -5)
 *     + velocidad     (stalled: días en etapa > SLA -> -20 | en riesgo: > 75% del SLA -> -8)
 *   )
 *   Deal en "Cierre Ganado" = 100. Deal en "Cierre Perdido" = 0.
 *
 * NOTA SOBRE `proofPoints`: son cifras ilustrativas de la demo, no datos validados. Hay que
 * reemplazarlas por métricas reales de clientes antes de usar los playbooks en producción.
 */

import type {
  Account,
  CommunicationTemplate,
  Contact,
  Deal,
  Interaction,
  ObjectionPlaybook,
  SalesTask,
  Stage,
  Tenant,
  User,
} from '../types/crm';

/* -------------------------------------------------------------------------- */
/* Tenants                                                                    */
/* -------------------------------------------------------------------------- */

export const INITIAL_TENANTS: Tenant[] = [
  {
    id: 'ten_apex_logistics',
    name: 'Apex Logistics LATAM',
    slug: 'apex-logistics',
    industry: 'Logística & Distribución',
    currency: 'USD',
    plan: 'Enterprise',
    logoColor: '#2323FF',
  },
  {
    id: 'ten_valo_fintech',
    name: 'Valo FinTech Corp',
    slug: 'valo-fintech',
    industry: 'Servicios Financieros B2B',
    currency: 'USD',
    plan: 'Scale',
    logoColor: '#5B5BFF',
  },
  {
    id: 'ten_cortex_cloud',
    name: 'Cortex Cloud Solutions',
    slug: 'cortex-cloud',
    industry: 'Software & Cloud',
    currency: 'USD',
    plan: 'Growth',
    logoColor: '#8B8BFF',
  },
];

/* -------------------------------------------------------------------------- */
/* Usuarios                                                                   */
/* -------------------------------------------------------------------------- */

export const INITIAL_USERS: User[] = [
  {
    id: 'usr_gerardo_miller',
    tenantId: 'ten_apex_logistics',
    name: 'Gerardo Miller',
    email: 'gerardo@apexlogistics.com',
    avatar: 'GM',
    role: 'director',
    title: 'Director de Ventas',
    quotaMonthly: 150000,
    maxActiveDeals: 30,
    availableHoursPerWeek: 40,
  },
  {
    id: 'usr_sofia_albarracin',
    tenantId: 'ten_apex_logistics',
    name: 'Sofía Albarracín',
    email: 'sofia@apexlogistics.com',
    avatar: 'SA',
    role: 'rep',
    title: 'Senior Account Executive',
    quotaMonthly: 85000,
    maxActiveDeals: 15,
    availableHoursPerWeek: 40,
  },
  {
    id: 'usr_lucas_romero',
    tenantId: 'ten_apex_logistics',
    name: 'Lucas Romero',
    email: 'lucas@apexlogistics.com',
    avatar: 'LR',
    role: 'rep',
    title: 'Account Executive',
    quotaMonthly: 50000,
    maxActiveDeals: 12,
    availableHoursPerWeek: 36,
  },
  // Reps de los otros dos tenants: `Account.assignedRepId` es obligatorio y cada cuenta
  // necesita un dueño del mismo tenant.
  {
    id: 'usr_micaela_orts',
    tenantId: 'ten_valo_fintech',
    name: 'Micaela Orts',
    email: 'micaela@valofintech.com',
    avatar: 'MO',
    role: 'manager',
    title: 'Head of Sales',
    quotaMonthly: 95000,
    maxActiveDeals: 14,
    availableHoursPerWeek: 40,
  },
  {
    id: 'usr_gonzalo_paz',
    tenantId: 'ten_cortex_cloud',
    name: 'Gonzalo Paz',
    email: 'gonzalo@cortexcloud.io',
    avatar: 'GP',
    role: 'manager',
    title: 'Head of Sales',
    quotaMonthly: 70000,
    maxActiveDeals: 10,
    availableHoursPerWeek: 40,
  },
];

/* -------------------------------------------------------------------------- */
/* Pipeline                                                                    */
/* -------------------------------------------------------------------------- */

export const INITIAL_STAGES: Stage[] = [
  {
    id: 'stg_prospeccion_calificada',
    name: 'Prospección Calificada',
    order: 1,
    winProbability: 0.15,
    slaDays: 7,
    exitCriteria: [
      'Cuenta con fit confirmado (industria, tamaño, geografía)',
      'Contacto con rol decisor identificado',
      'Primer touch documentado',
    ],
  },
  {
    id: 'stg_descubrimiento_bant',
    name: 'Descubrimiento & BANT',
    order: 2,
    winProbability: 0.3,
    slaDays: 10,
    exitCriteria: [
      'BANT completo (necesidad, autoridad, presupuesto, timeline)',
      'Problema cuantificado en horas o dinero',
      'Sponsor mapeado',
    ],
  },
  {
    id: 'stg_propuesta_roi',
    name: 'Propuesta Técnica & ROI',
    order: 3,
    winProbability: 0.55,
    slaDays: 14,
    exitCriteria: [
      'Propuesta enviada con ROI firmado por el cliente',
      'Validación técnica con IT',
      'Sesión de presentación al comité',
    ],
  },
  {
    id: 'stg_negociacion_legales',
    name: 'Negociación & Legales',
    order: 4,
    winProbability: 0.8,
    slaDays: 10,
    exitCriteria: [
      'Contrato en revisión legal por ambas partes',
      'Alcance y SLA acordados',
      'Decisión verbal de firma registrada',
    ],
  },
  {
    id: 'stg_cierre_ganado',
    name: 'Cierre Ganado',
    order: 5,
    winProbability: 1,
    slaDays: 0,
    exitCriteria: [
      'Contrato firmado',
      'Valor y moneda confirmados',
      'Onboarding agendado',
    ],
  },
  {
    id: 'stg_cierre_perdido',
    name: 'Cierre Perdido',
    order: 6,
    winProbability: 0,
    slaDays: 0,
    exitCriteria: [
      'Motivo de pérdida registrado y estructurado',
      'Oportunidad de reingreso fechada (si aplica)',
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* Cuentas                                                                    */
/* -------------------------------------------------------------------------- */

export const INITIAL_ACCOUNTS: Account[] = [
  {
    id: 'acc_nordeste_frios',
    tenantId: 'ten_apex_logistics',
    name: 'Nordeste Fríos S.A.',
    industry: 'Alimentos y Bebidas',
    employeeCount: 2400,
    annualRevenue: 420_000_000,
    tier: 'Enterprise',
    healthScore: 82,
    website: 'https://nordestefrios.com.uy',
    assignedRepId: 'usr_sofia_albarracin',
  },
  {
    id: 'acc_farma_andina',
    tenantId: 'ten_apex_logistics',
    name: 'Farma Andina S.A.',
    industry: 'Farmacéutica',
    employeeCount: 3100,
    annualRevenue: 610_000_000,
    tier: 'Enterprise',
    healthScore: 88,
    website: 'https://farmaandina.com',
    assignedRepId: 'usr_sofia_albarracin',
  },
  {
    id: 'acc_grupo_carrasco',
    tenantId: 'ten_apex_logistics',
    name: 'Grupo Carrasco Distribución',
    industry: 'Retail Mayorista',
    employeeCount: 850,
    annualRevenue: 96_000_000,
    tier: 'Mid-Market',
    healthScore: 61,
    website: 'https://grupocarrasco.com.ar',
    assignedRepId: 'usr_lucas_romero',
  },
  {
    id: 'acc_ferreteria_del_sur',
    tenantId: 'ten_apex_logistics',
    name: 'Ferretería del Sur',
    industry: 'Retail y Distribución',
    employeeCount: 420,
    annualRevenue: 38_000_000,
    tier: 'Mid-Market',
    healthScore: 55,
    website: 'https://ferreteriadelsur.com',
    assignedRepId: 'usr_lucas_romero',
  },
  {
    id: 'acc_banco_pacifico',
    tenantId: 'ten_valo_fintech',
    name: 'Banco Pacífico',
    industry: 'Banca y Servicios Financieros',
    employeeCount: 4600,
    annualRevenue: 890_000_000,
    tier: 'Enterprise',
    healthScore: 74,
    website: 'https://bancopacifico.cl',
    assignedRepId: 'usr_micaela_orts',
  },
  {
    id: 'acc_mutual_continental',
    tenantId: 'ten_valo_fintech',
    name: 'Mutual Continental',
    industry: 'Seguros',
    employeeCount: 640,
    annualRevenue: 52_000_000,
    tier: 'Mid-Market',
    healthScore: 47,
    website: 'https://mutualcontinental.com.pe',
    assignedRepId: 'usr_micaela_orts',
  },
  {
    id: 'acc_nucleo_tech',
    tenantId: 'ten_cortex_cloud',
    name: 'Núcleo Tech Systems',
    industry: 'Software y Servicios TI',
    employeeCount: 180,
    annualRevenue: 12_000_000,
    tier: 'Growth',
    healthScore: 81,
    website: 'https://nucleotech.systems',
    assignedRepId: 'usr_gonzalo_paz',
  },
  {
    id: 'acc_salud_vital',
    tenantId: 'ten_cortex_cloud',
    name: 'Vital Health',
    industry: 'Salud',
    employeeCount: 720,
    annualRevenue: 61_000_000,
    tier: 'Mid-Market',
    healthScore: 69,
    website: 'https://vitalhealth.mx',
    assignedRepId: 'usr_gonzalo_paz',
  },
];

/* -------------------------------------------------------------------------- */
/* Contactos                                                                  */
/* -------------------------------------------------------------------------- */

export const INITIAL_CONTACTS: Contact[] = [
  {
    id: 'ctc_nordeste_camila',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_nordeste_frios',
    name: 'Camila Restrepo',
    role: 'Directora de Operaciones',
    email: 'camila.restrepo@nordestefrios.com.uy',
    phone: '+598 99 412 774',
    decisionRole: 'decision_maker',
    sentiment: 'positive',
    lastContactDate: '2026-10-04',
    notes: 'Patrocina el proyecto. Responde en 24h. Pide siempre el impacto en costo por metro cuadrado.',
  },
  {
    id: 'ctc_nordeste_marco',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_nordeste_frios',
    name: 'Marco Lescano',
    role: 'Gerente de Logística',
    email: 'marco.lescano@nordestefrios.com.uy',
    phone: '+598 94 208 116',
    decisionRole: 'influencer',
    sentiment: 'neutral',
    lastContactDate: '2026-09-18',
    notes: 'Dueño técnico del dato. Define los campos del relevamiento de temperatures.',
  },
  {
    id: 'ctc_farma_valentina',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_farma_andina',
    name: 'Valentina Roth',
    role: 'VP de Supply Chain',
    email: 'valentina.roth@farmaandina.com',
    phone: '+54 9 11 5544 210',
    decisionRole: 'champion',
    sentiment: 'positive',
    lastContactDate: '2026-10-03',
    notes: 'Champion confirmado. Abrió la puerta con IT y con Legal. Compra internamente por conviction.',
  },
  {
    id: 'ctc_farma_andres',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_farma_andina',
    name: 'Andrés Puig',
    role: 'Director de TI',
    email: 'andres.puig@farmaandina.com',
    phone: '+54 9 11 4033 887',
    decisionRole: 'influencer',
    sentiment: 'neutral',
    lastContactDate: '2026-09-22',
    notes: 'Pide ELF de seguridad y certificación ISO 27001 antes de cualquier piloto.',
  },
  {
    id: 'ctc_carrasco_diego',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_grupo_carrasco',
    name: 'Diego Navarro',
    role: 'Gerente de Compras',
    email: 'diego.navarro@grupocarrasco.com.ar',
    phone: '+54 11 4788 2210',
    decisionRole: 'decision_maker',
    sentiment: 'skeptical',
    lastContactDate: '2026-09-02',
    notes: 'Ancla la decisión en precio. Pide el contrato del competidor para comparar línea por línea.',
  },
  {
    id: 'ctc_carrasco_paula',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_grupo_carrasco',
    name: 'Paula Silveira',
    role: 'Analista de Procesos',
    email: 'paula.silveira@grupocarrasco.com.ar',
    phone: '+54 11 6122 9034',
    decisionRole: 'user',
    sentiment: 'positive',
    lastContactDate: '2026-09-30',
    notes: 'Usuario clave del futuro rollout. Envió sola el flujo actual de onboarding.',
  },
  {
    id: 'ctc_ferreteria_hector',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_ferreteria_del_sur',
    name: 'Héctor Quiroga',
    role: 'Dueño y Gerente General',
    email: 'hector.quiroga@ferreteriadelsur.com',
    phone: '+54 9 351 455 7712',
    decisionRole: 'decision_maker',
    sentiment: 'neutral',
    lastContactDate: '2026-09-25',
    notes: 'Decide solo, con el dato en la mano. Rechaza proyectos de más de 6 meses.',
  },
  {
    id: 'ctc_ferreteria_martin',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_ferreteria_del_sur',
    name: 'Martín Aguirre',
    role: 'Jefe de Sistemas',
    email: 'martin.aguirre@ferreteriadelsur.com',
    phone: '+54 9 351 433 9080',
    decisionRole: 'blocker',
    sentiment: 'skeptical',
    lastContactDate: '2026-09-08',
    notes: 'Bloquea cualquier cosa que toque el ERP actual. Pide garantía de no downtime.',
  },
  {
    id: 'ctc_banco_sandra',
    tenantId: 'ten_valo_fintech',
    accountId: 'acc_banco_pacifico',
    name: 'Sandra Villalba',
    role: 'VP de Riesgo',
    email: 'sandra.villalba@bancopacifico.cl',
    phone: '+56 2 2761 4400',
    decisionRole: 'decision_maker',
    sentiment: 'neutral',
    lastContactDate: '2026-10-01',
    notes: 'Exige revisión de compliance antes de cualquier sandbox en sus ambientes.',
  },
  {
    id: 'ctc_mutual_fernando',
    tenantId: 'ten_valo_fintech',
    accountId: 'acc_mutual_continental',
    name: 'Fernando Ruiz',
    role: 'Gerente de TI',
    email: 'fernando.ruiz@mutualcontinental.com.pe',
    phone: '+51 1 611 2288',
    decisionRole: 'blocker',
    sentiment: 'skeptical',
    lastContactDate: '2026-09-12',
    notes: 'Sin presupuesto este ejercicio. Escucha, no avanza, y bloquea la firma.',
  },
  {
    id: 'ctc_nucleo_tomas',
    tenantId: 'ten_cortex_cloud',
    accountId: 'acc_nucleo_tech',
    name: 'Tomás Reinoso',
    role: 'CTO',
    email: 'tomas.reinoso@nucleotech.systems',
    phone: '+52 55 4488 1200',
    decisionRole: 'decision_maker',
    sentiment: 'positive',
    lastContactDate: '2026-10-02',
    notes: 'Technical fit excelente. Decide sobre arquitectura antes que sobre precio.',
  },
  {
    id: 'ctc_vital_carolina',
    tenantId: 'ten_cortex_cloud',
    accountId: 'acc_salud_vital',
    name: 'Carolina Peñaherrera',
    role: 'Directora de Tecnología',
    email: 'carolina.penaherrera@vitalhealth.mx',
    phone: '+52 55 3099 4410',
    decisionRole: 'champion',
    sentiment: 'neutral',
    lastContactDate: '2026-09-29',
    notes: 'Defiende el proyecto internamente, pero el presupuesto depende del área clínica.',
  },
];

/* -------------------------------------------------------------------------- */
/* Deals                                                                       */
/* -------------------------------------------------------------------------- */

export const INITIAL_DEALS: Deal[] = [
  {
    id: 'del_rutas_3_centros',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_nordeste_frios',
    contactId: 'ctc_nordeste_camila',
    title: 'Optimización de rutas y carga — piloto en 3 centros',
    value: 120000,
    stageId: 'stg_propuesta_roi',
    assignedToId: 'usr_sofia_albarracin',
    expectedCloseDate: '2026-11-27',
    daysInStage: 9,
    calculatedProbability: 68,
    priority: 'high',
    tags: ['wms', 'cold-chain', 'multi-sucursal'],
  },
  {
    id: 'del_pedidos_b2b_farma',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_farma_andina',
    contactId: 'ctc_farma_valentina',
    title: 'Automatización de pedidos B2B — fase 1',
    value: 95000,
    stageId: 'stg_negociacion_legales',
    assignedToId: 'usr_sofia_albarracin',
    expectedCloseDate: '2026-10-30',
    daysInStage: 8,
    calculatedProbability: 89,
    priority: 'high',
    tags: ['integracion', 'sap', 'pedidos'],
  },
  {
    id: 'del_cold_chain_tracking',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_nordeste_frios',
    contactId: 'ctc_nordeste_marco',
    title: 'Trazabilidad de cadena de frío con IoT',
    value: 68000,
    stageId: 'stg_descubrimiento_bant',
    assignedToId: 'usr_sofia_albarracin',
    expectedCloseDate: '2026-12-18',
    daysInStage: 4,
    calculatedProbability: 30,
    priority: 'medium',
    tags: ['iot', 'trazabilidad'],
  },
  {
    id: 'del_portal_farmacias',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_farma_andina',
    contactId: 'ctc_farma_andres',
    title: 'Portal de autoservicio para farmacias afiliadas',
    value: 45000,
    stageId: 'stg_prospeccion_calificada',
    assignedToId: 'usr_sofia_albarracin',
    expectedCloseDate: '2027-01-22',
    daysInStage: 3,
    calculatedProbability: 15,
    priority: 'medium',
    tags: ['portal-b2b', 'self-service'],
  },
  {
    id: 'del_expansion_montevideo',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_nordeste_frios',
    contactId: 'ctc_nordeste_camila',
    title: 'Expansión del rollout a la sucursal de Montevideo',
    value: 32000,
    stageId: 'stg_cierre_ganado',
    assignedToId: 'usr_sofia_albarracin',
    expectedCloseDate: '2026-09-18',
    daysInStage: 0,
    calculatedProbability: 100,
    priority: 'medium',
    tags: ['expansion', 'renovacion'],
    isClosedWon: true,
  },
  {
    id: 'del_consola_sap',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_farma_andina',
    contactId: 'ctc_farma_andres',
    title: 'Consola de datos sobre SAP para dirección',
    value: 15000,
    stageId: 'stg_cierre_perdido',
    assignedToId: 'usr_sofia_albarracin',
    expectedCloseDate: '2026-09-04',
    daysInStage: 0,
    calculatedProbability: 0,
    priority: 'low',
    tags: ['bi', 'data-platform'],
    lossReason: 'Presupuesto congelado en el recorte de Q4',
    isClosedLost: true,
  },
  {
    id: 'del_portal_distribuidores',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_grupo_carrasco',
    contactId: 'ctc_carrasco_diego',
    title: 'Portal B2B de compras para distribuidores',
    value: 88000,
    stageId: 'stg_propuesta_roi',
    assignedToId: 'usr_lucas_romero',
    expectedCloseDate: '2026-10-23',
    daysInStage: 17,
    calculatedProbability: 38,
    priority: 'high',
    tags: ['portal-b2b', 'compras'],
  },
  {
    id: 'del_kpi_sucursales',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_ferreteria_del_sur',
    contactId: 'ctc_ferreteria_martin',
    title: 'Dashboard de KPI de ventas por sucursal',
    value: 38000,
    stageId: 'stg_descubrimiento_bant',
    assignedToId: 'usr_lucas_romero',
    expectedCloseDate: '2026-12-04',
    daysInStage: 9,
    calculatedProbability: 14,
    priority: 'high',
    tags: ['bi', 'kpi', 'dashboards'],
  },
  {
    id: 'del_onboarding_vendedores',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_grupo_carrasco',
    contactId: 'ctc_carrasco_paula',
    title: 'Onboarding automatizado de nuevos vendedores',
    value: 25000,
    stageId: 'stg_negociacion_legales',
    assignedToId: 'usr_lucas_romero',
    expectedCloseDate: '2026-11-06',
    daysInStage: 11,
    calculatedProbability: 63,
    priority: 'medium',
    tags: ['onboarding', 'automatizacion'],
  },
  {
    id: 'del_erp_tareas',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_ferreteria_del_sur',
    contactId: 'ctc_ferreteria_hector',
    title: 'Sustitución del ERP de tareas operativas',
    value: 52000,
    stageId: 'stg_prospeccion_calificada',
    assignedToId: 'usr_lucas_romero',
    expectedCloseDate: '2027-02-12',
    daysInStage: 6,
    calculatedProbability: 5,
    priority: 'low',
    tags: ['erp', 'migracion'],
  },
];

/* -------------------------------------------------------------------------- */
/* Interacciones                                                              */
/* -------------------------------------------------------------------------- */

export const INITIAL_INTERACTIONS: Interaction[] = [
  {
    id: 'int_01',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_rutas_3_centros',
    accountId: 'acc_nordeste_frios',
    contactId: 'ctc_nordeste_camila',
    type: 'call',
    title: 'Camila confirma presupuesto aprobado para la fase 1',
    content:
      'Camila confirma que ya tiene el presupuesto de fase 1 aprobado y pide la propuesta antes del comité del lunes. Pide agregar el ahorro de merma en el documento.',
    authorId: 'usr_sofia_albarracin',
    createdAt: '2026-10-04T14:20:00Z',
    sentimentRating: 'positive',
  },
  {
    id: 'int_02',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_pedidos_b2b_farma',
    accountId: 'acc_farma_andina',
    contactId: 'ctc_farma_valentina',
    type: 'email',
    title: 'Envío de propuesta v2 con ROI recalculado',
    content:
      'Propuesta v2 enviada con el ROI recalculado sobre los tres años de datos que nos pasó Valentina y el SLA pedido por Legal.',
    authorId: 'usr_sofia_albarracin',
    createdAt: '2026-10-03T11:05:00Z',
    sentimentRating: 'positive',
  },
  {
    id: 'int_03',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_portal_distribuidores',
    accountId: 'acc_grupo_carrasco',
    contactId: 'ctc_carrasco_diego',
    type: 'whatsapp',
    title: 'Diego vuelve a comparar contra la competencia',
    content:
      'Diego responde por WhatsApp: el otro proveedor les cobra la mitad y ya está instalado. Pide el contrato para comparar línea por línea.',
    authorId: 'usr_lucas_romero',
    createdAt: '2026-09-02T18:40:00Z',
    sentimentRating: 'negative',
  },
  {
    id: 'int_04',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_cold_chain_tracking',
    accountId: 'acc_nordeste_frios',
    contactId: 'ctc_nordeste_marco',
    type: 'meeting',
    title: 'Visita técnica: relevamiento de cámaras de frío',
    content:
      'Visita de 90 minutos con Marco. 14 cámaras, 3 centros, sensorado actual en planilla manual. Entregó el detalle de frecuencia de ruteo.',
    authorId: 'usr_sofia_albarracin',
    createdAt: '2026-09-18T15:00:00Z',
    sentimentRating: 'neutral',
  },
  {
    id: 'int_05',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_pedidos_b2b_farma',
    accountId: 'acc_farma_andina',
    contactId: 'ctc_farma_valentina',
    type: 'note',
    title: 'Nota interna: Legal pidió SLA con penalidad',
    content:
      'Legal de Farma Andina exige SLA con penalidad por downtime y ventana de mantenimiento compartida. Valentina ya lo está discutiendo con Andrés.',
    authorId: 'usr_gerardo_miller',
    createdAt: '2026-09-28T20:15:00Z',
    sentimentRating: 'positive',
  },
  {
    id: 'int_06',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_kpi_sucursales',
    accountId: 'acc_ferreteria_del_sur',
    contactId: 'ctc_ferreteria_martin',
    type: 'call',
    title: 'Martín se opone a tocar el ERP actual',
    content:
      'Martín bloquea el avance: pide que la solución no escriba contra su ERP y exige garantía de cero downtime.',
    authorId: 'usr_lucas_romero',
    createdAt: '2026-09-08T13:30:00Z',
    sentimentRating: 'negative',
  },
  {
    id: 'int_07',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_onboarding_vendedores',
    accountId: 'acc_grupo_carrasco',
    contactId: 'ctc_carrasco_paula',
    type: 'whatsapp',
    title: 'Paula envía el flujo actual de onboarding',
    content:
      'Paula manda por WhatsApp el flujo real de onboarding: 11 pasos, 6 responsables, 9 días de promedio. Gran señal de pain.',
    authorId: 'usr_lucas_romero',
    createdAt: '2026-09-30T09:10:00Z',
    sentimentRating: 'positive',
  },
  {
    id: 'int_08',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_erp_tareas',
    accountId: 'acc_ferreteria_del_sur',
    contactId: 'ctc_ferreteria_hector',
    type: 'email',
    title: 'Envío de caso de negocio de 2 páginas',
    content: 'Caso de negocio enviado con el costo actual de reprocesos y el retorno en 7 meses.',
    authorId: 'usr_lucas_romero',
    createdAt: '2026-09-25T16:45:00Z',
    sentimentRating: 'neutral',
  },
  {
    id: 'int_09',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_rutas_3_centros',
    accountId: 'acc_nordeste_frios',
    contactId: 'ctc_nordeste_camila',
    type: 'meeting',
    title: 'Comité de dirección presenta el caso de uso',
    content:
      'Presentación al comité: 3 centros, ahorro estimado de merma y recuperación en 9 meses. Pidieron una segunda sesión con operaciones.',
    authorId: 'usr_gerardo_miller',
    createdAt: '2026-09-21T17:00:00Z',
    sentimentRating: 'positive',
  },
  {
    id: 'int_10',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_portal_farmacias',
    accountId: 'acc_farma_andina',
    contactId: 'ctc_farma_andres',
    type: 'call',
    title: 'Aclaración de licencias por farmacia',
    content: 'Andrés pregunta cómo se cuentan las licencias cuando la cadena suma sucursales. Queda pendiente propuesta de esquema.',
    authorId: 'usr_sofia_albarracin',
    createdAt: '2026-09-22T12:00:00Z',
    sentimentRating: 'neutral',
  },
  {
    id: 'int_11',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_farma_andina',
    contactId: 'ctc_farma_andres',
    type: 'email',
    title: 'Envío de QBR trimestral a Farma Andina',
    content: 'Revisión trimestral enviada con el uso del sistema, incidentes y el roadmap de la fase 2.',
    authorId: 'usr_sofia_albarracin',
    createdAt: '2026-10-05T09:00:00Z',
    sentimentRating: 'neutral',
  },
  {
    id: 'int_12',
    tenantId: 'ten_apex_logistics',
    accountId: 'acc_ferreteria_del_sur',
    contactId: 'ctc_ferreteria_hector',
    type: 'whatsapp',
    title: 'Héctor dice que lo ve en octubre',
    content: 'Héctor responde por WhatsApp que lo revisa con su contador en la segunda quincena de octubre.',
    authorId: 'usr_lucas_romero',
    createdAt: '2026-10-04T19:25:00Z',
    sentimentRating: 'neutral',
  },
  {
    id: 'int_13',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_consola_sap',
    accountId: 'acc_farma_andina',
    type: 'note',
    title: 'Post mortem: consola de datos perdida',
    content:
      'Se perdió por presupuesto congelado, no por falta de valor. Aprendizaje: entrar por el presupuesto de automatización de pedidos, no por BI.',
    authorId: 'usr_gerardo_miller',
    createdAt: '2026-09-04T18:00:00Z',
    sentimentRating: 'negative',
  },
  {
    id: 'int_14',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_expansion_montevideo',
    accountId: 'acc_nordeste_frios',
    contactId: 'ctc_nordeste_camila',
    type: 'meeting',
    title: 'Firma de la expansión a Montevideo',
    content: 'Contrato firmado en reunión. Onboarding agendado para el 20 de octubre con Paula de soporte.',
    authorId: 'usr_sofia_albarracin',
    createdAt: '2026-09-18T14:00:00Z',
    sentimentRating: 'positive',
  },
  {
    id: 'int_15',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_kpi_sucursales',
    accountId: 'acc_ferreteria_del_sur',
    contactId: 'ctc_ferreteria_martin',
    type: 'call',
    title: 'Riesgo de implementación: propuesta de piloto en paralelo',
    content:
      'Se aplicó el playbook de riesgo: piloto en paralelo con rollback y acuerdo de no-go sin penalidad. Martín pidió los SLA por escrito.',
    authorId: 'usr_lucas_romero',
    createdAt: '2026-10-02T15:30:00Z',
    sentimentRating: 'neutral',
  },
  {
    id: 'int_16',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_cold_chain_tracking',
    accountId: 'acc_nordeste_frios',
    contactId: 'ctc_nordeste_marco',
    type: 'email',
    title: 'Envío de caso de éxito de trazabilidad IoT',
    content: 'Caso de éxito de una cadena de frío con 900 cámaras y reducción de 38% de merma enviado a Marco.',
    authorId: 'usr_sofia_albarracin',
    createdAt: '2026-09-19T10:30:00Z',
    sentimentRating: 'positive',
  },
  {
    id: 'int_17',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_erp_tareas',
    accountId: 'acc_ferreteria_del_sur',
    contactId: 'ctc_ferreteria_hector',
    type: 'call',
    title: 'Primer contacto sin agenda definida',
    content:
      'Héctor atendió 4 minutos, dijo que lo tiene en cabeza pero sin fecha. Queda como tarea fechar una conversación de descubrimiento.',
    authorId: 'usr_lucas_romero',
    createdAt: '2026-09-25T17:00:00Z',
    sentimentRating: 'negative',
  },
];

/* -------------------------------------------------------------------------- */
/* Tareas pendientes                                                           */
/* -------------------------------------------------------------------------- */

export const INITIAL_TASKS: SalesTask[] = [
  {
    id: 'tsk_01',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_pedidos_b2b_farma',
    contactId: 'ctc_farma_valentina',
    title: 'Enviar propuesta v3 con el ROI actualizado y el SLA propuesto',
    dueDate: '2026-10-06',
    completed: false,
    priority: 'urgent',
    assignedToId: 'usr_sofia_albarracin',
  },
  {
    id: 'tsk_02',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_portal_distribuidores',
    contactId: 'ctc_carrasco_diego',
    title: 'Llamar a Diego y aplicar el playbook de competencia (comparación de TCO)',
    dueDate: '2026-10-06',
    completed: false,
    priority: 'urgent',
    assignedToId: 'usr_lucas_romero',
  },
  {
    id: 'tsk_03',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_cold_chain_tracking',
    contactId: 'ctc_nordeste_marco',
    title: 'Agendar sesión técnica con IT para definir el contrato de datos',
    dueDate: '2026-10-07',
    completed: false,
    priority: 'high',
    assignedToId: 'usr_sofia_albarracin',
  },
  {
    id: 'tsk_04',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_erp_tareas',
    contactId: 'ctc_ferreteria_hector',
    title: 'Enviar propuesta de piloto pagada de 6 semanas a Héctor',
    dueDate: '2026-10-08',
    completed: false,
    priority: 'normal',
    assignedToId: 'usr_lucas_romero',
  },
  {
    id: 'tsk_05',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_pedidos_b2b_farma',
    contactId: 'ctc_farma_valentina',
    title: 'Preparar el comité de negociación: MSA, SLA y plan de cutover',
    dueDate: '2026-10-09',
    completed: false,
    priority: 'high',
    assignedToId: 'usr_sofia_albarracin',
  },
  {
    id: 'tsk_06',
    tenantId: 'ten_apex_logistics',
    contactId: 'ctc_farma_andres',
    title: 'Cerrar el QBR trimestral de Farma Andina y proponer los próximos hitos',
    dueDate: '2026-10-09',
    completed: false,
    priority: 'normal',
    assignedToId: 'usr_sofia_albarracin',
  },
  {
    id: 'tsk_07',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_onboarding_vendedores',
    contactId: 'ctc_carrasco_paula',
    title: 'Sacar del stalled el deal de onboarding (11 días en negociación, SLA 10)',
    dueDate: '2026-10-06',
    completed: false,
    priority: 'high',
    assignedToId: 'usr_lucas_romero',
  },
  {
    id: 'tsk_08',
    tenantId: 'ten_apex_logistics',
    dealId: 'del_expansion_montevideo',
    contactId: 'ctc_nordeste_camila',
    title: 'Confirmar fecha de onboarding de la sucursal de Montevideo',
    dueDate: '2026-10-13',
    completed: false,
    priority: 'high',
    assignedToId: 'usr_sofia_albarracin',
  },
  {
    id: 'tsk_09',
    tenantId: 'ten_valo_fintech',
    contactId: 'ctc_banco_sandra',
    title: 'Pedir a Sandra el visto bueno de compliance para el sandbox',
    dueDate: '2026-10-12',
    completed: false,
    priority: 'normal',
    assignedToId: 'usr_micaela_orts',
  },
  {
    id: 'tsk_10',
    tenantId: 'ten_cortex_cloud',
    title: 'Reactivar cuentas sin actividad en 45 días y pedir referencias',
    dueDate: '2026-10-10',
    completed: false,
    priority: 'normal',
    assignedToId: 'usr_gonzalo_paz',
  },
];

/* -------------------------------------------------------------------------- */
/* Playbooks de objeciones                                                     */
/* -------------------------------------------------------------------------- */

export const INITIAL_PLAYBOOKS: ObjectionPlaybook[] = [
  {
    id: 'pb_presupuesto_congelado',
    title: 'Presupuesto congelado: "no hay partida este año"',
    category: 'Presupuesto',
    customerObjection:
      'Nos gustaría avanzar, pero el presupuesto de este año ya está cerrado y cerrado. Volvemos a hablar en enero.',
    rootCause:
      'No es un no de valor, es un no de fondos o de momento de aprobación. La compra necesita una partida que el interlocutor no puede mover solo. Si el vendedor contesta con descuento, regala margen y además deja intacto el bloqueo real: el dinero existe pero está en otro período o en otra persona.',
    counterStrategy:
      'Separar el no del momento: (1) reducir el monto de entrada con un piloto o una fase 1 acotada que quepa en el presupuesto ya aprobado; (2) poner sobre la mesa el costo de no hacer nada con un número que el cliente ya tiene; (3) mapear quién libera presupuesto y construir la ruta de aprobación antes de la próxima reunión. Regla dura: no ofrecer descuento hasta saber si el bloqueo es de monto o de proceso.',
    battleTestedScript: `1. Aceptar y quitar la presión: "Perfecto, gracias por decirlo claro. Ningún problema es que el presupuesto esté cerrado."
2. Calificar el motivo antes de proponer nada: "¿Es que no hay partida este año, o es que la partida que hay es más chica de lo que necesita este proyecto? Son dos salidas distintas."
3. Si es monto: Offering anclar el piloto. "Si arrancamos con un piloto de 6 semanas en una planta, el número entra en el presupuesto operativo que ya aprobaron, sin pasar por el committee de capital."
4. Si es proceso: mapeo de la ruta. "¿Quién más tiene que firmar para que esa partida se mueva? Los tres de siempre, y el que suele frenarla no es el área de TI."
5. Cerrar con fecha, no con urgencia: "Dejemos calendarizado el 12 para revisar el piloto con tu controller. Si en esa reunión no hay fecha, al menos lo decidimos con el número a la vista."`,
    proofPoints: [
      'El 62% de los deals B2B medianos perdidos por presupuesto se pierden por no tener la ruta de aprobación mapeada.',
      'Los pilotos pagados de 6 semanas se aprueban 3.1 veces más rápido que las propuestas anuales.',
      'El descuento promedio del 18% no movió la fecha de cierre en ningún caso; el piloto recortado sí.',
    ],
  },
  {
    id: 'pb_competencia_mas_barata',
    title: 'La competencia más barata (o el "ya lo tenemos instalado")',
    category: 'Competencia',
    customerObjection:
      'El otro proveedor nos cobra la mitad y además ya está instalado. Si sale bien, ¿por qué cambiar?',
    rootCause:
      'El cliente está comparando precio contra precio contra un alcance mal definido. La mayor parte del descuento de la competencia vive en cosas que todavía no se midieron: integraciones, cumplimiento normativo, soporte con SLA, costos de migración. El cliente compara la lista, no el costo total.',
    counterStrategy:
      'No competir por precio: reabrir el alcance. Pedir el contrato o el pliego del competidor y hacer una comparación de costo total a 3 años, línea por línea. Anclar el costo del cambio (migración, downtime, riesgo de proveedor) y el riesgo de un proveedor que puede desaparecer. Ofrecer piloto pagado y luego escalar por volumen en vez de descontar.',
    battleTestedScript: `1. No discutir precio todavía: "Con gusto lo comparamos, pero para que la comparación sea útil necesito el pliego o el contrato de ellos, así miramos las mismas líneas."
2. Ampliar la mesa: "¿Qué tiene que incluir el precio de ellos para que ustedes lo aprueben internamente?" — la respuesta revela líneas que nunca se cotizaron.
3. Poner el costo del cambio sobre la mesa: "El reemplazo no es solo la licencia. Es la migración, los dos meses de operación en paralelo y el riesgo de que ellos dejen de existir. Pongamos ambos números en la misma hoja."
4. Ofrecer el piloto pagado como puente: "Le proponemos 6 semanas pagadas sobre un alcance medido. Al final comparan con datos reales, no con propuestas."
5. Cierra con evidencia, no con confianza: "Este cliente tenía el mismo perfil y pasó de tres proveedores a uno. Le comparto el número, no la historia."`,
    proofPoints: [
      'El 71% del descuento de la competencia queda en integraciones y cumplimiento, no en la funcionalidad visible.',
      'El costo de migración representa entre 3 y 5 meses de fee del incumbent: suele ser mayor que el ahorro anual del descuento.',
      'Clientes que corrieron piloto pagado antes de decidir cerraron 2.4 veces más que los que esperaron por precio.',
    ],
  },
  {
    id: 'pb_no_es_prioridad',
    title: 'No es prioridad este trimestre',
    category: 'Timing / Prioridad',
    customerObjection:
      'Nos gustaría, pero no es prioridad para este trimestre. Hay otras cosas en el roadmap que pesan más.',
    rootCause:
      'Es una falta de prioridad de inventario mental, no un rechazo: el cliente no ve urgencia porque el problema todavía no duele lo suficiente, o hay otra iniciativa consumiendo el foco y el presupuesto. Sin fecha, el deal se enfría y vuelve en 9 meses cuando ya no queda contexto.',
    counterStrategy:
      'Convertir "no es prioridad" en fecha: (1) acordar una revisión calendarizada con criterio de entrada claro; (2) atar la iniciativa a un evento que el cliente ya tiene, como cierre fiscal, auditoría, renovación de contrato o onboarding; (3) bajar el costo de entrada con un diagnóstico corto y pagado en vez de un proyecto completo; (4) identificar a qué métrica del sponsor sirve esto.',
    battleTestedScript: `1. Validar sin ironía: "Tiene todo el sentido, si el roadmap está lleno. ¿Qué es lo que tiene prioridad hoy?"
2. Preguntar por el evento, no por el interés: "¿Hay algo en el calendario que los obligue a resolver esto: cierre, auditoría, renovación de contrato? Si hay fecha, arrancamos para llegar."
3. Reducir la entrada: "En lugar del proyecto completo, les propongo un diagnóstico de 2 semanas que les da el número. Si el número no convence, no pasa nada."
4. Atar a la métrica del sponsor: "¿Cuál es la métrica que hace que su año sea bueno? Lo armamos para que impacte eso y no para el backlog de sistemas."
5. Cerrar con fecha y con salida: "Lo dejamos para el 20. Si en esa reunión vemos que no era el momento, lo paramos sin compromiso y lo retomamos con el próximo ciclo."`,
    proofPoints: [
      'Los deals sin fecha de revisión explícita tienen 2.1 veces más probabilidad de caer en el trimestre siguiente.',
      'El diagnóstico corto y pagado convierte 4 de cada 10 deals "no prioritarios" en proyecto en 60 días.',
      'Las iniciativas atadas a un evento del calendario del cliente cierran 1.8 veces más rápido que las que no.',
    ],
  },
  {
    id: 'pb_riesgo_implementacion',
    title: 'Riesgo de implementación: "no podemos parar la operación"',
    category: 'Riesgo / Seguridad',
    customerObjection:
      'Nos gusta, pero migrar el sistema es arriesgado. No podemos parar la operación ni quedarnos con el primer incidente encima.',
    rootCause:
      'El miedo real no es al software: es a ser el responsable del primer incidente en producción. El equipo del cliente suele tener un proyecto de alto riesgo en curso y no quiere sumar exposición. La objeción es de riesgo percibido, no de capacidad técnica.',
    counterStrategy:
      'Pilotar en paralelo, no reemplazar. Plan de 6 semanas con rollback probado, migración en dos pasadas (histórico primero, altas después), ventana acordada fuera de los picos de operación, y SLA con penalidad por downtime. Poner al equipo del cliente como dueño de la cutover checklist, no al nuestro. Ofrecer un no-go explícito: si el piloto no llega a los KPIs, se corta sin penalidad.',
    battleTestedScript: `1. Nombrar el miedo: "Lo que está detrás de esto es no querer quedar como responsable del primer incidente. Vamos a resolver eso específicamente."
2. Cambiar el marco: "La primera fase no reemplaza nada: corre en paralelo con el sistema actual durante 6 semanas. El riesgo real es cero porque la operación no depende todavía de nosotros."
3. Ofrecer la salida: "Si en la semana 6 no llegamos a los KPIs que escribimos juntos, cortamos y quedan con su sistema como estaban. Sin penalidad y sin compromiso de continuidad."
4. Poner la checklist en manos del cliente: "La cutover checklist la firma el equipo de ustedes, no el nuestro. Si algo no cierra, no avanzamos."
5. Cerrar con SLA y ventana: "Dejamos por escrito el SLA con penalidad y la ventana de migración fuera de su pico de operación. ¿Les sirve así?"`,
    proofPoints: [
      'El rollout en paralelo con no-go sin penalidad eliminó la objeción en 7 de 8 oportunidades de la cartera.',
      'El SLA con penalidad por downtime pasó a ser argumento de venta, no concesión: 3 clientes lo pidieron ellos.',
      'Cero incidentes de producción en operaciones de 6 semanas o más sobre los procesos críticos del cliente.',
    ],
  },
  {
    id: 'pb_dependencia_tecnica',
    title: 'Dependencia técnica: el sistema actual manda',
    category: 'Riesgo / Seguridad',
    customerObjection:
      'Nuestro ERP heredado manda, y el integrator que ya tenemos es el único que puede tocar ese sistema. Si ellos no lo hacen, nosotros no podemos.',
    rootCause:
      'El cliente no tiene control sobre su propia capa de integración: el incumbent es dueño del acceso, del roadmap y del knowledge. El vendedor nuevo queda atascado en un callejón técnico sin salida, y el cliente está pagando esa dependencia sin verla como riesgo.',
    counterStrategy:
      'Convertir la dependencia en un contrato de API, no en una persona: (1) mapear el contrato de integración en una sesión de medio día con el incumbent sentado en la mesa; (2) escribir contra una capa de adaptadores propia, nunca contra el ERP; (3) certificado de salida firmado que deje claro quién mantiene qué al final; (4) poner el costo de no tener una segunda vía sobre la mesa. Nunca competir contra el integrator: darle el trabajo pesado y medible.',
    battleTestedScript: `1. Validar el límite sin pelear: "Perfecto, lo vamos a resolver así: no les vamos a pedir que su integrator cambie nada."
2. Reducir la dependencia: "Vamos a hablar con su ERP a través de un contrato de API documentado, con una capa de adaptadores nuestra. Si mañana cambian de integrator, el contrato sigue igual."
3. Incluir al incumbent: "Le proponemos una sesión de medio día con su integrator y el nuestro. Salimos con el contrato de integración por escrito, o con los huecos que hay que cerrar."
4. Poner la segunda vía sobre la mesa: "Hoy todo su reporting depende de una sola integración. Si esa se cae, ¿qué pasa? Eso vale, aunque no nos contraten."
5. Cerrar con el certificado de salida: "Ponemos por escrito qué mantenemos nosotros y qué queda a su cargo al final. Así nadie queda atrapado, incluido su integrator."`,
    proofPoints: [
      'El contrato de integración documentado en sesión de medio día reemplaza entre 3 y 6 semanas de idas y vueltas de información.',
      'La capa de adaptadores evitó en 5 de 5 casos el bloqueo por cambios del incumbent durante la implementación.',
      'El certificado de salida firmado eliminó el miedo del área de TI en las reuniones de aprobación.',
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* Plantillas de comunicación                                                 */
/* -------------------------------------------------------------------------- */

export const INITIAL_TEMPLATES: CommunicationTemplate[] = [
  {
    id: 'tpl_wa_primer_contacto',
    title: 'Primer contacto por WhatsApp (breve, con salida fácil)',
    channel: 'whatsapp',
    category: 'Primer Contacto',
    body: `Hola {{contacto_nombre}}, soy {{remitente}} de Apex Logistics. Estuve viendo el proceso de {{proceso_actual}} y tengo una idea concreta que normalmente ahorra unas horas por semana. ¿Te sirve una llamada de 10 minutos esta semana? Si no es el mejor momento, decime y lo dejamos para otro lado.`,
    variables: ['{{contacto_nombre}}', '{{remitente}}', '{{proceso_actual}}'],
  },
  {
    id: 'tpl_mail_primer_contacto',
    title: 'Primer contacto por email (diagnóstico corto como gancho)',
    channel: 'email',
    category: 'Primer Contacto',
    subject: '{{empresa}}: 20 minutos para cuantificar {{problema_concreto}}',
    body: `Hola {{contacto_nombre}}:

Vi que en {{empresa}} el seguimiento de {{proceso_actual}} sigue siendo manual. En empresas con un perfil parecido ese proceso consumía unas {{horas_mensuales}} horas al mes.

Te propongo una llamada de 20 minutos: te muestro el caso, y si tiene sentido armamos un diagnóstico corto de 2 semanas que da el número exacto. Sin compromiso y sin reemplazar nada.

Agenda: {{agenda_link}}

Saludos,
{{remitente}}
{{remitente_empresa}} | {{remitente_telefono}}`,
    variables: [
      '{{contacto_nombre}}',
      '{{empresa}}',
      '{{problema_concreto}}',
      '{{proceso_actual}}',
      '{{horas_mensuales}}',
      '{{agenda_link}}',
      '{{remitente}}',
      '{{remitente_empresa}}',
      '{{remitente_telefono}}',
    ],
  },
  {
    id: 'tpl_wa_seguimiento_propuesta',
    title: 'Seguimiento de propuesta por WhatsApp (2to1, sin adjuntos)',
    channel: 'whatsapp',
    category: 'Seguimiento de Propuesta',
    body: `Hola {{contacto_nombre}}, te escribo corto sobre la propuesta de {{valor}}. Resumen: cubre {{alcance_resumido}} y el retorno está en {{meses_retorno}} meses. Para avanzar la firma necesito dos cosas: la sesión técnica con {{equipo_tecnico}} y el visto bueno de {{area_aprobacion}}. ¿Te las coordino yo?`,
    variables: [
      '{{contacto_nombre}}',
      '{{valor}}',
      '{{alcance_resumido}}',
      '{{meses_retorno}}',
      '{{equipo_tecnico}}',
      '{{area_aprobacion}}',
    ],
  },
  {
    id: 'tpl_mail_seguimiento_propuesta',
    title: 'Seguimiento de propuesta por email (resumen ejecutivo + próximo paso único)',
    channel: 'email',
    category: 'Seguimiento de Propuesta',
    subject: '{{empresa}}: resumen de la propuesta y el próximo paso que necesitamos',
    body: `Hola {{contacto_nombre}}:

Te resumo la propuesta en tres puntos, para que no tengas que abrirla de nuevo:

1. Alcance de la fase 1: {{alcance_resumido}}
2. Inversión: {{valor}}, con el ROI en {{meses_retorno}} meses sobre los números que nos pasaste.
3. Lo único que falta para avanzar: {{proximo_paso}} con fecha {{fecha_reunion}}.

Adjunto el documento en PDF. Si el punto 3 lo podemos resolver en la llamada del {{fecha_reunion}}, cerramos en esa misma reunión.

Saludos,
{{remitente}}`,
    variables: [
      '{{contacto_nombre}}',
      '{{empresa}}',
      '{{alcance_resumido}}',
      '{{valor}}',
      '{{meses_retorno}}',
      '{{proximo_paso}}',
      '{{fecha_reunion}}',
      '{{remitente}}',
    ],
  },
  {
    id: 'tpl_wa_reactivacion_stalled',
    title: 'Reactivación de deal stalled por WhatsApp',
    channel: 'whatsapp',
    category: 'Reactivación de Stalled',
    body: `Hola {{contacto_nombre}}, te escribo porque {{dias_sin_contacto}} días sin novedades. No quiero insistirte: solo confirmo si {{deal_activo}} sigue en pie o si cambió la prioridad. Si cambió, ayudame a pasarlo al trimestre correcto y lo dejamos anotado. Si sigue igual, el paso que falta es {{proximo_paso}} y lo cerramos con una llamada de 10 minutos.`,
    variables: [
      '{{contacto_nombre}}',
      '{{dias_sin_contacto}}',
      '{{deal_activo}}',
      '{{proximo_paso}}',
    ],
  },
  {
    id: 'tpl_mail_cierre',
    title: 'Cierre por email: contrato y próximos pasos de onboarding',
    channel: 'email',
    category: 'Cierre',
    subject: 'Listo {{empresa}}: contrato firmado y arranque el {{fecha_inicio}}',
    body: `{{contacto_nombre}}, gracias por empujar esto hasta el final.

Adjunto el contrato firmado. Resumen de lo que sigue:

- Arranque: {{fecha_inicio}}
- Kickoff con {{equipo_cliente}}: {{fecha_kickoff}}
- Datos y accesos: los necesitamos antes del {{fecha_accesos}}
- Sponsor de fase 1 en tu lado: {{nombre_sponsor}} acompaña la puesta en marcha

Cualquier ajuste, escribime. Si todo está igual, confirmame el {{fecha_inicio}} y lo dejamos agendado.

Saludos,
{{remitente}}`,
    variables: [
      '{{contacto_nombre}}',
      '{{empresa}}',
      '{{fecha_inicio}}',
      '{{equipo_cliente}}',
      '{{fecha_kickoff}}',
      '{{fecha_accesos}}',
      '{{nombre_sponsor}}',
      '{{remitente}}',
    ],
  },
];
