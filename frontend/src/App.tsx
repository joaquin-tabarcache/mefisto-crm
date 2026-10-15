import React, { useState, useEffect } from 'react';
import { Header } from './components/common/Header';
import { Navigation, TabId } from './components/common/Navigation';
import { PipelineView } from './components/pipeline/PipelineView';
import { CapacityManagerView } from './components/capacity/CapacityManagerView';
import { Customer360View } from './components/customer360/Customer360View';
import { PlaybookView } from './components/playbook/PlaybookView';
import { TasksView } from './components/tasks/TasksView';
import { crmStorage } from './services/storage';
import { User, Tenant } from './types/crm';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('pipeline');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentTenant, setCurrentTenant] = useState<Tenant | null>(null);
  const [stalledCount, setStalledCount] = useState<number>(0);
  const [pendingTasksCount, setPendingTasksCount] = useState<number>(0);

  const refreshState = () => {
    const user = crmStorage.getActiveUser();
    const tenant = crmStorage.getActiveTenant();
    setCurrentUser(user);
    setCurrentTenant(tenant);

    const forecast = crmStorage.getForecastSummary();
    setStalledCount(forecast.stalledDealsCount);

    const tasks = crmStorage.getTasks();
    setPendingTasksCount(tasks.filter((t) => !t.completed).length);
  };

  useEffect(() => {
    refreshState();
    const unsub = crmStorage.subscribe(refreshState);
    return () => unsub();
  }, []);

  const isManager = currentUser?.role === 'director' || currentUser?.role === 'manager';

  return (
    <div className="min-h-full flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      {/* Top Header with Multi-Tenant & Multi-User Switcher */}
      <Header />

      {/* Main Tab Navigation with Hermes V2 Eyebrows */}
      <Navigation
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isManager={isManager}
        stalledCount={stalledCount}
        pendingTasksCount={pendingTasksCount}
      />

      {/* Main Body */}
      <main className="flex-1 flex flex-col">
        {activeTab === 'pipeline' && <PipelineView />}
        {activeTab === 'capacity' && <CapacityManagerView />}
        {activeTab === 'customer360' && <Customer360View />}
        {activeTab === 'playbook' && <PlaybookView />}
        {activeTab === 'tasks' && <TasksView />}
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-[var(--line)] bg-[var(--paper)] py-5 px-4 lg:px-8 text-xs text-[var(--muted)]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[var(--ink)]">
              Mefisto CRM
            </span>
            <span>Plataforma comercial y gestión de capacidad</span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Empresa activa: {currentTenant?.name}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
