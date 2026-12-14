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
  CrmDatabaseBackup,
} from '../../types/schemas';

export interface CrmRepository {
  // --- Tenants & Active Context ---
  getTenants(): Promise<Tenant[]>;
  getActiveTenant(): Promise<Tenant>;
  setActiveTenant(id: string): Promise<void>;

  // --- Users ---
  getUsers(tenantId?: string): Promise<User[]>;
  getActiveUser(): Promise<User>;
  setActiveUser(id: string): Promise<void>;

  // --- Stages ---
  getStages(): Promise<Stage[]>;

  // --- Deals ---
  getDeals(tenantId?: string): Promise<Deal[]>;
  getDealById(id: string): Promise<Deal | undefined>;
  saveDeal(deal: Deal): Promise<Deal>;
  moveDealStage(dealId: string, stageId: string, lossReason?: string): Promise<Deal>;
  advanceDealStage(dealId: string): Promise<Deal>;
  deleteDeal(id: string): Promise<void>;

  // --- Accounts ---
  getAccounts(tenantId?: string): Promise<Account[]>;
  getAccountById(id: string): Promise<Account | undefined>;
  saveAccount(account: Account): Promise<Account>;
  deleteAccount(id: string): Promise<void>;

  // --- Contacts ---
  getContacts(tenantId?: string, accountId?: string): Promise<Contact[]>;
  getContactById(id: string): Promise<Contact | undefined>;
  saveContact(contact: Contact): Promise<Contact>;
  deleteContact(id: string): Promise<void>;

  // --- Tasks ---
  getTasks(tenantId?: string): Promise<SalesTask[]>;
  saveTask(task: SalesTask): Promise<SalesTask>;
  toggleTask(id: string): Promise<SalesTask>;
  deleteTask(id: string): Promise<void>;

  // --- Interactions ---
  getInteractions(tenantId?: string, accountId?: string, dealId?: string): Promise<Interaction[]>;
  saveInteraction(interaction: Interaction): Promise<Interaction>;
  deleteInteraction(id: string): Promise<void>;

  // --- Products (Bimonetary Catalog) ---
  getProducts(tenantId?: string): Promise<Product[]>;
  saveProduct(product: Product): Promise<Product>;
  deleteProduct(id: string): Promise<void>;

  // --- Playbooks & Templates ---
  getPlaybooks(): Promise<ObjectionPlaybook[]>;
  getTemplates(): Promise<CommunicationTemplate[]>;

  // --- Backup, Import & Maintenance ---
  exportBackup(): Promise<CrmDatabaseBackup>;
  importBackup(backupData: unknown): Promise<void>;
  resetToDefaults(): Promise<void>;
}
