import { IndexedDbCrmRepository } from './indexedDbRepository';
import type { CrmRepository } from './crmRepository';

// Instancia singleton por defecto de la aplicación en modo cliente (IndexedDB)
export const crmRepo: CrmRepository = new IndexedDbCrmRepository();

export * from './crmRepository';
export * from './indexedDbRepository';
export * from './remoteRepositoryStub';
