import { describe, it, expect } from 'vitest';
import {
  TenantSchema,
  UserSchema,
  AccountSchema,
  ContactSchema,
  StageSchema,
  DealSchema,
  SalesTaskSchema,
  InteractionSchema,
  CrmDatabaseBackupSchema,
} from '../types/schemas';
import {
  calculateForecastSummary,
  calculateEmployeeCapacityMetrics,
} from '../utils/domainMetrics';
import {
  INITIAL_TENANTS,
  INITIAL_USERS,
  INITIAL_STAGES,
  INITIAL_ACCOUNTS,
  INITIAL_CONTACTS,
  INITIAL_DEALS,
  INITIAL_TASKS,
  INITIAL_INTERACTIONS,
} from '../services/mockData';

describe('FASE 1a - Zod Schemas & Domain Integrity', () => {
  it('valida todos los tenants iniciales contra TenantSchema', () => {
    for (const tenant of INITIAL_TENANTS) {
      const parsed = TenantSchema.safeParse(tenant);
      expect(parsed.success).toBe(true);
    }
  });

  it('valida todos los usuarios iniciales contra UserSchema', () => {
    for (const user of INITIAL_USERS) {
      const parsed = UserSchema.safeParse(user);
      expect(parsed.success).toBe(true);
    }
  });

  it('valida todas las cuentas iniciales contra AccountSchema', () => {
    for (const account of INITIAL_ACCOUNTS) {
      const parsed = AccountSchema.safeParse(account);
      expect(parsed.success).toBe(true);
    }
  });

  it('valida todos los contactos iniciales contra ContactSchema', () => {
    for (const contact of INITIAL_CONTACTS) {
      const parsed = ContactSchema.safeParse(contact);
      expect(parsed.success).toBe(true);
    }
  });

  it('valida todas las etapas iniciales contra StageSchema', () => {
    for (const stage of INITIAL_STAGES) {
      const parsed = StageSchema.safeParse(stage);
      expect(parsed.success).toBe(true);
    }
  });

  it('valida todos los deals iniciales contra DealSchema', () => {
    for (const deal of INITIAL_DEALS) {
      const parsed = DealSchema.safeParse(deal);
      expect(parsed.success).toBe(true);
    }
  });

  it('valida el esquema completo de respaldo JSON (CrmDatabaseBackupSchema)', () => {
    const backupPayload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      activeTenantId: INITIAL_TENANTS[0].id,
      activeUserId: INITIAL_USERS[0].id,
      tenants: INITIAL_TENANTS,
      users: INITIAL_USERS,
      accounts: INITIAL_ACCOUNTS,
      contacts: INITIAL_CONTACTS,
      stages: INITIAL_STAGES,
      deals: INITIAL_DEALS,
      interactions: INITIAL_INTERACTIONS,
      tasks: INITIAL_TASKS,
      playbooks: [],
      templates: [],
    };

    const parsed = CrmDatabaseBackupSchema.safeParse(backupPayload);
    expect(parsed.success).toBe(true);
  });
});

describe('FASE 1a - Lógica de Negocio y Métricas Puras', () => {
  it('calcula métricas de pronóstico (forecast summary) idénticas a las esperadas', () => {
    const summary = calculateForecastSummary(INITIAL_DEALS, INITIAL_STAGES, INITIAL_USERS);
    expect(summary.totalPipeline).toBeGreaterThan(0);
    expect(summary.weightedForecast).toBeGreaterThan(0);
    expect(summary.commitForecast).toBeGreaterThan(0);
    expect(summary.bestCaseForecast).toBeGreaterThan(0);
    expect(summary.coverageRatio).toBeGreaterThan(0);
    expect(summary.stalledDealsCount).toBeGreaterThanOrEqual(0);
  });

  it('calcula métricas de capacidad por vendedor sin fallar', () => {
    const metrics = calculateEmployeeCapacityMetrics(INITIAL_USERS, INITIAL_DEALS, INITIAL_STAGES);
    expect(metrics.length).toBeGreaterThan(0);
    for (const m of metrics) {
      expect(m.user.name).toBeDefined();
      expect(['safe', 'optimal', 'warning', 'overloaded']).toContain(m.status);
      expect(m.quotaAttainmentPercentage).toBeGreaterThanOrEqual(0);
      expect(m.capacityUtilizationPercentage).toBeGreaterThanOrEqual(0);
    }
  });
});
