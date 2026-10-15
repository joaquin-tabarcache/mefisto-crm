import React from 'react';
import { Kanban, BarChart3, Users, BookOpen, CheckSquare } from 'lucide-react';

export type TabId = 'pipeline' | 'capacity' | 'customer360' | 'playbook' | 'tasks';

interface NavigationProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  isManager: boolean;
  stalledCount?: number;
  pendingTasksCount?: number;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
  isManager,
  stalledCount = 0,
  pendingTasksCount = 0,
}) => {
  const tabs: { id: TabId; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'pipeline',
      label: 'Pipeline comercial',
      icon: <Kanban size={17} />,
      badge: stalledCount > 0 ? stalledCount : undefined,
    },
    {
      id: 'capacity',
      label: 'Capacidad y metas',
      icon: <BarChart3 size={17} />,
    },
    {
      id: 'customer360',
      label: 'Cuentas y contactos',
      icon: <Users size={17} />,
    },
    {
      id: 'playbook',
      label: 'Playbooks de venta',
      icon: <BookOpen size={17} />,
    },
    {
      id: 'tasks',
      label: 'Actividades y tareas',
      icon: <CheckSquare size={17} />,
      badge: pendingTasksCount > 0 ? pendingTasksCount : undefined,
    },
  ];

  return (
    <nav className="border-b border-[var(--line)] bg-[var(--paper)] px-4 lg:px-8">
      <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto py-2.5 scrollbar-none">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-md text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                isActive
                  ? 'bg-[var(--card)] text-[var(--blue)] shadow-sm font-semibold border border-[var(--blue)]/30'
                  : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--card)]/60 border border-transparent'
              }`}
            >
              <span className={isActive ? 'text-[var(--blue)]' : 'text-[var(--muted)]'} aria-hidden="true">
                {tab.icon}
              </span>
              <span>{tab.label}</span>

              {tab.badge !== undefined && tab.badge > 0 && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                    tab.id === 'pipeline'
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                      : 'bg-[var(--blue)]/15 text-[var(--blue)]'
                  }`}
                  title={tab.id === 'pipeline' ? `${tab.badge} alertas de SLA` : `${tab.badge} tareas pendientes`}
                >
                  {tab.badge}
                </span>
              )}

              {tab.id === 'capacity' && isManager && (
                <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">
                  Gerencia
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
