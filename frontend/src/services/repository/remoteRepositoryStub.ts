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
  Product,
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

  async setActiveTenant(_id: string): Promise<void> {
    this.notImplemented('setActiveTenant');
  }

  async getUsers(_tenantId?: string): Promise<User[]> {
    this.notImplemented('getUsers');
  }

  async getActiveUser(): Promise<User> {
    this.notImplemented('getActiveUser');
  }

  async setActiveUser(_id: string): Promise<void> {
    this.notImplemented('setActiveUser');
  }

  async getStages(): Promise<Stage[]> {
    this.notImplemented('getStages');
  }

  async getDeals(_tenantId?: string): Promise<Deal[]> {
    this.notImplemented('getDeals');
  }

  async getDealById(_id: string): Promise<Deal | undefined> {
    this.notImplemented('getDealById');
  }

  async saveDeal(_deal: Deal): Promise<Deal> {
    this.notImplemented('saveDeal');
  }

  async moveDealStage(_dealId: string, _stageId: string, _lossReason?: string): Promise<Deal> {
    this.notImplemented('moveDealStage');
  }

  async advanceDealStage(_dealId: string): Promise<Deal> {
    this.notImplemented('advanceDealStage');
  }

  async deleteDeal(_id: string): Promise<void> {
    this.notImplemented('deleteDeal');
  }

  async getAccounts(_tenantId?: string): Promise<Account[]> {
    this.notImplemented('getAccounts');
  }

  async getAccountById(_id: string): Promise<Account | undefined> {
    this.notImplemented('getAccountById');
  }

  async saveAccount(_account: Account): Promise<Account> {
    this.notImplemented('saveAccount');
  }

  async deleteAccount(_id: string): Promise<void> {
    this.notImplemented('deleteAccount');
  }

  async getContacts(_tenantId?: string, _accountId?: string): Promise<Contact[]> {
    this.notImplemented('getContacts');
  }

  async getContactById(_id: string): Promise<Contact | undefined> {
    this.notImplemented('getContactById');
  }

  async saveContact(_contact: Contact): Promise<Contact> {
    this.notImplemented('saveContact');
  }

  async deleteContact(_id: string): Promise<void> {
    this.notImplemented('deleteContact');
  }

  async getTasks(_tenantId?: string): Promise<SalesTask[]> {
    this.notImplemented('getTasks');
  }

  async saveTask(_task: SalesTask): Promise<SalesTask> {
    this.notImplemented('saveTask');
  }

  async toggleTask(_id: string): Promise<SalesTask> {
    this.notImplemented('toggleTask');
  }

  async deleteTask(_id: string): Promise<void> {
    this.notImplemented('deleteTask');
  }

  async getInteractions(_tenantId?: string, _accountId?: string, _dealId?: string): Promise<Interaction[]> {
    this.notImplemented('getInteractions');
  }

  async saveInteraction(_interaction: Interaction): Promise<Interaction> {
    this.notImplemented('saveInteraction');
  }

  async deleteInteraction(_id: string): Promise<void> {
    this.notImplemented('deleteInteraction');
  }

  async getProducts(_tenantId?: string): Promise<Product[]> {
    this.notImplemented('getProducts');
  }

  async saveProduct(_product: Product): Promise<Product> {
    this.notImplemented('saveProduct');
  }

  async deleteProduct(_id: string): Promise<void> {
    this.notImplemented('deleteProduct');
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

  async importBackup(_backupData: unknown): Promise<void> {
    this.notImplemented('importBackup');
  }

  async resetToDefaults(): Promise<void> {
    this.notImplemented('resetToDefaults');
  }
}
