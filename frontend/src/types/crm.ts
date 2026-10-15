export type UserRole = 'director' | 'manager' | 'rep' | 'admin';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  industry: string;
  currency: string;
  plan: 'Growth' | 'Enterprise' | 'Scale';
  logoColor: string;
}

export interface User {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  avatar: string;
  role: UserRole;
  title: string;
  quotaMonthly: number;
  maxActiveDeals: number;
  availableHoursPerWeek: number;
}

export type DecisionRole = 'decision_maker' | 'champion' | 'influencer' | 'blocker' | 'user';
export type ContactSentiment = 'positive' | 'neutral' | 'skeptical';

export interface Contact {
  id: string;
  tenantId: string;
  accountId: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  decisionRole: DecisionRole;
  sentiment: ContactSentiment;
  lastContactDate: string;
  notes?: string;
}

export interface Account {
  id: string;
  tenantId: string;
  name: string;
  industry: string;
  employeeCount: number;
  annualRevenue: number;
  tier: 'Enterprise' | 'Mid-Market' | 'Growth';
  healthScore: number; // 0-100
  website: string;
  assignedRepId: string;
}

export interface Stage {
  id: string;
  name: string;
  order: number;
  winProbability: number; // 0 to 1
  slaDays: number; // max expected days before marked as stalled
  exitCriteria: string[];
}

export interface Deal {
  id: string;
  tenantId: string;
  accountId: string;
  contactId?: string;
  title: string;
  value: number;
  stageId: string;
  assignedToId: string;
  expectedCloseDate: string;
  daysInStage: number;
  calculatedProbability: number; // 0 to 100 based on scoring model
  priority: 'low' | 'medium' | 'high';
  tags: string[];
  lossReason?: string;
  isClosedWon?: boolean;
  isClosedLost?: boolean;
}

export type InteractionType = 'email' | 'call' | 'whatsapp' | 'meeting' | 'note';

export interface Interaction {
  id: string;
  tenantId: string;
  dealId?: string;
  accountId: string;
  contactId?: string;
  type: InteractionType;
  title: string;
  content: string;
  authorId: string;
  createdAt: string;
  sentimentRating?: 'positive' | 'neutral' | 'negative';
}

export interface SalesTask {
  id: string;
  tenantId: string;
  dealId?: string;
  contactId?: string;
  title: string;
  dueDate: string;
  completed: boolean;
  priority: 'urgent' | 'high' | 'normal';
  assignedToId: string;
}

export interface ObjectionPlaybook {
  id: string;
  title: string;
  category: 'Presupuesto' | 'Competencia' | 'Timing / Prioridad' | 'Decisión Colegiada' | 'Riesgo / Seguridad';
  customerObjection: string;
  rootCause: string;
  counterStrategy: string;
  battleTestedScript: string;
  proofPoints: string[];
}

export interface CommunicationTemplate {
  id: string;
  title: string;
  channel: 'whatsapp' | 'email';
  category: 'Primer Contacto' | 'Seguimiento de Propuesta' | 'Reactivación de Stalled' | 'Cierre';
  subject?: string;
  body: string;
  variables: string[];
}

export interface EmployeeCapacityMetrics {
  user: User;
  activeDealsCount: number;
  totalPipelineValue: number;
  weightedPipelineValue: number;
  quotaAttainmentPercentage: number;
  capacityUtilizationPercentage: number; // activeDeals / maxActiveDeals
  status: 'safe' | 'optimal' | 'warning' | 'overloaded';
  averageWinRate: number;
  stalledDealsCount: number;
}
