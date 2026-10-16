import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Kanban, BarChart3, Users, BookOpen, CheckSquare, Calendar } from 'lucide-react';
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
  const isTodayActive = currentPath === '/hoy';

  const isTabActive = (tab: NavTabItem): boolean => {
    if (tab.path === '/ventas') {
      return currentPath === '/ventas' || currentPath === '/';
    }
    return currentPath.startsWith(tab.path);
  };

  const handleTabClick = (tab: NavTabItem) => {
    navigate(tab.path);
    onTabChange?.(tab.id);
  };

  return (
    <>
      <nav
        aria-label="Secciones principales"
        className="border-b border-[var(--line)] bg-[var(--paper)] px-4 lg:px-8"
      >
        <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto py-2 scrollbar-none">
          {/* Enlace directo a "Hoy" (usando <Link> para mantener los 5 <button> de módulos principales) */}
          <Link
            to="/hoy"
            aria-current={isTodayActive ? 'page' : undefined}
            className={`min-h-[44px] flex items-center gap-2 px-3.5 py-2 rounded text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
              isTodayActive
                ? 'bg-[var(--card)] text-[var(--blue)] font-semibold border border-[var(--blue)]/40 border-b-2 border-b-[var(--blue)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--card)]/70 border border-transparent'
            }`}
          >
            <Calendar
              size={16}
              className={isTodayActive ? 'text-[var(--blue)]' : 'text-[var(--muted)]'}
              aria-hidden="true"
            />
            <span>{ES_AR.nav.today}</span>
          </Link>

          <span className="h-5 w-px bg-[var(--line)] shrink-0 mx-0.5" aria-hidden="true" />

          {tabs.map((tab) => {
            const isActive = isTabActive(tab);
            return (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[44px] flex items-center gap-2.5 px-4 py-2 rounded text-sm font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[var(--card)] text-[var(--blue)] font-semibold border border-[var(--blue)]/40 border-b-2 border-b-[var(--blue)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--card)]/70 border border-transparent'
                }`}
              >
                <span className={isActive ? 'text-[var(--blue)]' : 'text-[var(--muted)]'} aria-hidden="true">
                  {tab.icon}
                </span>
                <span>{tab.label}</span>

                {tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded font-semibold tabular-nums ${
                      tab.id === 'pipeline'
                        ? 'badge-amber'
                        : 'bg-[var(--subtle)] text-[var(--ink)] border border-[var(--line)]'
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
                  <span className="text-xs font-semibold badge-amber px-2 py-0.5 rounded">
                    Gerencia
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Barra inferior fija para celular (< 768px) con objetivos táctiles >= 44px */}
      <div
        role="region"
        aria-label="Acceso rápido móvil"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--card)] border-t border-[var(--line)] px-2 py-1 grid grid-cols-5 gap-1"
      >
        <Link
          to="/hoy"
          className={`min-h-[46px] flex flex-col items-center justify-center rounded text-[11px] font-medium ${
            isTodayActive ? 'text-[var(--blue)] font-semibold bg-[var(--blue)]/10' : 'text-[var(--muted)]'
          }`}
        >
          <Calendar size={16} aria-hidden="true" />
          <span>Hoy</span>
        </Link>
        <Link
          to="/ventas"
          className={`min-h-[46px] flex flex-col items-center justify-center rounded text-[11px] font-medium ${
            currentPath === '/ventas' || currentPath === '/'
              ? 'text-[var(--blue)] font-semibold bg-[var(--blue)]/10'
              : 'text-[var(--muted)]'
          }`}
        >
          <Kanban size={16} aria-hidden="true" />
          <span>Ventas</span>
        </Link>
        <Link
          to="/cuentas"
          className={`min-h-[46px] flex flex-col items-center justify-center rounded text-[11px] font-medium ${
            currentPath.startsWith('/cuentas')
              ? 'text-[var(--blue)] font-semibold bg-[var(--blue)]/10'
              : 'text-[var(--muted)]'
          }`}
        >
          <Users size={16} aria-hidden="true" />
          <span>Cuentas</span>
        </Link>
        <Link
          to="/guias"
          className={`min-h-[46px] flex flex-col items-center justify-center rounded text-[11px] font-medium ${
            currentPath.startsWith('/guias')
              ? 'text-[var(--blue)] font-semibold bg-[var(--blue)]/10'
              : 'text-[var(--muted)]'
          }`}
        >
          <BookOpen size={16} aria-hidden="true" />
          <span>Guías</span>
        </Link>
        <Link
          to="/tareas"
          className={`min-h-[46px] flex flex-col items-center justify-center rounded text-[11px] font-medium ${
            currentPath.startsWith('/tareas')
              ? 'text-[var(--blue)] font-semibold bg-[var(--blue)]/10'
              : 'text-[var(--muted)]'
          }`}
        >
          <CheckSquare size={16} aria-hidden="true" />
          <span>Tareas</span>
        </Link>
      </div>
    </>
  );
};

