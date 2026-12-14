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
  Product,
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
    title: 'Ejecutiva comercial senior',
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
    title: 'Ejecutivo comercial',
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
    title: 'Jefe de ventas',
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
    title: 'Jefe de ventas',
    quotaMonthly: 70000,
    maxActiveDeals: 10,
    availableHoursPerWeek: 40,
  },
];

/* -------------------------------------------------------------------------- */
/* Embudo de ventas (Etapas por defecto)                                      */
/* -------------------------------------------------------------------------- */

export const INITIAL_STAGES: Stage[] = [
  {
    id: 'stg_prospeccion_calificada',
    name: 'Primer contacto',
    order: 1,
    winProbability: 0.15,
    slaDays: 7,
    exitCriteria: [
      'Empresa con perfil confirmado (rubro, tamaño y zona)',
      'Contacto con poder de decisión identificado',
      'Primer contacto anotado en el historial',
    ],
  },
  {
    id: 'stg_descubrimiento_bant',
    name: 'Entender qué necesita',
    order: 2,
    winProbability: 0.3,
    slaDays: 10,
    exitCriteria: [
      'Necesidad real, presupuesto, quién decide y plazo relevados',
      'Problema medido en horas de trabajo o plata',
      'Impulsor interno identificado',
    ],
  },
  {
    id: 'stg_propuesta_roi',
    name: 'Propuesta',
    order: 3,
    winProbability: 0.55,
    slaDays: 14,
    exitCriteria: [
      'Propuesta económica enviada con retorno estimado claro',
      'Revisión técnica con el área de sistemas',
      'Reunión de presentación agendada con quien decide',
    ],
  },
  {
    id: 'stg_negociacion_legales',
    name: 'Negociación',
    order: 4,
    winProbability: 0.8,
    slaDays: 10,
    exitCriteria: [
      'Acuerdo comercial en revisión final por ambas partes',
      'Alcance y tiempos de respuesta acordados',
      'Confirmación verbal de cierre registrada',
    ],
  },
  {
    id: 'stg_cierre_ganado',
    name: 'Ganado',
    order: 5,
    winProbability: 1,
    slaDays: 0,
    exitCriteria: [
      'Acuerdo firmado o aprobado',
      'Monto y moneda confirmados',
      'Puesta en marcha agendada',
    ],
  },
  {
    id: 'stg_cierre_perdido',
    name: 'Perdido',
    order: 6,
    winProbability: 0,
    slaDays: 0,
    exitCriteria: [
      'Motivo de pérdida anotado',
      'Fecha tentativa para volver a hablar agendada (si corresponde)',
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
/* Guías de objeciones (Qué responder cuando dicen que no)                    */
/* -------------------------------------------------------------------------- */

export const INITIAL_PLAYBOOKS: ObjectionPlaybook[] = [
  {
    id: 'pb_presupuesto_congelado',
    title: 'Presupuesto frenado: "no hay partida este año"',
    category: 'Presupuesto',
    customerObjection:
      'Nos gustaría avanzar, pero el presupuesto de este año ya está cerrado. Volvemos a hablar en enero.',
    rootCause:
      'No es un rechazo al servicio, es un freno de fondos o de momento de aprobación. La compra necesita una partida que esa persona no puede mover sola. Si bajás el precio de entrada sin preguntar, regalás margen y dejás intacto el bloqueo real: la plata existe pero está en otro período o la libera otra área.',
    counterStrategy:
      'Separar el no del momento: (1) achicar el monto inicial con una prueba piloto o una primera etapa acotada que entre en los gastos operativos ya aprobados; (2) calcular juntos cuánto les cuesta seguir como están hoy; (3) preguntar quién más firma para destrabar el gasto antes de la próxima reunión. Regla clave: no ofrecer descuento hasta saber si el freno es por monto o por trámite interno.',
    battleTestedScript: `1. Aceptar y sacar presión: "Perfecto, gracias por decirlo directo. Es súper entendible que el presupuesto anual ya esté cerrado."
2. Entender el freno antes de proponer: "¿Es que no queda partida para este año, o que el monto de la propuesta supera lo que pueden aprobar directo desde tu área? Porque se resuelven distinto."
3. Si es por monto: Proponé empezar con una prueba piloto. "Si arrancamos con una prueba piloto de 6 semanas en una sola sucursal, el monto entra como gasto operativo del mes sin pasar por directorio."
4. Si es por trámite interno: identificar quién decide. "¿Quién más tiene que dar el visto bueno para mover esa partida? Armemos un resumen de una carilla con el ahorro para que lo vea administración."
5. Cerrar con fecha concreta: "Dejemos agendado el martes 12 para revisar los números de la prueba piloto con administración. Si ahí vemos que no cierra, lo pasamos a enero con todo listo."`,
    proofPoints: [
      'El 62% de los negocios pymes frenados por presupuesto se caen por no preguntar cómo se aprueba el gasto internamente.',
      'Las pruebas piloto de 6 semanas se aprueban 3 veces más rápido que un contrato anual completo.',
      'Bajar el precio un 18% de entrada rara vez acelera la firma; achicar el alcance inicial sí.',
    ],
  },
  {
    id: 'pb_competencia_mas_barata',
    title: 'La competencia cobra más barato (o "ya tenemos otro sistema")',
    category: 'Competencia',
    customerObjection:
      'El otro proveedor nos cobra la mitad y además ya lo tenemos andando. ¿Para qué vamos a cambiar?',
    rootCause:
      'El cliente compara el abono mensual contra un alcance distinto. La diferencia de precio casi siempre esconde cosas que el otro presupuesto no incluye: puesta en marcha, soporte rápido por WhatsApp, integraciones o recargos por usuario. El cliente mira el abono básico, no lo que termina pagando en el año.',
    counterStrategy:
      'No pelear por precio en el aire: abrir el detalle. Pedir el presupuesto de la competencia para comparar renglón por renglón qué incluye cada uno en 12 meses. Mostrar cuánto cuesta quedarse con algo a mitad de camino y ofrecer una prueba medida de 6 semanas antes de que tomen una decisión larga.',
    battleTestedScript: `1. No discutir el número en el aire: "Mirémoslo juntos con total confianza. Para que la comparación te sirva, revisemos qué incluye ese presupuesto renglón por renglón."
2. Destapar costos ocultos: "¿Ese valor ya les incluye la puesta en marcha, la carga de datos iniciales y el soporte directo cuando algo se traba?" — ahí suelen aparecer los adicionales.
3. Poner en valor el tiempo del equipo: "Más allá de la cuota mensual, fijémonos cuántas horas por semana les ahorra a tu gente tener todo integrado sin cargar planillas dos veces."
4. Proponer una prueba real: "Hagamos 6 semanas sobre un sector concreto. Al terminar, comparan con resultados reales de su propia operación y no solo con promesas."
5. Cerrar con un caso parecido: "Una distribuidora del mismo rubro estaba igual y en dos meses recuperó la diferencia solo en horas de carga administrativa. Te paso el contacto para que les preguntes directo."`,
    proofPoints: [
      'En 7 de cada 10 presupuestos bajos, la diferencia real está en soporte, capacitación e integraciones cobradas aparte.',
      'Las horas de retrabajo manual del equipo suelen costar más por mes que toda la diferencia de abono.',
      'Los clientes que prueban 6 semanas con datos reales eligen quedarse en más del 80% de los casos.',
    ],
  },
  {
    id: 'pb_no_es_prioridad',
    title: 'No es prioridad ahora ("estamos tapados de trabajo")',
    category: 'Timing / Prioridad',
    customerObjection:
      'Nos interesa, pero este mes estamos tapados con mil temas urgentes. Hablemos más adelante.',
    rootCause:
      'El cliente siente que implementar algo nuevo le va a dar más trabajo del que le saca hoy. Si el negocio queda sin fecha clara, se enfría y a los seis meses hay que empezar de cero.',
    counterStrategy:
      'Sacar la carga de implementación de los hombros del cliente: (1) ofrecer encargarnos nosotros de la carga inicial para que su equipo no pierda tiempo; (2) atar el arranque a una fecha real del negocio (temporada alta, balance, apertura de sucursal); (3) dejar una fecha fija en el calendario para volver a hablar.',
    battleTestedScript: `1. Empatizar de verdad: "Te entiendo perfecto, cuando la operación quema nadie quiere sumarse un dolor de cabeza más."
2. Quitarles el peso operativo: "Justamente por eso la carga inicial de datos la hacemos nosotros con lo que ya tengan en Excel, sin sacarle tiempo a tu equipo."
3. Conectar con su calendario: "¿Cuándo tienen el próximo pico fuerte de ventas o cierre importante? Si arrancamos liviano dos semanas antes, llegan a esa fecha con todo ordenado."
4. Achicar el primer paso: "En vez de mover toda la empresa ahora, dediquémosle 30 minutos a dejar listo un solo sector."
5. Agendar fecha concreta: "Dejemos agendado el jueves 20 a las 10 hs para revisarlo 15 minutos. Si ese día siguen hasta las manos, lo corremos sin compromiso."`,
    proofPoints: [
      'Los negocios sin una próxima fecha agendada tienen el doble de chance de enfriarse definitivamente.',
      'Cuando el proveedor absorbe la carga inicial de planillas, 4 de cada 10 clientes "sin tiempo" arrancan en el mismo mes.',
      'Atar la puesta en marcha a una fecha clave del cliente acelera la decisión casi al doble.',
    ],
  },
  {
    id: 'pb_riesgo_implementacion',
    title: 'Miedo al cambio: "no podemos frenar la operación"',
    category: 'Riesgo / Seguridad',
    customerObjection:
      'Me gusta, pero cambiar el sistema en medio del trabajo diario es peligroso. No podemos frenar la calle ni la facturación.',
    rootCause:
      'El miedo real no es a la herramienta: es a que algo falle el lunes a la mañana y la culpa recaiga sobre quien decidió el cambio. La objeción es de tranquilidad operativa.',
    counterStrategy:
      'Arrancar en paralelo sin apagar lo anterior. Plan de 6 semanas donde lo nuevo convive con lo actual hasta que todo el equipo esté seguro, migración fuera del horario pico y cláusula de salida sin multa si no se cumplen los objetivos acordados.',
    battleTestedScript: `1. Dar tranquilidad de entrada: "Coincido cien por ciento: bajo ningún punto de vista se puede frenar la venta ni la operación diaria."
2. Explicar el arranque en paralelo: "La primera etapa no apaga nada de lo que usan hoy: corre en paralelo durante 6 semanas. Tu operación nunca queda atada a algo sin probar."
3. Garantía de salida limpia: "Si a la sexta semana no cumplimos los tiempos que firmamos juntos, damos marcha atrás sin multa ni ataduras."
4. Darles el control del pase a producción: "El visto bueno para pasar todo al sistema nuevo lo firma el responsable de tu equipo recién cuando esté cómodo."
5. Acordar horarios tranquilos: "Toda la carga fuerte la hacemos fuera de su horario pico y con soporte nuestro conectado en vivo. ¿Así se quedan tranquilos?"`,
    proofPoints: [
      'El arranque en paralelo con salida sin multa destrabó 7 de cada 8 negocios donde había miedo a frenar la operación.',
      'El compromiso de respuesta rápida por escrito pasa de ser una duda a ser el motivo por el que nos eligen.',
      'Cero frenos operativos en puestas en marcha escalonadas por sucursal o sector.',
    ],
  },
  {
    id: 'pb_dependencia_tecnica',
    title: 'Traba de sistemas: "dependemos del programador actual"',
    category: 'Riesgo / Seguridad',
    customerObjection:
      'Todo pasa por nuestro sistema viejo y el proveedor que lo maneja es el único que puede tocarlo. Si ellos no quieren, no podemos.',
    rootCause:
      'El cliente siente que está atado de manos a su proveedor técnico actual y teme que un cruce entre proveedores le genere un problema.',
    counterStrategy:
      'No chocar con el proveedor actual: facilitarle todo. Trabajar con importación/exportación simple o conectores propios que no toquen el corazón de su sistema, y ofrecer una reunión corta de 30 minutos entre técnicos para dejar claro que no les vamos a dar trabajo extra.',
    battleTestedScript: `1. Sacar el conflicto de la mesa: "Quedate tranquilo, no les vamos a pedir que cambien su sistema central ni vamos a chocar con su gente de sistemas."
2. Mostrar independencia técnica: "Nos conectamos por afuera usando archivos estándar o nuestra propia pasarela. Si mañana cambian de sistema, todo sigue andando igual."
3. Sumar al técnico actual como aliado: "Armemos una llamada de 20 minutos con su técnico para mostrarle que no tiene que programar nada nuevo de su lado."
4. Mostrar el valor de tener respaldo: "Además, hoy toda su información comercial depende de una sola llave. Tener esto ordenado les da respaldo propio ante cualquier imprevisto."
5. Dejar responsabilidades por escrito: "Dejamos firmado qué mantenemos nosotros y qué queda igual que hoy, para que nadie tenga sorpresas."`,
    proofPoints: [
      'Una charla técnica de 20 minutos ahorra semanas de teléfonos descompuestos entre áreas.',
      'Conectar sin tocar el sistema base evitó bloqueos técnicos en el 100% de las implementaciones del último año.',
      'Dejar por escrito que el proveedor actual no suma carga operativa destraba la resistencia del área técnica.',
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* Mensajes listos para enviar (Plantillas de comunicación)                   */
/* -------------------------------------------------------------------------- */

export const INITIAL_TEMPLATES: CommunicationTemplate[] = [
  {
    id: 'tpl_wa_primer_contacto',
    title: 'Primer contacto por WhatsApp (corto y al hueso)',
    channel: 'whatsapp',
    category: 'Primer Contacto',
    body: `Hola {{contacto_nombre}}, ¿cómo estás? Soy {{remitente}} de {{remitente_empresa}}. Estuve viendo cómo manejan hoy {{proceso_actual}} en {{empresa}} y tenemos una forma muy simple de ahorrarles varias horas por semana. ¿Te sirve que hablemos 10 minutos esta semana? Si estás a mil, decime y te escribo más adelante.`,
    variables: ['{{contacto_nombre}}', '{{remitente}}', '{{remitente_empresa}}', '{{proceso_actual}}', '{{empresa}}'],
  },
  {
    id: 'tpl_mail_primer_contacto',
    title: 'Primer contacto por correo (propuesta de relevamiento corto)',
    channel: 'email',
    category: 'Primer Contacto',
    subject: '{{empresa}}: idea concreta para agilizar {{proceso_actual}}',
    body: `Hola {{contacto_nombre}}:

Vi que en {{empresa}} están creciendo fuerte y muchas veces el seguimiento de {{proceso_actual}} se vuelve pesado de llevar a mano. En empresas parecidas del rubro, ordenar eso les liberó unas {{horas_mensuales}} horas al mes.

Te propongo una llamada corta de 15 minutos esta semana: te muestro cómo lo resolvimos en otros clientes y vemos si aplica a la realidad de ustedes, sin compromiso.

¿Te queda bien el jueves a la mañana?

Un abrazo,
{{remitente}}
{{remitente_empresa}} | {{remitente_telefono}}`,
    variables: [
      '{{contacto_nombre}}',
      '{{empresa}}',
      '{{proceso_actual}}',
      '{{horas_mensuales}}',
      '{{remitente}}',
      '{{remitente_empresa}}',
      '{{remitente_telefono}}',
    ],
  },
  {
    id: 'tpl_wa_seguimiento_propuesta',
    title: 'Seguimiento de propuesta por WhatsApp (resumen claro)',
    channel: 'whatsapp',
    category: 'Seguimiento de Propuesta',
    body: `Hola {{contacto_nombre}}, ¿todo bien? Te escribo cortito por la propuesta de {{valor}} para {{empresa}}. En resumen: incluye {{alcance_resumido}} y se paga sola en unos {{meses_retorno}} meses. Para avanzar solo nos faltaría coordinar una charla breve con {{area_aprobacion}}. ¿Querés que la agendemos para esta semana?`,
    variables: [
      '{{contacto_nombre}}',
      '{{valor}}',
      '{{empresa}}',
      '{{alcance_resumido}}',
      '{{meses_retorno}}',
      '{{area_aprobacion}}',
    ],
  },
  {
    id: 'tpl_mail_seguimiento_propuesta',
    title: 'Seguimiento de propuesta por correo (resumen en 3 puntos)',
    channel: 'email',
    category: 'Seguimiento de Propuesta',
    subject: '{{empresa}}: resumen de la propuesta y próximo paso',
    body: `Hola {{contacto_nombre}}:

Te paso en limpio los 3 puntos clave de la propuesta para que los tengas a mano sin abrir todo el documento:

1. Qué incluye esta primera etapa: {{alcance_resumido}}
2. Inversión: {{valor}}, con recupero estimado en {{meses_retorno}} meses.
3. Próximo paso para arrancar: {{proximo_paso}} el {{fecha_reunion}}.

Si te parece bien, confirmame el horario del {{fecha_reunion}} y ya dejamos todo listo.

Saludos,
{{remitente}}
{{remitente_empresa}}`,
    variables: [
      '{{contacto_nombre}}',
      '{{empresa}}',
      '{{alcance_resumido}}',
      '{{valor}}',
      '{{meses_retorno}}',
      '{{proximo_paso}}',
      '{{fecha_reunion}}',
      '{{remitente}}',
      '{{remitente_empresa}}',
    ],
  },
  {
    id: 'tpl_wa_reactivacion_stalled',
    title: 'Reactivar negocio frenado por WhatsApp (sin presionar)',
    channel: 'whatsapp',
    category: 'Reactivación',
    body: `Hola {{contacto_nombre}}, ¿cómo va todo? Te escribo porque hace {{dias_sin_contacto}} días no hablamos sobre {{deal_activo}}. Cero presión: solo quería saber si sigue en carpeta para este mes o si preferís que lo pasemos más adelante. Si sigue firme, el único paso pendiente es {{proximo_paso}} y lo resolvemos en 10 minutos.`,
    variables: [
      '{{contacto_nombre}}',
      '{{dias_sin_contacto}}',
      '{{deal_activo}}',
      '{{proximo_paso}}',
    ],
  },
  {
    id: 'tpl_mail_cierre',
    title: 'Bienvenida y puesta en marcha por correo',
    channel: 'email',
    category: 'Cierre',
    subject: '¡Arrancamos {{empresa}}! Próximos pasos para el {{fecha_inicio}}',
    body: `Hola {{contacto_nombre}}, ¡muchas gracias por la confianza!

Ya dejamos todo confirmado de nuestro lado. Te resumo cómo arrancamos:

- Fecha de inicio: {{fecha_inicio}}
- Reunión de arranque con {{equipo_cliente}}: {{fecha_reunion}}
- Referente del proyecto de tu lado: {{contacto_nombre}}

Cualquier duda escribime directo por acá o al WhatsApp. ¡Vamos con todo!

Un abrazo,
{{remitente}}
{{remitente_empresa}}`,
    variables: [
      '{{contacto_nombre}}',
      '{{empresa}}',
      '{{fecha_inicio}}',
      '{{equipo_cliente}}',
      '{{fecha_reunion}}',
      '{{remitente}}',
      '{{remitente_empresa}}',
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* Catálogo Bimonetario (Productos y Servicios ARS / USD)                     */
/* -------------------------------------------------------------------------- */

export const INITIAL_PRODUCTS: Product[] = [
  // Apex Logistics LATAM
  {
    id: 'prd_apex_wms_core',
    tenantId: 'ten_apex_logistics',
    sku: 'WMS-CORE-01',
    name: 'Licencia WMS Core — Gestión de Depósitos',
    category: 'Software y Licencias',
    unit: 'Licencia / mes',
    price: 1850,
    currency: 'USD',
    ivaRate: 21,
    active: true,
    description: 'Control de stock por lote, ubicaciones, picking con colectora y despacho.',
  },
  {
    id: 'prd_apex_rutas_ia',
    tenantId: 'ten_apex_logistics',
    sku: 'RUT-OPT-02',
    name: 'Módulo de Optimización de Rutas y Flota',
    category: 'Software y Licencias',
    unit: 'Abono mensual',
    price: 1200,
    currency: 'USD',
    ivaRate: 21,
    active: true,
    description: 'Armado automático de hojas de ruta, seguimiento GPS y ventanas de entrega.',
  },
  {
    id: 'prd_apex_iot_frio',
    tenantId: 'ten_apex_logistics',
    sku: 'IOT-FRIO-10',
    name: 'Kit Sensores IoT Cadena de Frío (x6 cámaras)',
    category: 'Hardware y Sensores',
    unit: 'Kit completo',
    price: 4200,
    currency: 'USD',
    ivaRate: 10.5,
    active: true,
    description: 'Sensores calibrados con alertas en tiempo real por WhatsApp y tablero histórico.',
  },
  {
    id: 'prd_apex_impl_erp',
    tenantId: 'ten_apex_logistics',
    sku: 'IMP-ERP-04',
    name: 'Implementación e Integración con ERP (SAP / Tango / Bejerman)',
    category: 'Implementación',
    unit: 'Proyecto',
    price: 7500,
    currency: 'USD',
    ivaRate: 21,
    active: true,
    description: 'Conectores bidireccionales de remitos, facturas y órdenes de compra sin downtime.',
  },
  {
    id: 'prd_apex_soporte_ar',
    tenantId: 'ten_apex_logistics',
    sku: 'SOP-PYM-05',
    name: 'Abono Soporte Operativo 24/7 y Capacitación Local',
    category: 'Soporte y Abonos',
    unit: 'Abono mensual',
    price: 980000,
    currency: 'ARS',
    ivaRate: 21,
    active: true,
    description: 'Mesa de ayuda en horario comercial extendido, guardias críticas y onboarding de choferes.',
  },
  {
    id: 'prd_apex_auditoria_ar',
    tenantId: 'ten_apex_logistics',
    sku: 'CON-LOG-06',
    name: 'Relevamiento y Auditoría de Mermas en Depósito',
    category: 'Consultoría',
    unit: 'Jornada técnica',
    price: 620000,
    currency: 'ARS',
    ivaRate: 21,
    active: true,
    description: 'Visita presencial en planta con diagnóstico de tiempos muertos y plan de mejora.',
  },
  {
    id: 'prd_apex_export_uy',
    tenantId: 'ten_apex_logistics',
    sku: 'EXP-LAT-07',
    name: 'Consultoría Regional de Expansión (Exportación de Servicios)',
    category: 'Consultoría',
    unit: 'Proyecto',
    price: 3400,
    currency: 'USD',
    ivaRate: 0,
    active: true,
    description: 'Servicios profesionales prestados para sucursales del exterior (Factura E exenta).',
  },
  // Valo FinTech Corp
  {
    id: 'prd_valo_motor_riesgo',
    tenantId: 'ten_valo_fintech',
    sku: 'VLO-RSK-01',
    name: 'Motor de Scoring Crediticio B2B',
    category: 'Software y Licencias',
    unit: 'Abono mensual',
    price: 2600,
    currency: 'USD',
    ivaRate: 21,
    active: true,
    description: 'Evaluación automática de CUIT, BCRA y balances en menos de 15 segundos.',
  },
  {
    id: 'prd_valo_onboarding_ar',
    tenantId: 'ten_valo_fintech',
    sku: 'VLO-KYC-02',
    name: 'Paquete Validación KYC / Legajo Digital (500 consultas)',
    category: 'Soporte y Abonos',
    unit: 'Pack mensual',
    price: 1450000,
    currency: 'ARS',
    ivaRate: 21,
    active: true,
    description: 'Verificación de identidad societaria, constancia ARCA y firma electrónica.',
  },
  // Cortex Cloud Solutions
  {
    id: 'prd_cortex_cloud_suite',
    tenantId: 'ten_cortex_cloud',
    sku: 'CTX-CLD-01',
    name: 'Plataforma Cortex Observability & FinOps',
    category: 'Software y Licencias',
    unit: 'Suscripción / mes',
    price: 1490,
    currency: 'USD',
    ivaRate: 21,
    active: true,
    description: 'Monitoreo multi-nube, alertas de costos AWS/GCP y tableros ejecutivos.',
  },
  {
    id: 'prd_cortex_migracion_ar',
    tenantId: 'ten_cortex_cloud',
    sku: 'CTX-MIG-02',
    name: 'Horas de Arquitectura y Migración Cloud',
    category: 'Implementación',
    unit: 'Pack 20 hs',
    price: 1850000,
    currency: 'ARS',
    ivaRate: 21,
    active: true,
    description: 'Equipo senior de infraestructura para migración sin interrupción operativa.',
  },
];

