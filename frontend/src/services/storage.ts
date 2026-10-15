/**
 * Mefisto CRM - Adapter de compatibilidad para CRMStorageService
 * 
 * Reemplazado por Zustand (`useCrmStore`) e IndexedDB (`crmRepo`).
 * No utiliza `localStorage` para entidades de dominio (negocios, contactos, etc.).
 * Mantiene la firma para compatibilidad regresiva en lo que se migran los componentes.
 */

import { useCrmStore } from '../store/crmStore';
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
      id: `acc-${Date.now()}`,
      tenantId: tenant.id,
    };
    void useCrmStore.getState().addAccount(account);
    return newAccount;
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
      id: `cnt-${Date.now()}`,
      tenantId: tenant.id,
    };
    void useCrmStore.getState().addContact(contact);
    return newContact;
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

    const newDeal: Deal = {
      ...deal,
      id: `deal-${Date.now()}`,
      tenantId: tenant.id,
      daysInStage: 0,
      calculatedProbability: Math.round(stage.winProbability * 100),
      currency: deal.currency || 'USD',
    };

    void useCrmStore.getState().addDeal(deal);
    return newDeal;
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
      id: `int-${Date.now()}`,
      tenantId: tenant.id,
      createdAt: new Date().toISOString(),
    };
    void useCrmStore.getState().addInteraction(interaction);
    return newInt;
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
      id: `task-${Date.now()}`,
      tenantId: tenant.id,
    };
    void useCrmStore.getState().addTask(task);
    return newTask;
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
