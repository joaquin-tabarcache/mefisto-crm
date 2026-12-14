import { create } from 'zustand';
import { crmRepo } from '../services/repository';
import { syncLegacyLocalStorage } from '../services/db/dexieDb';
import type {
  Tenant,
  User,
  Stage,
  Account,
  Contact,
  Deal,
  Interaction,
  SalesTask,
  ObjectionPlaybook,
  CommunicationTemplate,
  Product,
  CrmDatabaseBackup,
} from '../types/schemas';
import {
  calculateForecastSummary,
  calculateEmployeeCapacityMetrics,
  type ForecastSummary,
} from '../utils/domainMetrics';

let idSequence = 0;
export function createEntityId(prefix: string): string {
  idSequence = (idSequence + 1) % 10000;
  return `${prefix}-${Date.now()}-${String(idSequence).padStart(4, '0')}`;
}

const PREF_KEYS = {
  THEME: 'mefisto_crm_pref_theme',
  SIDEBAR: 'mefisto_crm_pref_sidebar',
};

export interface CrmState {
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;

  // Active Context
  activeTenant: Tenant | null;
  activeUser: User | null;

  // Domain Collections
  tenants: Tenant[];
  users: User[];
  stages: Stage[];
  deals: Deal[];
  accounts: Account[];
  contacts: Contact[];
  tasks: SalesTask[];
  interactions: Interaction[];
  playbooks: ObjectionPlaybook[];
  templates: CommunicationTemplate[];
  products: Product[];

  // UI Preferences (only these use localStorage)
  theme: 'light' | 'dark';
  sidebarCollapsed: boolean;

  // Actions
  init: () => Promise<void>;
  refresh: () => Promise<void>;
  setActiveTenant: (id: string) => Promise<void>;
  setActiveUser: (id: string) => Promise<void>;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  toggleSidebar: () => void;

  // Domain CRUD
  moveDealStage: (dealId: string, stageId: string, lossReason?: string) => Promise<void>;
  advanceDealStage: (dealId: string) => Promise<void>;
  saveDeal: (deal: Deal) => Promise<void>;
  addDeal: (deal: Omit<Deal, 'id' | 'tenantId' | 'daysInStage' | 'calculatedProbability'>) => Promise<Deal>;
  deleteDeal: (id: string) => Promise<void>;

  saveAccount: (account: Account) => Promise<void>;
  addAccount: (account: Omit<Account, 'id' | 'tenantId'>) => Promise<Account>;
  deleteAccount: (id: string) => Promise<void>;

  saveContact: (contact: Contact) => Promise<void>;
  addContact: (contact: Omit<Contact, 'id' | 'tenantId'>) => Promise<Contact>;
  deleteContact: (id: string) => Promise<void>;

  toggleTask: (id: string) => Promise<void>;
  saveTask: (task: SalesTask) => Promise<void>;
  addTask: (task: Omit<SalesTask, 'id' | 'tenantId'>) => Promise<SalesTask>;
  deleteTask: (id: string) => Promise<void>;

  saveInteraction: (interaction: Interaction) => Promise<void>;
  addInteraction: (interaction: Omit<Interaction, 'id' | 'tenantId' | 'createdAt'>) => Promise<Interaction>;
  deleteInteraction: (id: string) => Promise<void>;

  saveProduct: (product: Product) => Promise<void>;
  addProduct: (product: Omit<Product, 'id' | 'tenantId'>) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;

  // Backup & Reset
  exportBackup: () => Promise<CrmDatabaseBackup>;
  importBackup: (backupData: unknown) => Promise<void>;
  resetToDefaults: () => Promise<void>;

  // Computed Selectors
  getForecastSummary: () => ForecastSummary;
  getEmployeeCapacityMetrics: () => ReturnType<typeof calculateEmployeeCapacityMetrics>;
}

const getStoredTheme = (): 'light' | 'dark' => {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = localStorage.getItem(PREF_KEYS.THEME);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // ignore
  }
  return 'light';
};

const getStoredSidebar = (): boolean => {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(PREF_KEYS.SIDEBAR) === 'true';
};

export const useCrmStore = create<CrmState>((set, get) => ({
  isInitialized: false,
  isLoading: true,
  error: null,

  activeTenant: null,
  activeUser: null,

  tenants: [],
  users: [],
  stages: [],
  deals: [],
  accounts: [],
  contacts: [],
  tasks: [],
  interactions: [],
  playbooks: [],
  templates: [],
  products: [],

  theme: getStoredTheme(),
  sidebarCollapsed: getStoredSidebar(),

  init: async () => {
    try {
      set({ isLoading: true, error: null });

      const tenants = await crmRepo.getTenants();
      const activeTenant = await crmRepo.getActiveTenant();
      const users = await crmRepo.getUsers(activeTenant.id);
      const activeUser = await crmRepo.getActiveUser();
      const stages = await crmRepo.getStages();
      const deals = await crmRepo.getDeals(activeTenant.id);
      const accounts = await crmRepo.getAccounts(activeTenant.id);
      const contacts = await crmRepo.getContacts(activeTenant.id);
      const tasks = await crmRepo.getTasks(activeTenant.id);
      const interactions = await crmRepo.getInteractions(activeTenant.id);
      const playbooks = await crmRepo.getPlaybooks();
      const templates = await crmRepo.getTemplates();
      const products = await crmRepo.getProducts(activeTenant.id);

      // Apply initial theme to document root
      const initialTheme = get().theme;
      document.documentElement.classList.toggle('dark', initialTheme === 'dark');

      set({
        isInitialized: true,
        isLoading: false,
        activeTenant,
        activeUser,
        tenants,
        users,
        stages,
        deals,
        accounts,
        contacts,
        tasks,
        interactions,
        playbooks,
        templates,
        products,
      });

      syncLegacyLocalStorage(deals, stages);
    } catch (err: unknown) {
      console.error('Error inicializando almacén CRM:', err);
      set({
        isLoading: false,
        error: err instanceof Error ? err.message : 'Error desconocido al cargar datos',
      });
    }
  },

  refresh: async () => {
    const { activeTenant } = get();
    if (!activeTenant) return get().init();

    try {
      const tenants = await crmRepo.getTenants();
      const currentActiveTenant = await crmRepo.getActiveTenant();
      const users = await crmRepo.getUsers(currentActiveTenant.id);
      const activeUser = await crmRepo.getActiveUser();
      const stages = await crmRepo.getStages();
      const deals = await crmRepo.getDeals(currentActiveTenant.id);
      const accounts = await crmRepo.getAccounts(currentActiveTenant.id);
      const contacts = await crmRepo.getContacts(currentActiveTenant.id);
      const tasks = await crmRepo.getTasks(currentActiveTenant.id);
      const interactions = await crmRepo.getInteractions(currentActiveTenant.id);
      const playbooks = await crmRepo.getPlaybooks();
      const templates = await crmRepo.getTemplates();
      const products = await crmRepo.getProducts(currentActiveTenant.id);

      set({
        activeTenant: currentActiveTenant,
        activeUser,
        tenants,
        users,
        stages,
        deals,
        accounts,
        contacts,
        tasks,
        interactions,
        playbooks,
        templates,
        products,
      });

      syncLegacyLocalStorage(deals, stages);
    } catch (err: unknown) {
      console.error('Error refrescando datos CRM:', err);
    }
  },

  setActiveTenant: async (id: string) => {
    await crmRepo.setActiveTenant(id);
    await get().refresh();
  },

  setActiveUser: async (id: string) => {
    await crmRepo.setActiveUser(id);
    const activeUser = await crmRepo.getActiveUser();
    set({ activeUser });
  },

  setTheme: (theme: 'light' | 'dark') => {
    localStorage.setItem(PREF_KEYS.THEME, theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    set({ theme });
  },

  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(next);
  },

  toggleSidebar: () => {
    const next = !get().sidebarCollapsed;
    localStorage.setItem(PREF_KEYS.SIDEBAR, String(next));
    set({ sidebarCollapsed: next });
  },

  moveDealStage: async (dealId: string, stageId: string, lossReason?: string) => {
    await crmRepo.moveDealStage(dealId, stageId, lossReason);
    await get().refresh();
  },

  advanceDealStage: async (dealId: string) => {
    await crmRepo.advanceDealStage(dealId);
    await get().refresh();
  },

  saveDeal: async (deal: Deal) => {
    await crmRepo.saveDeal(deal);
    await get().refresh();
  },

  addDeal: async (dealData) => {
    const { activeTenant, stages, contacts } = get();
    if (!activeTenant) throw new Error('No hay empresa activa seleccionada');

    const stage = stages.find((s) => s.id === dealData.stageId) || stages[0];
    const dealContacts = contacts.filter((c) => c.accountId === dealData.accountId);
    const hasDecisionMaker = dealContacts.some((c) => c.decisionRole === 'decision_maker');
    const hasChampion = dealContacts.some((c) => c.decisionRole === 'champion');

    let baseProb = Math.round((stage?.winProbability || 0.2) * 100);
    if (stage?.winProbability !== 1.0 && stage?.winProbability !== 0.0) {
      if (hasDecisionMaker) baseProb = Math.min(95, baseProb + 8);
      if (hasChampion) baseProb = Math.min(95, baseProb + 5);
    }

    const newDeal: Deal = {
      ...dealData,
      id: createEntityId('deal'),
      tenantId: activeTenant.id,
      daysInStage: 0,
      calculatedProbability: baseProb,
      currency: dealData.currency || 'USD',
    };

    await crmRepo.saveDeal(newDeal);
    await get().refresh();
    return newDeal;
  },

  deleteDeal: async (id: string) => {
    await crmRepo.deleteDeal(id);
    await get().refresh();
  },

  saveAccount: async (account: Account) => {
    await crmRepo.saveAccount(account);
    await get().refresh();
  },

  addAccount: async (accountData) => {
    const { activeTenant } = get();
    if (!activeTenant) throw new Error('No hay empresa activa seleccionada');

    const newAccount: Account = {
      ...accountData,
      id: createEntityId('acc'),
      tenantId: activeTenant.id,
    };

    await crmRepo.saveAccount(newAccount);
    await get().refresh();
    return newAccount;
  },

  deleteAccount: async (id: string) => {
    await crmRepo.deleteAccount(id);
    await get().refresh();
  },

  saveContact: async (contact: Contact) => {
    await crmRepo.saveContact(contact);
    await get().refresh();
  },

  addContact: async (contactData) => {
    const { activeTenant } = get();
    if (!activeTenant) throw new Error('No hay empresa activa seleccionada');

    const newContact: Contact = {
      ...contactData,
      id: createEntityId('cnt'),
      tenantId: activeTenant.id,
    };

    await crmRepo.saveContact(newContact);
    await get().refresh();
    return newContact;
  },

  deleteContact: async (id: string) => {
    await crmRepo.deleteContact(id);
    await get().refresh();
  },

  toggleTask: async (id: string) => {
    await crmRepo.toggleTask(id);
    await get().refresh();
  },

  saveTask: async (task: SalesTask) => {
    await crmRepo.saveTask(task);
    await get().refresh();
  },

  addTask: async (taskData) => {
    const { activeTenant } = get();
    if (!activeTenant) throw new Error('No hay empresa activa seleccionada');

    const newTask: SalesTask = {
      ...taskData,
      id: createEntityId('task'),
      tenantId: activeTenant.id,
    };

    await crmRepo.saveTask(newTask);
    await get().refresh();
    return newTask;
  },

  deleteTask: async (id: string) => {
    await crmRepo.deleteTask(id);
    await get().refresh();
  },

  saveInteraction: async (interaction: Interaction) => {
    await crmRepo.saveInteraction(interaction);
    await get().refresh();
  },

  addInteraction: async (interactionData) => {
    const { activeTenant } = get();
    if (!activeTenant) throw new Error('No hay empresa activa seleccionada');

    const newInteraction: Interaction = {
      ...interactionData,
      id: createEntityId('int'),
      tenantId: activeTenant.id,
      createdAt: new Date().toISOString(),
    };

    await crmRepo.saveInteraction(newInteraction);
    await get().refresh();
    return newInteraction;
  },

  deleteInteraction: async (id: string) => {
    await crmRepo.deleteInteraction(id);
    await get().refresh();
  },

  saveProduct: async (product: Product) => {
    await crmRepo.saveProduct(product);
    await get().refresh();
  },

  addProduct: async (productData) => {
    const { activeTenant } = get();
    if (!activeTenant) throw new Error('No hay empresa activa seleccionada');

    const newProduct: Product = {
      ...productData,
      id: createEntityId('prd'),
      tenantId: activeTenant.id,
    };

    await crmRepo.saveProduct(newProduct);
    await get().refresh();
    return newProduct;
  },

  deleteProduct: async (id: string) => {
    await crmRepo.deleteProduct(id);
    await get().refresh();
  },

  exportBackup: async () => {
    return crmRepo.exportBackup();
  },

  importBackup: async (backupData: unknown) => {
    await crmRepo.importBackup(backupData);
    await get().refresh();
  },

  resetToDefaults: async () => {
    await crmRepo.resetToDefaults();
    await get().refresh();
  },

  getForecastSummary: () => {
    const { deals, stages, users } = get();
    return calculateForecastSummary(deals, stages, users);
  },

  getEmployeeCapacityMetrics: () => {
    const { users, deals, stages } = get();
    return calculateEmployeeCapacityMetrics(users, deals, stages);
  },
}));
