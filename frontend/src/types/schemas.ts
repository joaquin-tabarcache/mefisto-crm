import { z } from 'zod';

export const UserRoleSchema = z.enum(['director', 'manager', 'rep', 'admin']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const TenantSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  industry: z.string(),
  currency: z.string().default('USD'),
  plan: z.enum(['Growth', 'Enterprise', 'Scale']),
  logoColor: z.string(),
});
export type Tenant = z.infer<typeof TenantSchema>;

export const UserSchema = z.object({
  id: z.string().min(1),
  tenantId: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email(),
  avatar: z.string(),
  role: UserRoleSchema,
  title: z.string(),
  quotaMonthly: z.number().nonnegative(),
  maxActiveDeals: z.number().int().positive(),
  availableHoursPerWeek: z.number().positive(),
});
export type User = z.infer<typeof UserSchema>;

export const DecisionRoleSchema = z.enum([
  'decision_maker',
  'champion',
  'influencer',
  'blocker',
  'user',
]);
export type DecisionRole = z.infer<typeof DecisionRoleSchema>;

export const ContactSentimentSchema = z.enum(['positive', 'neutral', 'skeptical']);
export type ContactSentiment = z.infer<typeof ContactSentimentSchema>;

export const ContactSchema = z.object({
  id: z.string().min(1),
  tenantId: z.string().min(1),
  accountId: z.string().min(1),
  name: z.string().min(1),
  role: z.string(),
  email: z.string(),
  phone: z.string(),
  decisionRole: DecisionRoleSchema.default('user'),
  sentiment: ContactSentimentSchema.default('neutral'),
  lastContactDate: z.string(),
  notes: z.string().optional(),
});
export type Contact = z.infer<typeof ContactSchema>;

export const AccountTierSchema = z.enum(['Enterprise', 'Mid-Market', 'Growth']);
export type AccountTier = z.infer<typeof AccountTierSchema>;

export const AccountSchema = z.object({
  id: z.string().min(1),
  tenantId: z.string().min(1),
  name: z.string().min(1),
  industry: z.string(),
  employeeCount: z.number().int().nonnegative().default(0),
  annualRevenue: z.number().nonnegative().default(0),
  tier: AccountTierSchema.default('Growth'),
  healthScore: z.number().min(0).max(100).default(70),
  website: z.string().default(''),
  assignedRepId: z.string(),
  cuit: z.string().optional(),
  city: z.string().optional(),
  province: z.string().optional(),
});
export type Account = z.infer<typeof AccountSchema>;

export const StageSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  order: z.number().int().nonnegative(),
  winProbability: z.number().min(0).max(1),
  slaDays: z.number().int().nonnegative(),
  exitCriteria: z.array(z.string()).default([]),
});
export type Stage = z.infer<typeof StageSchema>;

export const DealPrioritySchema = z.enum(['low', 'medium', 'high']);
export type DealPriority = z.infer<typeof DealPrioritySchema>;

export const DealSchema = z.object({
  id: z.string().min(1),
  tenantId: z.string().min(1),
  accountId: z.string().min(1),
  contactId: z.string().optional(),
  title: z.string().min(1),
  value: z.number().nonnegative(),
  stageId: z.string().min(1),
  assignedToId: z.string().min(1),
  expectedCloseDate: z.string(),
  daysInStage: z.number().int().nonnegative().default(0),
  calculatedProbability: z.number().min(0).max(100).default(50),
  priority: DealPrioritySchema.default('medium'),
  tags: z.array(z.string()).default([]),
  lossReason: z.string().optional(),
  isClosedWon: z.boolean().optional(),
  isClosedLost: z.boolean().optional(),
  currency: z.enum(['USD', 'ARS']).optional(),
  exchangeRate: z.number().positive().optional(),
});
export type Deal = z.infer<typeof DealSchema>;

export const InteractionTypeSchema = z.enum(['email', 'call', 'whatsapp', 'meeting', 'note']);
export type InteractionType = z.infer<typeof InteractionTypeSchema>;

export const InteractionSentimentSchema = z.enum(['positive', 'neutral', 'negative']);
export type InteractionSentiment = z.infer<typeof InteractionSentimentSchema>;

export const InteractionSchema = z.object({
  id: z.string().min(1),
  tenantId: z.string().min(1),
  dealId: z.string().optional(),
  accountId: z.string().min(1),
  contactId: z.string().optional(),
  type: InteractionTypeSchema,
  title: z.string().min(1),
  content: z.string(),
  authorId: z.string().min(1),
  createdAt: z.string(),
  sentimentRating: InteractionSentimentSchema.optional(),
});
export type Interaction = z.infer<typeof InteractionSchema>;

export const TaskPrioritySchema = z.enum(['urgent', 'high', 'normal']);
export type TaskPriority = z.infer<typeof TaskPrioritySchema>;

export const SalesTaskSchema = z.object({
  id: z.string().min(1),
  tenantId: z.string().min(1),
  dealId: z.string().optional(),
  contactId: z.string().optional(),
  title: z.string().min(1),
  dueDate: z.string(),
  completed: z.boolean().default(false),
  priority: TaskPrioritySchema.default('normal'),
  assignedToId: z.string().min(1),
});
export type SalesTask = z.infer<typeof SalesTaskSchema>;

export const ObjectionCategorySchema = z.enum([
  'Presupuesto',
  'Competencia',
  'Timing / Prioridad',
  'Decisión Colegiada',
  'Riesgo / Seguridad',
]);
export type ObjectionCategory = z.infer<typeof ObjectionCategorySchema>;

export const ObjectionPlaybookSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  category: ObjectionCategorySchema,
  customerObjection: z.string(),
  rootCause: z.string(),
  counterStrategy: z.string(),
  battleTestedScript: z.string(),
  proofPoints: z.array(z.string()).default([]),
});
export type ObjectionPlaybook = z.infer<typeof ObjectionPlaybookSchema>;

export const TemplateCategorySchema = z.enum([
  'Primer Contacto',
  'Seguimiento de Propuesta',
  'Reactivación',
  'Reactivación de Stalled',
  'Cierre',
]);
export type TemplateCategory = z.infer<typeof TemplateCategorySchema>;

export const CommunicationTemplateSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  channel: z.enum(['whatsapp', 'email']),
  category: TemplateCategorySchema,
  subject: z.string().optional(),
  body: z.string().min(1),
  variables: z.array(z.string()).default([]),
});
export type CommunicationTemplate = z.infer<typeof CommunicationTemplateSchema>;

export const EmployeeCapacityStatusSchema = z.enum(['safe', 'optimal', 'warning', 'overloaded']);
export type EmployeeCapacityStatus = z.infer<typeof EmployeeCapacityStatusSchema>;

export const EmployeeCapacityMetricsSchema = z.object({
  user: UserSchema,
  activeDealsCount: z.number().int().nonnegative(),
  totalPipelineValue: z.number().nonnegative(),
  weightedPipelineValue: z.number().nonnegative(),
  quotaAttainmentPercentage: z.number().nonnegative(),
  capacityUtilizationPercentage: z.number().nonnegative(),
  status: EmployeeCapacityStatusSchema,
  averageWinRate: z.number().min(0).max(100),
  stalledDealsCount: z.number().int().nonnegative(),
});
export type EmployeeCapacityMetrics = z.infer<typeof EmployeeCapacityMetricsSchema>;

export const ProductIvaRateSchema = z.union([z.literal(21), z.literal(10.5), z.literal(0)]);
export type ProductIvaRate = z.infer<typeof ProductIvaRateSchema>;

export const ProductSchema = z.object({
  id: z.string().min(1),
  tenantId: z.string().min(1),
  sku: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  unit: z.string().min(1).default('Unidad'),
  price: z.number().nonnegative(),
  currency: z.enum(['USD', 'ARS']).default('USD'),
  ivaRate: ProductIvaRateSchema.default(21),
  active: z.boolean().default(true),
  description: z.string().optional(),
});
export type Product = z.infer<typeof ProductSchema>;

/** Schema for full database export & import with migrations */
export const CrmDatabaseBackupSchema = z.object({
  version: z.number().int().positive(),
  exportedAt: z.string(),
  activeTenantId: z.string().min(1),
  activeUserId: z.string().min(1),
  tenants: z.array(TenantSchema),
  users: z.array(UserSchema),
  accounts: z.array(AccountSchema),
  contacts: z.array(ContactSchema),
  stages: z.array(StageSchema),
  deals: z.array(DealSchema),
  interactions: z.array(InteractionSchema),
  tasks: z.array(SalesTaskSchema),
  playbooks: z.array(ObjectionPlaybookSchema),
  templates: z.array(CommunicationTemplateSchema),
  products: z.array(ProductSchema).optional(),
});
export type CrmDatabaseBackup = z.infer<typeof CrmDatabaseBackupSchema>;
