import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Kanban, BarChart3, Users, BookOpen, CheckSquare } from 'lucide-react';
import { ES_AR, pluralize } from '../../i18n/es-AR';

export type TabId = 'pipeline' | 'capacity' | 'customer360' | 'playbook' | 'tasks';

interface NavigationProps {
  activeTab?: TabId;
  onTabChange?: (tab: TabId) => void;
  isManager: boolean;
  stalledCount?: number;
  pendingTasksCount?: number;
}

interface NavTabItem {
  id: TabId;
  path: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

export const Navigation: React.FC<NavigationProps> = ({
  onTabChange,
  isManager,
  stalledCount = 0,
  pendingTasksCount = 0,
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  const tabs: NavTabItem[] = [
    {
      id: 'pipeline',
      path: '/ventas',
      label: ES_AR.nav.sales,
      icon: <Kanban size={17} />,
      badge: stalledCount > 0 ? stalledCount : undefined,
    },
    {
      id: 'capacity',
      path: '/equipo',
      label: ES_AR.nav.team,
      icon: <BarChart3 size={17} />,
    },
    {
      id: 'customer360',
      path: '/cuentas',
      label: ES_AR.nav.accounts,
      icon: <Users size={17} />,
    },
    {
      id: 'playbook',
      path: '/guias',
      label: ES_AR.nav.guides,
      icon: <BookOpen size={17} />,
    },
    {
      id: 'tasks',
      path: '/tareas',
      label: ES_AR.nav.tasks,
      icon: <CheckSquare size={17} />,
      badge: pendingTasksCount > 0 ? pendingTasksCount : undefined,
    },
  ];

  const currentPath = location.pathname;

  const isTabActive = (tab: NavTabItem): boolean => {
    if (tab.path === '/ventas') {
      return currentPath === '/ventas' || currentPath === '/' || currentPath === '/hoy';
    }
    return currentPath.startsWith(tab.path);
  };

  const handleTabClick = (tab: NavTabItem) => {
    navigate(tab.path);
    onTabChange?.(tab.id);
  };

  return (
    <nav className="border-b border-[var(--line)] bg-[var(--paper)] px-4 lg:px-8">
      <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto py-2.5 scrollbar-none">
        {tabs.map((tab) => {
          const isActive = isTabActive(tab);
          return (
            <button
              key={tab.id}
              onClick={() => handleTabClick(tab)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-md text-sm font-medium transition-all duration-150 whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-[var(--card)] text-[var(--blue)] shadow-xs font-semibold border border-[var(--blue)]/30'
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
                  title={
                    tab.id === 'pipeline'
                      ? `${pluralize(tab.badge, 'negocio')} frenado${tab.badge === 1 ? '' : 's'}`
                      : `${pluralize(tab.badge, 'tarea')} pendiente${tab.badge === 1 ? '' : 's'}`
                  }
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
