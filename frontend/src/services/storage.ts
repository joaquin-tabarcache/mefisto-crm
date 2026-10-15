import {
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
  EmployeeCapacityMetrics,
} from '../types/crm';
import {
  INITIAL_TENANTS,
  INITIAL_USERS,
  INITIAL_STAGES,
  INITIAL_ACCOUNTS,
  INITIAL_CONTACTS,
  INITIAL_DEALS,
  INITIAL_INTERACTIONS,
  INITIAL_TASKS,
  INITIAL_PLAYBOOKS,
  INITIAL_TEMPLATES,
} from './mockData';

const STORAGE_KEYS = {
  TENANTS: 'mefisto_crm_tenants',
  USERS: 'mefisto_crm_users',
  STAGES: 'mefisto_crm_stages',
  ACCOUNTS: 'mefisto_crm_accounts',
  CONTACTS: 'mefisto_crm_contacts',
  DEALS: 'mefisto_crm_deals',
  INTERACTIONS: 'mefisto_crm_interactions',
  TASKS: 'mefisto_crm_tasks',
  PLAYBOOKS: 'mefisto_crm_playbooks',
  TEMPLATES: 'mefisto_crm_templates',
  ACTIVE_TENANT_ID: 'mefisto_crm_active_tenant',
  ACTIVE_USER_ID: 'mefisto_crm_active_user',
  THEME: 'mefisto_crm_theme',
};

class CRMStorageService {
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.ensureInitialized();
  }

  private ensureInitialized() {
    if (!localStorage.getItem(STORAGE_KEYS.TENANTS)) {
      this.resetToDefaults();
    }
  }

  public resetToDefaults() {
    localStorage.setItem(STORAGE_KEYS.TENANTS, JSON.stringify(INITIAL_TENANTS));
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
    localStorage.setItem(STORAGE_KEYS.STAGES, JSON.stringify(INITIAL_STAGES));
    localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(INITIAL_ACCOUNTS));
    localStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(INITIAL_CONTACTS));
    localStorage.setItem(STORAGE_KEYS.DEALS, JSON.stringify(INITIAL_DEALS));
    localStorage.setItem(STORAGE_KEYS.INTERACTIONS, JSON.stringify(INITIAL_INTERACTIONS));
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(INITIAL_TASKS));
    localStorage.setItem(STORAGE_KEYS.PLAYBOOKS, JSON.stringify(INITIAL_PLAYBOOKS));
    localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(INITIAL_TEMPLATES));
    localStorage.setItem(STORAGE_KEYS.ACTIVE_TENANT_ID, INITIAL_TENANTS[0].id);
    localStorage.setItem(STORAGE_KEYS.ACTIVE_USER_ID, INITIAL_USERS[0].id);
    this.notify();
  }

  public subscribe(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private notify() {
    this.listeners.forEach((cb) => cb());
  }

  private getList<T>(key: string, fallback: T[]): T[] {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  private setList<T>(key: string, data: T[]) {
    localStorage.setItem(key, JSON.stringify(data));
    this.notify();
  }

  // --- Auth & Tenant Context ---
  public getTenants(): Tenant[] {
    return this.getList<Tenant>(STORAGE_KEYS.TENANTS, INITIAL_TENANTS);
  }

  public getActiveTenant(): Tenant {
    const tenants = this.getTenants();
    const id = localStorage.getItem(STORAGE_KEYS.ACTIVE_TENANT_ID);
    return tenants.find((t) => t.id === id) || tenants[0];
  }

  public setActiveTenant(id: string) {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_TENANT_ID, id);
    // When tenant changes, default to first user in that tenant
    const usersInTenant = this.getUsers().filter((u) => u.tenantId === id);
    if (usersInTenant.length > 0) {
      this.setActiveUser(usersInTenant[0].id);
    }
    this.notify();
  }

  public getUsers(): User[] {
    return this.getList<User>(STORAGE_KEYS.USERS, INITIAL_USERS);
  }

  public getActiveUser(): User {
    const users = this.getUsers();
    const activeTenant = this.getActiveTenant();
    const id = localStorage.getItem(STORAGE_KEYS.ACTIVE_USER_ID);
    const found = users.find((u) => u.id === id && u.tenantId === activeTenant.id);
    if (found) return found;
    const fallback = users.find((u) => u.tenantId === activeTenant.id) || users[0];
    return fallback;
  }

  public setActiveUser(id: string) {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_USER_ID, id);
    this.notify();
  }

  // --- Pipeline Stages ---
  public getStages(): Stage[] {
    return this.getList<Stage>(STORAGE_KEYS.STAGES, INITIAL_STAGES).sort((a, b) => a.order - b.order);
  }

  // --- Accounts ---
  public getAccounts(): Account[] {
    const tenant = this.getActiveTenant();
    return this.getList<Account>(STORAGE_KEYS.ACCOUNTS, INITIAL_ACCOUNTS).filter(
      (a) => a.tenantId === tenant.id
    );
  }

  public addAccount(account: Omit<Account, 'id' | 'tenantId'>): Account {
    const tenant = this.getActiveTenant();
    const all = this.getList<Account>(STORAGE_KEYS.ACCOUNTS, INITIAL_ACCOUNTS);
    const newAccount: Account = {
      ...account,
      id: `acc-${Date.now()}`,
      tenantId: tenant.id,
    };
    this.setList(STORAGE_KEYS.ACCOUNTS, [newAccount, ...all]);
    return newAccount;
  }

  // --- Contacts ---
  public getContacts(): Contact[] {
    const tenant = this.getActiveTenant();
    return this.getList<Contact>(STORAGE_KEYS.CONTACTS, INITIAL_CONTACTS).filter(
      (c) => c.tenantId === tenant.id
    );
  }

  public addContact(contact: Omit<Contact, 'id' | 'tenantId'>): Contact {
    const tenant = this.getActiveTenant();
    const all = this.getList<Contact>(STORAGE_KEYS.CONTACTS, INITIAL_CONTACTS);
    const newContact: Contact = {
      ...contact,
      id: `cnt-${Date.now()}`,
      tenantId: tenant.id,
    };
    this.setList(STORAGE_KEYS.CONTACTS, [newContact, ...all]);
    return newContact;
  }

  // --- Deals & Scoring Algorithm ---
  public getDeals(): Deal[] {
    const tenant = this.getActiveTenant();
    return this.getList<Deal>(STORAGE_KEYS.DEALS, INITIAL_DEALS).filter(
      (d) => d.tenantId === tenant.id
    );
  }

  public updateDealStage(dealId: string, targetStageId: string, lossReason?: string) {
    const all = this.getList<Deal>(STORAGE_KEYS.DEALS, INITIAL_DEALS);
    const stages = this.getStages();
    const targetStage = stages.find((s) => s.id === targetStageId);
    if (!targetStage) return;

    const isWon = targetStage.winProbability === 1.0;
    const isLost = targetStage.winProbability === 0.0;

    const updated = all.map((d) => {
      if (d.id !== dealId) return d;
      const contacts = this.getContacts().filter((c) => c.accountId === d.accountId);
      const hasDecisionMaker = contacts.some((c) => c.decisionRole === 'decision_maker');
      const hasChampion = contacts.some((c) => c.decisionRole === 'champion');

      // Algorithmic Probability Score:
      let baseProb = Math.round(targetStage.winProbability * 100);
      if (!isWon && !isLost) {
        if (hasDecisionMaker) baseProb = Math.min(95, baseProb + 8);
        if (hasChampion) baseProb = Math.min(95, baseProb + 5);
        if (d.daysInStage > targetStage.slaDays && targetStage.slaDays > 0) {
          baseProb = Math.max(10, baseProb - 15);
        }
      } else if (isWon) {
        baseProb = 100;
      } else if (isLost) {
        baseProb = 0;
      }

      return {
        ...d,
        stageId: targetStageId,
        daysInStage: 0,
        calculatedProbability: baseProb,
        isClosedWon: isWon,
        isClosedLost: isLost,
        lossReason: isLost ? lossReason || 'Descarte no especificado' : undefined,
      };
    });

    this.setList(STORAGE_KEYS.DEALS, updated);
  }

  public addDeal(deal: Omit<Deal, 'id' | 'tenantId' | 'daysInStage' | 'calculatedProbability'>): Deal {
    const tenant = this.getActiveTenant();
    const stages = this.getStages();
    const stage = stages.find((s) => s.id === deal.stageId) || stages[0];
    const all = this.getList<Deal>(STORAGE_KEYS.DEALS, INITIAL_DEALS);

    const newDeal: Deal = {
      ...deal,
      id: `deal-${Date.now()}`,
      tenantId: tenant.id,
      daysInStage: 0,
      calculatedProbability: Math.round(stage.winProbability * 100),
    };

    this.setList(STORAGE_KEYS.DEALS, [newDeal, ...all]);
    return newDeal;
  }

  // --- Interactions & Timeline ---
  public getInteractions(): Interaction[] {
    const tenant = this.getActiveTenant();
    return this.getList<Interaction>(STORAGE_KEYS.INTERACTIONS, INITIAL_INTERACTIONS).filter(
      (i) => i.tenantId === tenant.id
    );
  }

  public addInteraction(interaction: Omit<Interaction, 'id' | 'tenantId' | 'createdAt'>): Interaction {
    const tenant = this.getActiveTenant();
    const all = this.getList<Interaction>(STORAGE_KEYS.INTERACTIONS, INITIAL_INTERACTIONS);
    const newInt: Interaction = {
      ...interaction,
      id: `int-${Date.now()}`,
      tenantId: tenant.id,
      createdAt: new Date().toISOString(),
    };
    this.setList(STORAGE_KEYS.INTERACTIONS, [newInt, ...all]);
    return newInt;
  }

  // --- Sales Tasks ---
  public getTasks(): SalesTask[] {
    const tenant = this.getActiveTenant();
    return this.getList<SalesTask>(STORAGE_KEYS.TASKS, INITIAL_TASKS).filter(
      (t) => t.tenantId === tenant.id
    );
  }

  public toggleTask(taskId: string) {
    const all = this.getList<SalesTask>(STORAGE_KEYS.TASKS, INITIAL_TASKS);
    const updated = all.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t));
    this.setList(STORAGE_KEYS.TASKS, updated);
  }

  public addTask(task: Omit<SalesTask, 'id' | 'tenantId'>): SalesTask {
    const tenant = this.getActiveTenant();
    const all = this.getList<SalesTask>(STORAGE_KEYS.TASKS, INITIAL_TASKS);
    const newTask: SalesTask = {
      ...task,
      id: `task-${Date.now()}`,
      tenantId: tenant.id,
    };
    this.setList(STORAGE_KEYS.TASKS, [newTask, ...all]);
    return newTask;
  }

  // --- Objection Playbooks & Templates ---
  public getPlaybooks(): ObjectionPlaybook[] {
    return this.getList<ObjectionPlaybook>(STORAGE_KEYS.PLAYBOOKS, INITIAL_PLAYBOOKS);
  }

  public getTemplates(): CommunicationTemplate[] {
    return this.getList<CommunicationTemplate>(STORAGE_KEYS.TEMPLATES, INITIAL_TEMPLATES);
  }

  // --- Advanced Capacity Planning for Managers ---
  public getEmployeeCapacityMetrics(): EmployeeCapacityMetrics[] {
    const tenant = this.getActiveTenant();
    const users = this.getUsers().filter((u) => u.tenantId === tenant.id && u.role !== 'admin');
    const deals = this.getDeals();
    const stages = this.getStages();

    return users.map((user) => {
      const userDeals = deals.filter((d) => d.assignedToId === user.id && !d.isClosedLost);
      const activeDeals = userDeals.filter((d) => !d.isClosedWon);
      const wonDeals = deals.filter((d) => d.assignedToId === user.id && d.isClosedWon);

      const totalPipelineValue = activeDeals.reduce((sum, d) => sum + d.value, 0);
      const weightedPipelineValue = activeDeals.reduce((sum, d) => {
        const stage = stages.find((s) => s.id === d.stageId);
        const prob = stage ? stage.winProbability : 0.2;
        return sum + d.value * prob;
      }, 0);

      const wonRevenue = wonDeals.reduce((sum, d) => sum + d.value, 0);
      const quotaAttainment = user.quotaMonthly > 0 ? (wonRevenue / user.quotaMonthly) * 100 : 0;
      const utilizationRate = user.maxActiveDeals > 0 ? (activeDeals.length / user.maxActiveDeals) * 100 : 0;

      let status: 'safe' | 'optimal' | 'warning' | 'overloaded' = 'safe';
      if (utilizationRate > 100) status = 'overloaded';
      else if (utilizationRate >= 80) status = 'warning';
      else if (utilizationRate >= 50) status = 'optimal';

      const stalledDealsCount = activeDeals.filter((d) => {
        const stage = stages.find((s) => s.id === d.stageId);
        return stage && stage.slaDays > 0 && d.daysInStage > stage.slaDays;
      }).length;

      const totalFinished = wonDeals.length + deals.filter((d) => d.assignedToId === user.id && d.isClosedLost).length;
      const winRate = totalFinished > 0 ? (wonDeals.length / totalFinished) * 100 : 55;

      return {
        user,
        activeDealsCount: activeDeals.length,
        totalPipelineValue,
        weightedPipelineValue,
        quotaAttainmentPercentage: Math.round(quotaAttainment),
        capacityUtilizationPercentage: Math.round(utilizationRate),
        status,
        averageWinRate: Math.round(winRate),
        stalledDealsCount,
      };
    });
  }

  // --- Executive Forecast Summary ---
  public getForecastSummary() {
    const deals = this.getDeals();
    const stages = this.getStages();
    const users = this.getUsers().filter((u) => u.tenantId === this.getActiveTenant().id);
    const totalTeamQuota = users.reduce((sum, u) => sum + (u.quotaMonthly || 0), 0);

    const activeDeals = deals.filter((d) => !d.isClosedWon && !d.isClosedLost);
    const wonDeals = deals.filter((d) => d.isClosedWon);

    const totalPipeline = activeDeals.reduce((sum, d) => sum + d.value, 0);
    const weightedForecast = activeDeals.reduce((sum, d) => {
      const stage = stages.find((s) => s.id === d.stageId);
      const prob = stage ? stage.winProbability : 0.2;
      return sum + d.value * prob;
    }, 0);

    // Commit Forecast: deals in Stage 4 (Negotiation) + Won
    const negotiationStage = stages.find((s) => s.order === 4 || s.id === 'stg_negociacion_legales');
    const proposalStage = stages.find((s) => s.order === 3 || s.id === 'stg_propuesta_roi');

    const commitDeals = activeDeals.filter(
      (d) => negotiationStage && d.stageId === negotiationStage.id
    );
    const commitForecast = commitDeals.reduce((sum, d) => sum + d.value, 0) + wonDeals.reduce((s, d) => s + d.value, 0);

    // Best Case: all deals in Stage 3, Stage 4 + Won
    const bestCaseDeals = activeDeals.filter(
      (d) =>
        (proposalStage && d.stageId === proposalStage.id) ||
        (negotiationStage && d.stageId === negotiationStage.id)
    );
    const bestCaseForecast = bestCaseDeals.reduce((sum, d) => sum + d.value, 0) + wonDeals.reduce((s, d) => s + d.value, 0);

    const coverageRatio = totalTeamQuota > 0 ? totalPipeline / totalTeamQuota : 0;

    return {
      totalPipeline,
      weightedForecast: Math.round(weightedForecast),
      commitForecast,
      bestCaseForecast,
      totalTeamQuota,
      coverageRatio: Number(coverageRatio.toFixed(2)),
      activeDealsCount: activeDeals.length,
      wonRevenue: wonDeals.reduce((s, d) => s + d.value, 0),
      stalledDealsCount: activeDeals.filter((d) => {
        const stage = stages.find((s) => s.id === d.stageId);
        return stage && stage.slaDays > 0 && d.daysInStage > stage.slaDays;
      }).length,
    };
  }
}

export const crmStorage = new CRMStorageService();
