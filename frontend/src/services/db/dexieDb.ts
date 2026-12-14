import Dexie, { type Table } from 'dexie';
import type {
  Tenant,
  User,
  Account,
  Contact,
  Stage,
  Deal,
  Interaction,
  SalesTask,
  ObjectionPlaybook,
  CommunicationTemplate,
  Product,
} from '../../types/schemas';
import {
  INITIAL_TENANTS,
  INITIAL_USERS,
  INITIAL_ACCOUNTS,
  INITIAL_CONTACTS,
  INITIAL_STAGES,
  INITIAL_DEALS,
  INITIAL_INTERACTIONS,
  INITIAL_TASKS,
  INITIAL_PLAYBOOKS,
  INITIAL_TEMPLATES,
  INITIAL_PRODUCTS,
} from '../mockData';
import { formatJobTitle } from '../../i18n/es-AR';

export const CURRENT_SCHEMA_VERSION = 4;

export interface DatabaseMeta {
  key: string;
  value: unknown;
}

export class MefistoDexieDB extends Dexie {
  tenants!: Table<Tenant, string>;
  users!: Table<User, string>;
  accounts!: Table<Account, string>;
  contacts!: Table<Contact, string>;
  stages!: Table<Stage, string>;
  deals!: Table<Deal, string>;
  interactions!: Table<Interaction, string>;
  tasks!: Table<SalesTask, string>;
  playbooks!: Table<ObjectionPlaybook, string>;
  templates!: Table<CommunicationTemplate, string>;
  products!: Table<Product, string>;
  meta!: Table<DatabaseMeta, string>;

  constructor() {
    super('MefistoCrmDB');

    // Schema version 1: Initial IndexedDB schema
    this.version(1).stores({
      tenants: 'id, slug',
      users: 'id, tenantId, email, role',
      accounts: 'id, tenantId, assignedRepId, industry',
      contacts: 'id, tenantId, accountId, email, phone',
      stages: 'id, order',
      deals: 'id, tenantId, accountId, stageId, assignedToId, expectedCloseDate',
      interactions: 'id, tenantId, accountId, dealId, authorId, createdAt',
      tasks: 'id, tenantId, dealId, dueDate, completed, assignedToId',
      playbooks: 'id, category',
      templates: 'id, category, channel',
      meta: 'key',
    });

    // Schema version 2: Adds bimonetary products catalog table without wiping existing user data
    this.version(2).stores({
      tenants: 'id, slug',
      users: 'id, tenantId, email, role',
      accounts: 'id, tenantId, assignedRepId, industry',
      contacts: 'id, tenantId, accountId, email, phone',
      stages: 'id, order',
      deals: 'id, tenantId, accountId, stageId, assignedToId, expectedCloseDate',
      interactions: 'id, tenantId, accountId, dealId, authorId, createdAt',
      tasks: 'id, tenantId, dealId, dueDate, completed, assignedToId',
      playbooks: 'id, category',
      templates: 'id, category, channel',
      products: 'id, tenantId, sku, category, currency, active',
      meta: 'key',
    });
  }
}

export const db = new MefistoDexieDB();

/**
 * Migra datos existentes en IndexedDB al esquema actual (v4: vocabulario Pyme + catálogo bimonetario)
 * sin perder negocios, cuentas ni contactos creados por el usuario.
 */
async function upgradeSchemaIfNeeded(): Promise<void> {
  const versionMeta = await db.meta.get('schema_version');
  const currentVersion = typeof versionMeta?.value === 'number' ? versionMeta.value : 1;
  const productsCount = await db.products.count();

  if (currentVersion >= CURRENT_SCHEMA_VERSION && productsCount > 0) {
    return;
  }

  await db.transaction(
    'rw',
    [db.stages, db.users, db.playbooks, db.templates, db.deals, db.products, db.meta],
    async () => {
      if (currentVersion < 3) {
        // Actualizar nombres y criterios de etapas al vocabulario Pyme
        await db.stages.bulkPut(INITIAL_STAGES);

        // Actualizar títulos en inglés heredados ("Head of Sales", etc.) sin pisar cuotas
        const existingUsers = await db.users.toArray();
        const updatedUsers = existingUsers.map((u) => ({
          ...u,
          title: formatJobTitle(u.title),
        }));
        if (updatedUsers.length > 0) {
          await db.users.bulkPut(updatedUsers);
        }

        // Actualizar guías y plantillas sin spanglish ni menciones fijas a Apex Logistics
        await db.playbooks.bulkPut(INITIAL_PLAYBOOKS);
        await db.templates.bulkPut(INITIAL_TEMPLATES);
      }

      if (currentVersion < 4 || productsCount === 0) {
        await db.products.bulkPut(INITIAL_PRODUCTS);
      }

      await db.meta.put({ key: 'schema_version', value: CURRENT_SCHEMA_VERSION });
      const deals = await db.deals.toArray();
      syncLegacyLocalStorage(deals, INITIAL_STAGES);
    }
  );
}

/**
 * Ensures database is seeded or migrated from legacy localStorage without data loss.
 */
export async function initializeDatabase(): Promise<void> {
  const tenantsCount = await db.tenants.count();
  if (tenantsCount > 0) {
    await upgradeSchemaIfNeeded();
    return;
  }

  // Attempt migration from legacy localStorage if available
  const legacyTenantsRaw = localStorage.getItem('mefisto_crm_tenants');
  if (legacyTenantsRaw) {
    try {
      const getLegacy = <T>(key: string, fallback: T[]): T[] => {
        const raw = localStorage.getItem(key);
        if (!raw) return fallback;
        try {
          return JSON.parse(raw);
        } catch {
          return fallback;
        }
      };

      const tenants = getLegacy<Tenant>('mefisto_crm_tenants', INITIAL_TENANTS);
      const users = getLegacy<User>('mefisto_crm_users', INITIAL_USERS).map((u) => ({
        ...u,
        title: formatJobTitle(u.title),
      }));
      const accounts = getLegacy<Account>('mefisto_crm_accounts', INITIAL_ACCOUNTS);
      const contacts = getLegacy<Contact>('mefisto_crm_contacts', INITIAL_CONTACTS);
      const deals = getLegacy<Deal>('mefisto_crm_deals', INITIAL_DEALS);
      const interactions = getLegacy<Interaction>('mefisto_crm_interactions', INITIAL_INTERACTIONS);
      const tasks = getLegacy<SalesTask>('mefisto_crm_tasks', INITIAL_TASKS);

      await db.transaction(
        'rw',
        [
          db.tenants,
          db.users,
          db.accounts,
          db.contacts,
          db.stages,
          db.deals,
          db.interactions,
          db.tasks,
          db.playbooks,
          db.templates,
          db.products,
          db.meta,
        ],
        async () => {
          await db.tenants.bulkPut(tenants);
          await db.users.bulkPut(users);
          await db.accounts.bulkPut(accounts);
          await db.contacts.bulkPut(contacts);
          await db.stages.bulkPut(INITIAL_STAGES);
          await db.deals.bulkPut(deals);
          await db.interactions.bulkPut(interactions);
          await db.tasks.bulkPut(tasks);
          await db.playbooks.bulkPut(INITIAL_PLAYBOOKS);
          await db.templates.bulkPut(INITIAL_TEMPLATES);
          await db.products.bulkPut(INITIAL_PRODUCTS);
          await db.meta.put({ key: 'migrated_from_localstorage', value: true });
          await db.meta.put({ key: 'schema_version', value: CURRENT_SCHEMA_VERSION });
        }
      );
      return;
    } catch (e) {
      console.warn('Falló la migración automática de localStorage a IndexedDB, sembrando iniciales:', e);
    }
  }

  // Fallback: seed with mock initial dataset
  await seedDefaults();
}

export async function seedDefaults(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.tenants,
      db.users,
      db.accounts,
      db.contacts,
      db.stages,
      db.deals,
      db.interactions,
      db.tasks,
      db.playbooks,
      db.templates,
      db.products,
      db.meta,
    ],
    async () => {
      await db.tenants.clear();
      await db.users.clear();
      await db.accounts.clear();
      await db.contacts.clear();
      await db.stages.clear();
      await db.deals.clear();
      await db.interactions.clear();
      await db.tasks.clear();
      await db.playbooks.clear();
      await db.templates.clear();
      await db.products.clear();

      await db.tenants.bulkPut(INITIAL_TENANTS);
      await db.users.bulkPut(INITIAL_USERS);
      await db.accounts.bulkPut(INITIAL_ACCOUNTS);
      await db.contacts.bulkPut(INITIAL_CONTACTS);
      await db.stages.bulkPut(INITIAL_STAGES);
      await db.deals.bulkPut(INITIAL_DEALS);
      await db.interactions.bulkPut(INITIAL_INTERACTIONS);
      await db.tasks.bulkPut(INITIAL_TASKS);
      await db.playbooks.bulkPut(INITIAL_PLAYBOOKS);
      await db.templates.bulkPut(INITIAL_TEMPLATES);
      await db.products.bulkPut(INITIAL_PRODUCTS);

      await db.meta.put({ key: 'schema_version', value: CURRENT_SCHEMA_VERSION });
      await db.meta.put({ key: 'seeded_at', value: new Date().toISOString() });

      syncLegacyLocalStorage(INITIAL_DEALS, INITIAL_STAGES);
    }
  );
}

export function syncLegacyLocalStorage(deals: Deal[], stages: Stage[]): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      localStorage.setItem('mefisto_crm_deals', JSON.stringify(deals));
      localStorage.setItem('mefisto_crm_stages', JSON.stringify(stages));
    } catch {
      // Ignore in restricted storage environments
    }
  }
}
