/**
 * Mefisto CRM - Remote CrmRepository Stub (Supabase / PostgreSQL)
 * 
 * Este adaptador deja preparada la interfaz para una futura integración
 * con backend cloud (Supabase / PostgreSQL + RLS con aislamiento multi-empresa).
 * Cumple estrictamente la interfaz CrmRepository.
 */

import type { CrmRepository } from './crmRepository';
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
  CrmDatabaseBackup,
} from '../../types/schemas';

export class RemoteCrmRepositoryStub implements CrmRepository {
  private endpointUrl: string;

  constructor(endpointUrl = 'https://api.mefistocrm.ar/v1') {
    this.endpointUrl = endpointUrl;
  }

  private notImplemented(methodName: string): never {
    throw new Error(
      `RemoteCrmRepositoryStub.${methodName}() no está implementado aún en modo cliente. ` +
      `La aplicación está configurada en 'Modo local (IndexedDB)'. ` +
      `Para activar el backend real en ${this.endpointUrl}, configure las credenciales en .env.`
    );
  }

  async getTenants(): Promise<Tenant[]> {
    this.notImplemented('getTenants');
  }

  async getActiveTenant(): Promise<Tenant> {
    this.notImplemented('getActiveTenant');
  }

  async setActiveTenant(id: string): Promise<void> {
    this.notImplemented('setActiveTenant');
  }

  async getUsers(tenantId?: string): Promise<User[]> {
    this.notImplemented('getUsers');
  }

  async getActiveUser(): Promise<User> {
    this.notImplemented('getActiveUser');
  }

  async setActiveUser(id: string): Promise<void> {
    this.notImplemented('setActiveUser');
  }

  async getStages(): Promise<Stage[]> {
    this.notImplemented('getStages');
  }

  async getDeals(tenantId?: string): Promise<Deal[]> {
    this.notImplemented('getDeals');
  }

  async getDealById(id: string): Promise<Deal | undefined> {
    this.notImplemented('getDealById');
  }

  async saveDeal(deal: Deal): Promise<Deal> {
    this.notImplemented('saveDeal');
  }

  async moveDealStage(dealId: string, stageId: string, lossReason?: string): Promise<Deal> {
    this.notImplemented('moveDealStage');
  }

  async advanceDealStage(dealId: string): Promise<Deal> {
    this.notImplemented('advanceDealStage');
  }

  async deleteDeal(id: string): Promise<void> {
    this.notImplemented('deleteDeal');
  }

  async getAccounts(tenantId?: string): Promise<Account[]> {
    this.notImplemented('getAccounts');
  }

  async getAccountById(id: string): Promise<Account | undefined> {
    this.notImplemented('getAccountById');
  }

  async saveAccount(account: Account): Promise<Account> {
    this.notImplemented('saveAccount');
  }

  async deleteAccount(id: string): Promise<void> {
    this.notImplemented('deleteAccount');
  }

  async getContacts(tenantId?: string, accountId?: string): Promise<Contact[]> {
    this.notImplemented('getContacts');
  }

  async getContactById(id: string): Promise<Contact | undefined> {
    this.notImplemented('getContactById');
  }

  async saveContact(contact: Contact): Promise<Contact> {
    this.notImplemented('saveContact');
  }

  async deleteContact(id: string): Promise<void> {
    this.notImplemented('deleteContact');
  }

  async getTasks(tenantId?: string): Promise<SalesTask[]> {
    this.notImplemented('getTasks');
  }

  async saveTask(task: SalesTask): Promise<SalesTask> {
    this.notImplemented('saveTask');
  }

  async toggleTask(id: string): Promise<SalesTask> {
    this.notImplemented('toggleTask');
  }

  async deleteTask(id: string): Promise<void> {
    this.notImplemented('deleteTask');
  }

  async getInteractions(tenantId?: string, accountId?: string, dealId?: string): Promise<Interaction[]> {
    this.notImplemented('getInteractions');
  }

  async saveInteraction(interaction: Interaction): Promise<Interaction> {
    this.notImplemented('saveInteraction');
  }

  async getPlaybooks(): Promise<ObjectionPlaybook[]> {
    this.notImplemented('getPlaybooks');
  }

  async getTemplates(): Promise<CommunicationTemplate[]> {
    this.notImplemented('getTemplates');
  }

  async exportBackup(): Promise<CrmDatabaseBackup> {
    this.notImplemented('exportBackup');
  }

  async importBackup(backupData: unknown): Promise<void> {
    this.notImplemented('importBackup');
  }

  async resetToDefaults(): Promise<void> {
    this.notImplemented('resetToDefaults');
  }
}
