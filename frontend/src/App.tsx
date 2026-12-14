import React, { useEffect, Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Header } from './components/common/Header';
import { Navigation } from './components/common/Navigation';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { Toaster } from './components/ui/sonner';
import { useCrmStore } from './store/crmStore';

// Lazy-loaded routes for optimal chunking and performance
const TodayView = lazy(() => import('./components/today/TodayView'));
const PipelineView = lazy(() =>
  import('./components/pipeline/PipelineView').then((m) => ({ default: m.PipelineView }))
);
const CapacityManagerView = lazy(() =>
  import('./components/capacity/CapacityManagerView').then((m) => ({
    default: m.CapacityManagerView,
  }))
);
const Customer360View = lazy(() =>
  import('./components/customer360/Customer360View').then((m) => ({
    default: m.Customer360View,
  }))
);
const PlaybookView = lazy(() =>
  import('./components/playbook/PlaybookView').then((m) => ({ default: m.PlaybookView }))
);
const TasksView = lazy(() =>
  import('./components/tasks/TasksView').then((m) => ({ default: m.TasksView }))
);
const CatalogView = lazy(() =>
  import('./components/catalog/CatalogView').then((m) => ({ default: m.CatalogView }))
);

export const App: React.FC = () => {
  const location = useLocation();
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
          <div className="w-10 h-10 rounded-lg bg-[var(--blue)] text-white font-bold text-xl flex items-center justify-center animate-pulse shadow-md select-none">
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
        isManager={isManager}
        stalledCount={stalledCount}
        pendingTasksCount={pendingTasksCount}
      />

      {/* Main Body with Lazy Routing */}
      <main className="flex-1 flex flex-col">
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center p-12">
              <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--muted)]">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--blue)] animate-ping" />
                <span>Cargando sección...</span>
              </div>
            </div>
          }
        >
          <div key={location.pathname} className="animate-view-enter flex-1 flex flex-col">
            <Routes>
              <Route path="/" element={<Navigate to="/ventas" replace />} />
              <Route path="/hoy" element={<TodayView />} />
              <Route path="/ventas" element={<PipelineView />} />
              <Route path="/cuentas" element={<Customer360View />} />
              <Route path="/cuentas/:id" element={<Customer360View />} />
              <Route path="/catalogo" element={<CatalogView />} />
              <Route path="/guias" element={<PlaybookView />} />
              <Route path="/tareas" element={<TasksView />} />
              <Route
                path="/equipo"
                element={
                  <ProtectedRoute allowedRoles={['director', 'manager', 'admin']}>
                    <CapacityManagerView />
                  </ProtectedRoute>
                }
              />
              {/* Fallback to /ventas */}
              <Route path="*" element={<Navigate to="/ventas" replace />} />
            </Routes>
          </div>
        </Suspense>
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

      {/* Sonner Toasts for notifications and undo */}
      <Toaster position="top-right" richColors />
    </div>
  );
};

export default App;
