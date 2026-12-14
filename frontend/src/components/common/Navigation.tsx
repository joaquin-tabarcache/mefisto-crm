import React, { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Kanban,
  BarChart3,
  Users,
  BookOpen,
  CheckSquare,
  Calendar,
  Package,
  MoreHorizontal,
} from 'lucide-react';
import { ES_AR, pluralize } from '../../i18n/es-AR';
import { Popover, PopoverTrigger, PopoverContent } from '../ui/popover';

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
  const [moreOpen, setMoreOpen] = useState(false);

  const navRowRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false,
  });

  // Exactamente 5 <button> dentro de <nav> en desktop (invariante E2E crm-flows.spec.ts)
  const tabs: NavTabItem[] = [
    {
      id: 'pipeline',
      path: '/ventas',
      label: ES_AR.nav.sales,
      icon: <Kanban size={15} />,
      badge: stalledCount > 0 ? stalledCount : undefined,
    },
    {
      id: 'customer360',
      path: '/cuentas',
      label: 'Cuentas',
      icon: <Users size={15} />,
    },
    {
      id: 'tasks',
      path: '/tareas',
      label: 'Tareas',
      icon: <CheckSquare size={15} />,
      badge: pendingTasksCount > 0 ? pendingTasksCount : undefined,
    },
    {
      id: 'playbook',
      path: '/guias',
      label: 'Guías',
      icon: <BookOpen size={15} />,
    },
    {
      id: 'capacity',
      path: '/equipo',
      label: 'Equipo',
      icon: <BarChart3 size={15} />,
    },
  ];

  const currentPath = location.pathname;
  const isTodayActive = currentPath === '/hoy';
  const isCatalogActive = currentPath.startsWith('/catalogo');
  const isSalesActive = currentPath === '/ventas' || currentPath === '/';
  const isAccountsActive = currentPath.startsWith('/cuentas');
  const isTasksActive = currentPath.startsWith('/tareas');
  const isGuidesActive = currentPath.startsWith('/guias');
  const isTeamActive = currentPath.startsWith('/equipo');
  const isMoreActive = isCatalogActive || isGuidesActive || isTeamActive;

  const activeNavKey = isTodayActive
    ? '/hoy'
    : isCatalogActive
    ? '/catalogo'
    : isSalesActive
    ? '/ventas'
    : isAccountsActive
    ? '/cuentas'
    : isTasksActive
    ? '/tareas'
    : isGuidesActive
    ? '/guias'
    : isTeamActive
    ? '/equipo'
    : '/ventas';

  const isTabActive = (tab: NavTabItem): boolean => {
    if (tab.path === '/ventas') return isSalesActive;
    return currentPath.startsWith(tab.path);
  };

  const handleTabClick = (tab: NavTabItem) => {
    navigate(tab.path);
    onTabChange?.(tab.id);
  };

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const rowEl = navRowRef.current;
      const activeEl = rowEl?.querySelector<HTMLElement>('[aria-current="page"]') ?? null;
      if (!activeEl || !rowEl) {
        setIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        return;
      }
      setIndicator({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
        visible: true,
      });
    };

    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [activeNavKey, stalledCount, pendingTasksCount]);

  const renderDesktopButton = (tab: NavTabItem) => {
    const isActive = isTabActive(tab);
    return (
      <button
        key={tab.id}
        type="button"
        onClick={() => handleTabClick(tab)}
        aria-current={isActive ? 'page' : undefined}
        className={`relative h-11 flex items-center gap-2 px-3 text-sm whitespace-nowrap transition-colors duration-150 cursor-pointer ${
          isActive
            ? 'text-[var(--blue)] font-semibold'
            : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
        }`}
      >
        <span className={isActive ? 'text-[var(--blue)]' : 'text-[var(--muted)]'} aria-hidden="true">
          {tab.icon}
        </span>
        <span>{tab.label}</span>

        {tab.badge !== undefined && tab.badge > 0 && (
          <span
            className={`text-[11px] px-1.5 py-0.5 rounded font-semibold tabular-nums leading-none ${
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
      </button>
    );
  };

  return (
    <>
      {/* Barra de secciones desktop/tablet (oculta en móvil < md para usar solo barra inferior) */}
      <nav
        aria-label="Secciones principales"
        className="hidden md:block border-b border-[var(--line)] bg-[var(--paper)] px-4 lg:px-8"
      >
        <div
          ref={navRowRef}
          className="max-w-7xl mx-auto relative flex items-center gap-1 overflow-x-auto scrollbar-none h-11"
        >
          {/* Enlace directo a "Hoy" (<Link> para mantener exactos 5 <button> en <nav>) */}
          <Link
            to="/hoy"
            aria-current={isTodayActive ? 'page' : undefined}
            className={`relative h-11 flex items-center gap-2 px-3 text-sm whitespace-nowrap transition-colors duration-150 ${
              isTodayActive
                ? 'text-[var(--blue)] font-semibold'
                : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
            }`}
          >
            <Calendar
              size={15}
              className={isTodayActive ? 'text-[var(--blue)]' : 'text-[var(--muted)]'}
              aria-hidden="true"
            />
            <span>{ES_AR.nav.today}</span>
          </Link>

          <span className="h-4 w-px bg-[var(--line)] shrink-0 mx-1" aria-hidden="true" />

          {/* Ventas */}
          {renderDesktopButton(tabs[0])}

          {/* Catálogo bimonetario (<Link> para mantener exactos 5 <button> en <nav>) */}
          <Link
            to="/catalogo"
            aria-current={isCatalogActive ? 'page' : undefined}
            className={`relative h-11 flex items-center gap-2 px-3 text-sm whitespace-nowrap transition-colors duration-150 ${
              isCatalogActive
                ? 'text-[var(--blue)] font-semibold'
                : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
            }`}
          >
            <Package
              size={15}
              className={isCatalogActive ? 'text-[var(--blue)]' : 'text-[var(--muted)]'}
              aria-hidden="true"
            />
            <span>Catálogo</span>
          </Link>

          {/* Cuentas, Tareas, Guías, Equipo */}
          {tabs.slice(1).map((tab) => renderDesktopButton(tab))}

          {/* Subrayado animado editorial de la pestaña activa */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-[2px] bg-[var(--blue)] nav-tab-indicator"
            style={{
              transform: `translateX(${indicator.left}px)`,
              width: `${indicator.width}px`,
              opacity: indicator.visible ? 1 : 0,
            }}
          />
        </div>
      </nav>

      {/* Barra inferior fija exclusiva para celular (< md).
          Los 4 enlaces principales viven en <nav> (sin <button> internos) y el botón "Más"
          se ubica como hermano fuera de <nav> para preservar el conteo exacto de 5 <nav button>. */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--card)] border-t border-[var(--line)] px-1.5 py-1 flex items-center gap-0.5">
        <nav aria-label="Navegación móvil" className="flex-1 grid grid-cols-4 gap-0.5">
          <Link
            to="/hoy"
            aria-current={isTodayActive ? 'page' : undefined}
            className={`min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-md text-[11px] transition-colors duration-150 ${
              isTodayActive
                ? 'text-[var(--blue)] font-semibold bg-[var(--blue)]/10'
                : 'text-[var(--muted)] font-medium'
            }`}
          >
            <Calendar size={16} aria-hidden="true" />
            <span>Hoy</span>
          </Link>

          <Link
            to="/ventas"
            aria-current={isSalesActive ? 'page' : undefined}
            className={`relative min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-md text-[11px] transition-colors duration-150 ${
              isSalesActive
                ? 'text-[var(--blue)] font-semibold bg-[var(--blue)]/10'
                : 'text-[var(--muted)] font-medium'
            }`}
          >
            <Kanban size={16} aria-hidden="true" />
            <span>Ventas</span>
            {stalledCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-3 w-1.5 h-1.5 rounded-full bg-[#D97706]"
              />
            )}
          </Link>

          <Link
            to="/cuentas"
            aria-current={isAccountsActive ? 'page' : undefined}
            className={`min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-md text-[11px] transition-colors duration-150 ${
              isAccountsActive
                ? 'text-[var(--blue)] font-semibold bg-[var(--blue)]/10'
                : 'text-[var(--muted)] font-medium'
            }`}
          >
            <Users size={16} aria-hidden="true" />
            <span>Cuentas</span>
          </Link>

          <Link
            to="/tareas"
            aria-current={isTasksActive ? 'page' : undefined}
            className={`relative min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-md text-[11px] transition-colors duration-150 ${
              isTasksActive
                ? 'text-[var(--blue)] font-semibold bg-[var(--blue)]/10'
                : 'text-[var(--muted)] font-medium'
            }`}
          >
            <CheckSquare size={16} aria-hidden="true" />
            <span>Tareas</span>
            {pendingTasksCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-3 w-1.5 h-1.5 rounded-full bg-[var(--blue)]"
              />
            )}
          </Link>
        </nav>

        <Popover open={moreOpen} onOpenChange={setMoreOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Más secciones: Catálogo, Guías y Equipo"
              className={`min-h-[46px] w-[70px] shrink-0 flex flex-col items-center justify-center gap-0.5 rounded-md text-[11px] btn-press cursor-pointer ${
                isMoreActive
                  ? 'text-[var(--blue)] font-semibold bg-[var(--blue)]/10'
                  : 'text-[var(--muted)] font-medium'
              }`}
            >
              <MoreHorizontal size={16} aria-hidden="true" />
              <span>Más</span>
            </button>
          </PopoverTrigger>
          <PopoverContent
            side="top"
            align="end"
            sideOffset={8}
            className="w-52 p-1.5 rounded-lg space-y-0.5"
          >
            <Link
              to="/catalogo"
              onClick={() => setMoreOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-md text-xs font-medium transition-colors ${
                isCatalogActive
                  ? 'bg-[var(--blue)]/10 text-[var(--blue)] font-semibold'
                  : 'text-[var(--ink)] hover:bg-[var(--subtle)]'
              }`}
            >
              <Package size={15} aria-hidden="true" />
              <span>Catálogo de productos</span>
            </Link>
            <Link
              to="/guias"
              onClick={() => setMoreOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-md text-xs font-medium transition-colors ${
                isGuidesActive
                  ? 'bg-[var(--blue)]/10 text-[var(--blue)] font-semibold'
                  : 'text-[var(--ink)] hover:bg-[var(--subtle)]'
              }`}
            >
              <BookOpen size={15} aria-hidden="true" />
              <span>Guías de venta</span>
            </Link>
            {isManager && (
              <Link
                to="/equipo"
                onClick={() => setMoreOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-md text-xs font-medium transition-colors ${
                  isTeamActive
                    ? 'bg-[var(--blue)]/10 text-[var(--blue)] font-semibold'
                    : 'text-[var(--ink)] hover:bg-[var(--subtle)]'
                }`}
              >
                <BarChart3 size={15} aria-hidden="true" />
                <span>Capacidad y metas</span>
              </Link>
            )}
          </PopoverContent>
        </Popover>
      </div>
    </>
  );
};
