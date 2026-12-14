/**
 * Mefisto CRM - Adapter de compatibilidad para CRMStorageService
 *
 * Delega 100% en Zustand (`useCrmStore`) e IndexedDB (`crmRepo`).
 * Genera IDs únicos monotónicos consistentes entre la respuesta síncrona y la persistencia.
 */

import { useCrmStore, createEntityId } from '../store/crmStore';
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
  INITIAL_PRODUCTS,
} from './mockData';

class CRMStorageService {
  public subscribe(callback: () => void): () => void {
    return useCrmStore.subscribe(() => {
      callback();
    });
  }

  public resetToDefaults(): void {
    void useCrmStore.getState().resetToDefaults();
  }

  // --- Auth & Tenant Context ---
  public getTenants(): Tenant[] {
    const list = useCrmStore.getState().tenants;
    return list.length > 0 ? list : INITIAL_TENANTS;
  }

  public getActiveTenant(): Tenant {
    const active = useCrmStore.getState().activeTenant;
    if (active) return active;
    const all = this.getTenants();
    return all[0];
  }

  public setActiveTenant(id: string): void {
    void useCrmStore.getState().setActiveTenant(id);
  }

  public getUsers(): User[] {
    const list = useCrmStore.getState().users;
    return list.length > 0 ? list : INITIAL_USERS;
  }

  public getActiveUser(): User {
    const active = useCrmStore.getState().activeUser;
    if (active) return active;
    const all = this.getUsers();
    return all[0];
  }

  public setActiveUser(id: string): void {
    void useCrmStore.getState().setActiveUser(id);
  }

  // --- Stages ---
  public getStages(): Stage[] {
    const list = useCrmStore.getState().stages;
    return list.length > 0 ? list : INITIAL_STAGES;
  }

  // --- Accounts ---
  public getAccounts(): Account[] {
    const list = useCrmStore.getState().accounts;
    const tenant = this.getActiveTenant();
    if (list.length > 0) return list;
    return INITIAL_ACCOUNTS.filter((a) => a.tenantId === tenant.id);
  }

  public addAccount(account: Omit<Account, 'id' | 'tenantId'>): Account {
    const tenant = this.getActiveTenant();
    const newAccount: Account = {
      ...account,
      id: createEntityId('acc'),
      tenantId: tenant.id,
    };
    void useCrmStore.getState().saveAccount(newAccount);
    return newAccount;
  }

  public saveAccount(account: Account): void {
    void useCrmStore.getState().saveAccount(account);
  }

  public deleteAccount(id: string): void {
    void useCrmStore.getState().deleteAccount(id);
  }

  // --- Contacts ---
  public getContacts(): Contact[] {
    const list = useCrmStore.getState().contacts;
    const tenant = this.getActiveTenant();
    if (list.length > 0) return list;
    return INITIAL_CONTACTS.filter((c) => c.tenantId === tenant.id);
  }

  public addContact(contact: Omit<Contact, 'id' | 'tenantId'>): Contact {
    const tenant = this.getActiveTenant();
    const newContact: Contact = {
      ...contact,
      id: createEntityId('cnt'),
      tenantId: tenant.id,
    };
    void useCrmStore.getState().saveContact(newContact);
    return newContact;
  }

  public saveContact(contact: Contact): void {
    void useCrmStore.getState().saveContact(contact);
  }

  public deleteContact(id: string): void {
    void useCrmStore.getState().deleteContact(id);
  }

  // --- Deals ---
  public getDeals(): Deal[] {
    const list = useCrmStore.getState().deals;
    const tenant = this.getActiveTenant();
    if (list.length > 0) return list;
    return INITIAL_DEALS.filter((d) => d.tenantId === tenant.id);
  }

  public updateDealStage(dealId: string, targetStageId: string, lossReason?: string): void {
    void useCrmStore.getState().moveDealStage(dealId, targetStageId, lossReason);
  }

  public addDeal(deal: Omit<Deal, 'id' | 'tenantId' | 'daysInStage' | 'calculatedProbability'>): Deal {
    const tenant = this.getActiveTenant();
    const stages = this.getStages();
    const stage = stages.find((s) => s.id === deal.stageId) || stages[0];
    const contacts = this.getContacts().filter((c) => c.accountId === deal.accountId);
    const hasDecisionMaker = contacts.some((c) => c.decisionRole === 'decision_maker');
    const hasChampion = contacts.some((c) => c.decisionRole === 'champion');

    let baseProb = Math.round((stage?.winProbability || 0.2) * 100);
    if (stage?.winProbability !== 1.0 && stage?.winProbability !== 0.0) {
      if (hasDecisionMaker) baseProb = Math.min(95, baseProb + 8);
      if (hasChampion) baseProb = Math.min(95, baseProb + 5);
    }

    const newDeal: Deal = {
      ...deal,
      id: createEntityId('deal'),
      tenantId: tenant.id,
      daysInStage: 0,
      calculatedProbability: baseProb,
      currency: deal.currency || 'USD',
    };

    void useCrmStore.getState().saveDeal(newDeal);
    return newDeal;
  }

  public saveDeal(deal: Deal): void {
    void useCrmStore.getState().saveDeal(deal);
  }

  public deleteDeal(id: string): void {
    void useCrmStore.getState().deleteDeal(id);
  }

  // --- Interactions ---
  public getInteractions(): Interaction[] {
    const list = useCrmStore.getState().interactions;
    const tenant = this.getActiveTenant();
    if (list.length > 0) return list;
    return INITIAL_INTERACTIONS.filter((i) => i.tenantId === tenant.id);
  }

  public addInteraction(interaction: Omit<Interaction, 'id' | 'tenantId' | 'createdAt'>): Interaction {
    const tenant = this.getActiveTenant();
    const newInt: Interaction = {
      ...interaction,
      id: createEntityId('int'),
      tenantId: tenant.id,
      createdAt: new Date().toISOString(),
    };
    void useCrmStore.getState().saveInteraction(newInt);
    return newInt;
  }

  public deleteInteraction(id: string): void {
    void useCrmStore.getState().deleteInteraction(id);
  }

  // --- Tasks ---
  public getTasks(): SalesTask[] {
    const list = useCrmStore.getState().tasks;
    const tenant = this.getActiveTenant();
    if (list.length > 0) return list;
    return INITIAL_TASKS.filter((t) => t.tenantId === tenant.id);
  }

  public toggleTask(taskId: string): void {
    void useCrmStore.getState().toggleTask(taskId);
  }

  public addTask(task: Omit<SalesTask, 'id' | 'tenantId'>): SalesTask {
    const tenant = this.getActiveTenant();
    const newTask: SalesTask = {
      ...task,
      id: createEntityId('task'),
      tenantId: tenant.id,
    };
    void useCrmStore.getState().saveTask(newTask);
    return newTask;
  }

  public saveTask(task: SalesTask): void {
    void useCrmStore.getState().saveTask(task);
  }

  public deleteTask(id: string): void {
    void useCrmStore.getState().deleteTask(id);
  }

  // --- Products (Bimonetary Catalog) ---
  public getProducts(): Product[] {
    const list = useCrmStore.getState().products;
    const tenant = this.getActiveTenant();
    if (list.length > 0) return list;
    return INITIAL_PRODUCTS.filter((p) => p.tenantId === tenant.id);
  }

  public addProduct(product: Omit<Product, 'id' | 'tenantId'>): Product {
    const tenant = this.getActiveTenant();
    const newProduct: Product = {
      ...product,
      id: createEntityId('prd'),
      tenantId: tenant.id,
    };
    void useCrmStore.getState().saveProduct(newProduct);
    return newProduct;
  }

  public saveProduct(product: Product): void {
    void useCrmStore.getState().saveProduct(product);
  }

  public deleteProduct(id: string): void {
    void useCrmStore.getState().deleteProduct(id);
  }

  // --- Playbooks & Templates ---
  public getPlaybooks(): ObjectionPlaybook[] {
    const list = useCrmStore.getState().playbooks;
    return list.length > 0 ? list : INITIAL_PLAYBOOKS;
  }

  public getTemplates(): CommunicationTemplate[] {
    const list = useCrmStore.getState().templates;
    return list.length > 0 ? list : INITIAL_TEMPLATES;
  }

  // --- Advanced Capacity Planning & Forecast ---
  public getEmployeeCapacityMetrics(): EmployeeCapacityMetrics[] {
    return useCrmStore.getState().getEmployeeCapacityMetrics();
  }

  public getForecastSummary() {
    return useCrmStore.getState().getForecastSummary();
  }
}

export const crmStorage = new CRMStorageService();
