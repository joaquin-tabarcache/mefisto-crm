import { db, initializeDatabase, seedDefaults } from '../db/dexieDb';
import type { CrmRepository } from './crmRepository';
import {
  TenantSchema,
  UserSchema,
  AccountSchema,
  ContactSchema,
  StageSchema,
  DealSchema,
  InteractionSchema,
  SalesTaskSchema,
  ObjectionPlaybookSchema,
  CommunicationTemplateSchema,
  ProductSchema,
  CrmDatabaseBackupSchema,
  type Tenant,
  type User,
  type Account,
  type Contact,
  type Stage,
  type Deal,
  type Interaction,
  type SalesTask,
  type ObjectionPlaybook,
  type CommunicationTemplate,
  type Product,
  type CrmDatabaseBackup,
} from '../../types/schemas';

export class IndexedDbCrmRepository implements CrmRepository {
  private initPromise: Promise<void>;

  constructor() {
    this.initPromise = initializeDatabase();
  }

  private async ensureReady() {
    await this.initPromise;
  }

  // --- Tenants & Active Context ---
  async getTenants(): Promise<Tenant[]> {
    await this.ensureReady();
    const rows = await db.tenants.toArray();
    return rows.map((r) => TenantSchema.parse(r));
  }

  async getActiveTenant(): Promise<Tenant> {
    await this.ensureReady();
    const meta = await db.meta.get('active_tenant_id');
    const tenantId = typeof meta?.value === 'string' ? meta.value : undefined;
    if (tenantId) {
      const found = await db.tenants.get(tenantId);
      if (found) return TenantSchema.parse(found);
    }
    const first = await db.tenants.toCollection().first();
    if (!first) throw new Error('No hay empresas registradas');
    return TenantSchema.parse(first);
  }

  async setActiveTenant(id: string): Promise<void> {
    await this.ensureReady();
    const tenant = await db.tenants.get(id);
    if (!tenant) throw new Error(`Empresa no encontrada: ${id}`);
    await db.meta.put({ key: 'active_tenant_id', value: id });

    // Also ensure active user belongs to this tenant
    const userInTenant = await db.users.where('tenantId').equals(id).first();
    if (userInTenant) {
      await db.meta.put({ key: 'active_user_id', value: userInTenant.id });
    }
  }

  // --- Users ---
  async getUsers(tenantId?: string): Promise<User[]> {
    await this.ensureReady();
    const targetTenantId = tenantId || (await this.getActiveTenant()).id;
    const rows = await db.users.where('tenantId').equals(targetTenantId).toArray();
    return rows.map((r) => UserSchema.parse(r));
  }

  async getActiveUser(): Promise<User> {
    await this.ensureReady();
    const meta = await db.meta.get('active_user_id');
    const userId = typeof meta?.value === 'string' ? meta.value : undefined;
    if (userId) {
      const found = await db.users.get(userId);
      if (found) return UserSchema.parse(found);
    }
    const activeTenant = await this.getActiveTenant();
    const firstInTenant = await db.users.where('tenantId').equals(activeTenant.id).first();
    if (firstInTenant) return UserSchema.parse(firstInTenant);

    const first = await db.users.toCollection().first();
    if (!first) throw new Error('No hay usuarios registrados');
    return UserSchema.parse(first);
  }

  async setActiveUser(id: string): Promise<void> {
    await this.ensureReady();
    const user = await db.users.get(id);
    if (!user) throw new Error(`Usuario no encontrado: ${id}`);
    await db.meta.put({ key: 'active_user_id', value: id });
  }

  // --- Stages ---
  async getStages(): Promise<Stage[]> {
    await this.ensureReady();
    const rows = await db.stages.orderBy('order').toArray();
    return rows.map((r) => StageSchema.parse(r));
  }

  // --- Deals ---
  async getDeals(tenantId?: string): Promise<Deal[]> {
    await this.ensureReady();
    const targetTenantId = tenantId || (await this.getActiveTenant()).id;
    const rows = await db.deals.where('tenantId').equals(targetTenantId).toArray();
    return rows.map((r) => DealSchema.parse(r));
  }

  async getDealById(id: string): Promise<Deal | undefined> {
    await this.ensureReady();
    const row = await db.deals.get(id);
    return row ? DealSchema.parse(row) : undefined;
  }

  async saveDeal(deal: Deal): Promise<Deal> {
    await this.ensureReady();
    const validated = DealSchema.parse(deal);
    await db.deals.put(validated);
    return validated;
  }

  async moveDealStage(dealId: string, stageId: string, lossReason?: string): Promise<Deal> {
    await this.ensureReady();
    const deal = await db.deals.get(dealId);
    if (!deal) throw new Error(`Negocio no encontrado: ${dealId}`);
    const stage = await db.stages.get(stageId);
    if (!stage) throw new Error(`Etapa no encontrada: ${stageId}`);

    const isWon = stage.winProbability === 1.0;
    const isLost = stage.winProbability === 0.0;

    const updated: Deal = {
      ...deal,
      stageId,
      daysInStage: 0,
      isClosedWon: isWon,
      isClosedLost: isLost,
      lossReason: isLost ? lossReason || deal.lossReason || 'Sin motivo especificado' : undefined,
    };

    return this.saveDeal(updated);
  }

  async advanceDealStage(dealId: string): Promise<Deal> {
    await this.ensureReady();
    const deal = await db.deals.get(dealId);
    if (!deal) throw new Error(`Negocio no encontrado: ${dealId}`);
    const currentStage = await db.stages.get(deal.stageId);
    if (!currentStage) throw new Error(`Etapa no encontrada: ${deal.stageId}`);

    const stages = await this.getStages();
    const nextStage = stages.find((s) => s.order === currentStage.order + 1 && s.winProbability > 0);
    if (!nextStage) return DealSchema.parse(deal);

    return this.moveDealStage(dealId, nextStage.id);
  }

  async deleteDeal(id: string): Promise<void> {
    await this.ensureReady();
    await db.deals.delete(id);
  }

  // --- Accounts ---
  async getAccounts(tenantId?: string): Promise<Account[]> {
    await this.ensureReady();
    const targetTenantId = tenantId || (await this.getActiveTenant()).id;
    const rows = await db.accounts.where('tenantId').equals(targetTenantId).toArray();
    return rows.map((r) => AccountSchema.parse(r));
  }

  async getAccountById(id: string): Promise<Account | undefined> {
    await this.ensureReady();
    const row = await db.accounts.get(id);
    return row ? AccountSchema.parse(row) : undefined;
  }

  async saveAccount(account: Account): Promise<Account> {
    await this.ensureReady();
    const validated = AccountSchema.parse(account);
    await db.accounts.put(validated);
    return validated;
  }

  async deleteAccount(id: string): Promise<void> {
    await this.ensureReady();
    await db.accounts.delete(id);
  }

  // --- Contacts ---
  async getContacts(tenantId?: string, accountId?: string): Promise<Contact[]> {
    await this.ensureReady();
    const targetTenantId = tenantId || (await this.getActiveTenant()).id;
    let query = db.contacts.where('tenantId').equals(targetTenantId);
    let rows = await query.toArray();
    if (accountId) {
      rows = rows.filter((c) => c.accountId === accountId);
    }
    return rows.map((r) => ContactSchema.parse(r));
  }

  async getContactById(id: string): Promise<Contact | undefined> {
    await this.ensureReady();
    const row = await db.contacts.get(id);
    return row ? ContactSchema.parse(row) : undefined;
  }

  async saveContact(contact: Contact): Promise<Contact> {
    await this.ensureReady();
    const validated = ContactSchema.parse(contact);
    await db.contacts.put(validated);
    return validated;
  }

  async deleteContact(id: string): Promise<void> {
    await this.ensureReady();
    await db.contacts.delete(id);
  }

  // --- Tasks ---
  async getTasks(tenantId?: string): Promise<SalesTask[]> {
    await this.ensureReady();
    const targetTenantId = tenantId || (await this.getActiveTenant()).id;
    const rows = await db.tasks.where('tenantId').equals(targetTenantId).toArray();
    return rows.map((r) => SalesTaskSchema.parse(r));
  }

  async saveTask(task: SalesTask): Promise<SalesTask> {
    await this.ensureReady();
    const validated = SalesTaskSchema.parse(task);
    await db.tasks.put(validated);
    return validated;
  }

  async toggleTask(id: string): Promise<SalesTask> {
    await this.ensureReady();
    const task = await db.tasks.get(id);
    if (!task) throw new Error(`Tarea no encontrada: ${id}`);
    const updated: SalesTask = {
      ...task,
      completed: !task.completed,
    };
    return this.saveTask(updated);
  }

  async deleteTask(id: string): Promise<void> {
    await this.ensureReady();
    await db.tasks.delete(id);
  }

  // --- Interactions ---
  async getInteractions(tenantId?: string, accountId?: string, dealId?: string): Promise<Interaction[]> {
    await this.ensureReady();
    const targetTenantId = tenantId || (await this.getActiveTenant()).id;
    let rows = await db.interactions.where('tenantId').equals(targetTenantId).reverse().sortBy('createdAt');
    if (accountId) {
      rows = rows.filter((i) => i.accountId === accountId);
    }
    if (dealId) {
      rows = rows.filter((i) => i.dealId === dealId);
    }
    return rows.map((r) => InteractionSchema.parse(r));
  }

  async saveInteraction(interaction: Interaction): Promise<Interaction> {
    await this.ensureReady();
    const validated = InteractionSchema.parse(interaction);
    await db.interactions.put(validated);
    return validated;
  }

  async deleteInteraction(id: string): Promise<void> {
    await this.ensureReady();
    await db.interactions.delete(id);
  }

  // --- Products ---
  async getProducts(tenantId?: string): Promise<Product[]> {
    await this.ensureReady();
    const targetTenantId = tenantId || (await this.getActiveTenant()).id;
    const rows = await db.products.where('tenantId').equals(targetTenantId).toArray();
    return rows.map((r) => ProductSchema.parse(r));
  }

  async saveProduct(product: Product): Promise<Product> {
    await this.ensureReady();
    const validated = ProductSchema.parse(product);
    await db.products.put(validated);
    return validated;
  }

  async deleteProduct(id: string): Promise<void> {
    await this.ensureReady();
    await db.products.delete(id);
  }

  // --- Playbooks & Templates ---
  async getPlaybooks(): Promise<ObjectionPlaybook[]> {
    await this.ensureReady();
    const rows = await db.playbooks.toArray();
    return rows.map((r) => ObjectionPlaybookSchema.parse(r));
  }

  async getTemplates(): Promise<CommunicationTemplate[]> {
    await this.ensureReady();
    const rows = await db.templates.toArray();
    return rows.map((r) => CommunicationTemplateSchema.parse(r));
  }

  // --- Backup & Maintenance ---
  async exportBackup(): Promise<CrmDatabaseBackup> {
    await this.ensureReady();
    const activeTenant = await this.getActiveTenant();
    const activeUser = await this.getActiveUser();

    const backup = {
      version: 3,
      exportedAt: new Date().toISOString(),
      activeTenantId: activeTenant.id,
      activeUserId: activeUser.id,
      tenants: await this.getTenants(),
      users: await db.users.toArray(),
      accounts: await db.accounts.toArray(),
      contacts: await db.contacts.toArray(),
      stages: await this.getStages(),
      deals: await db.deals.toArray(),
      interactions: await db.interactions.toArray(),
      tasks: await db.tasks.toArray(),
      playbooks: await this.getPlaybooks(),
      templates: await this.getTemplates(),
      products: await db.products.toArray(),
    };

    return CrmDatabaseBackupSchema.parse(backup);
  }

  async importBackup(backupData: unknown): Promise<void> {
    await this.ensureReady();
    const validated = CrmDatabaseBackupSchema.parse(backupData);

    await db.transaction('rw', [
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
    ], async () => {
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

      await db.tenants.bulkPut(validated.tenants);
      await db.users.bulkPut(validated.users);
      await db.accounts.bulkPut(validated.accounts);
      await db.contacts.bulkPut(validated.contacts);
      await db.stages.bulkPut(validated.stages);
      await db.deals.bulkPut(validated.deals);
      await db.interactions.bulkPut(validated.interactions);
      await db.tasks.bulkPut(validated.tasks);
      await db.playbooks.bulkPut(validated.playbooks);
      await db.templates.bulkPut(validated.templates);

      if (validated.products) {
        await db.products.clear();
        await db.products.bulkPut(validated.products);
      }

      await db.meta.put({ key: 'active_tenant_id', value: validated.activeTenantId });
      await db.meta.put({ key: 'active_user_id', value: validated.activeUserId });
      await db.meta.put({ key: 'schema_version', value: validated.version });
      await db.meta.put({ key: 'imported_at', value: new Date().toISOString() });
    });
  }

  async resetToDefaults(): Promise<void> {
    await this.ensureReady();
    await seedDefaults();
  }
}
