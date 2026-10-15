import React, { useEffect, useState } from 'react';
import { Header } from './components/common/Header';
import { Navigation, TabId } from './components/common/Navigation';
import { PipelineView } from './components/pipeline/PipelineView';
import { CapacityManagerView } from './components/capacity/CapacityManagerView';
import { Customer360View } from './components/customer360/Customer360View';
import { PlaybookView } from './components/playbook/PlaybookView';
import { TasksView } from './components/tasks/TasksView';
import { useCrmStore } from './store/crmStore';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('pipeline');

  const {
    isInitialized,
    isLoading,
    init,
    activeUser,
    activeTenant,
    tasks,
    getForecastSummary,
  } = useCrmStore();

  useEffect(() => {
    void init();
  }, [init]);

  const forecast = isInitialized ? getForecastSummary() : null;
  const stalledCount = forecast?.stalledDealsCount ?? 0;
  const pendingTasksCount = tasks.filter((t) => !t.completed).length;

  const isManager = activeUser?.role === 'director' || activeUser?.role === 'manager';

  if (!isInitialized && isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--paper)] text-[var(--ink)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[var(--blue)] text-white font-bold text-xl flex items-center justify-center animate-pulse shadow-md">
            M
          </div>
          <p className="text-sm font-medium text-[var(--muted)]">Cargando Mefisto CRM...</p>
        </div>
      </div>
    );
  }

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
            <span className="font-semibold text-[var(--ink)]">Mefisto CRM</span>
            <span>Plataforma comercial y gestión de capacidad para pymes</span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Empresa activa: {activeTenant?.name || 'Cargando...'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
