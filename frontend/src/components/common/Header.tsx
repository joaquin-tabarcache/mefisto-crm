import React, { useState, useEffect } from 'react';
import { crmStorage } from '../../services/storage';
import { Tenant, User } from '../../types/crm';
import { Building2, Moon, Sun, RotateCcw } from 'lucide-react';

interface HeaderProps {
  onTenantChange?: () => void;
  onUserChange?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onTenantChange, onUserChange }) => {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [activeTenant, setActiveTenant] = useState<Tenant | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [activeUser, setActiveUser] = useState<User | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);

  useEffect(() => {
    const update = () => {
      setTenants(crmStorage.getTenants());
      const currentTenant = crmStorage.getActiveTenant();
      setActiveTenant(currentTenant);
      setUsers(crmStorage.getUsers().filter((u) => u.tenantId === currentTenant.id));
      setActiveUser(crmStorage.getActiveUser());
    };

    update();
    const unsub = crmStorage.subscribe(update);

    // Initial theme
    const savedTheme = localStorage.getItem('mefisto_crm_theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      document.documentElement.classList.add('dark');
      setIsDarkMode(true);
    }

    return () => unsub();
  }, []);

  const toggleTheme = () => {
    if (isDarkMode) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('mefisto_crm_theme', 'light');
      setIsDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('mefisto_crm_theme', 'dark');
      setIsDarkMode(true);
    }
  };

  const handleTenantSelect = (id: string) => {
    crmStorage.setActiveTenant(id);
    onTenantChange?.();
  };

  const handleUserSelect = (id: string) => {
    crmStorage.setActiveUser(id);
    onUserChange?.();
  };

  const handleResetData = () => {
    if (window.confirm('¿Deseas restablecer los datos de demostración a sus valores iniciales?')) {
      crmStorage.resetToDefaults();
    }
  };

  if (!activeTenant || !activeUser) return null;

  return (
    <header className="sticky top-0 z-40 bg-[var(--paper)] border-b border-[var(--line)] px-4 lg:px-8 py-3.5 transition-colors duration-200">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Brand identity */}
        <div className="flex items-center gap-3.5 w-full md:w-auto justify-between md:justify-start">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--blue)] text-white font-bold text-lg flex items-center justify-center shadow-xs">
              M
            </div>
            <div className="flex flex-col">
              <span className="font-display text-lg font-bold text-[var(--ink)] leading-none">
                Mefisto <span className="text-[var(--blue)]">CRM</span>
              </span>
              <span className="text-xs text-[var(--muted)] font-normal mt-0.5">
                Crecimiento B2B
              </span>
            </div>
          </div>

          <div className="md:hidden flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Alternar tema"
              className="p-2 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--subtle)] transition"
            >
              {isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </div>

        {/* Tenant & User Switcher + Controls */}
        <div className="flex flex-wrap items-center gap-2 md:gap-3 w-full md:w-auto justify-end">
          {/* Tenant Selector */}
          <div className="flex items-center gap-2 bg-[var(--card)] border border-[var(--line)] px-3 py-1.5 rounded-lg text-sm shadow-xs">
            <Building2 size={16} className="text-[var(--blue)] shrink-0" />
            <select
              value={activeTenant.id}
              onChange={(e) => handleTenantSelect(e.target.value)}
              className="bg-transparent text-[var(--ink)] font-semibold text-sm focus:outline-none cursor-pointer pr-1"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id} className="bg-[var(--card)] text-[var(--ink)]">
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          {/* User & Role Switcher */}
          <div className="flex items-center gap-2.5 bg-[var(--card)] border border-[var(--line)] px-3 py-1.5 rounded-lg text-sm shadow-xs">
            <img
              src={activeUser.avatar}
              alt={activeUser.name}
              className="w-6 h-6 rounded-full object-cover ring-1 ring-[var(--line)]"
            />
            <select
              value={activeUser.id}
              onChange={(e) => handleUserSelect(e.target.value)}
              className="bg-transparent text-[var(--ink)] font-medium text-sm focus:outline-none cursor-pointer"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id} className="bg-[var(--card)] text-[var(--ink)]">
                  {u.name} — {u.role === 'director' || u.role === 'manager' ? 'Gerente' : 'Ejecutivo'}
                </option>
              ))}
            </select>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                activeUser.role === 'director' || activeUser.role === 'manager'
                  ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  : 'bg-[var(--blue)]/15 text-[var(--blue)]'
              }`}
            >
              {activeUser.role === 'director' || activeUser.role === 'manager' ? 'Gerencia' : 'Ventas'}
            </span>
          </div>

          {/* Quick Actions */}
          <div className="hidden md:flex items-center gap-1.5">
            <button
              onClick={toggleTheme}
              title={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              aria-label={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="p-2 rounded-lg border border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--subtle)] transition duration-150 shadow-xs"
            >
              {isDarkMode ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
            </button>

            <button
              onClick={handleResetData}
              title="Restablecer datos demo"
              aria-label="Restablecer datos demo"
              className="p-2 rounded-lg border border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:text-rose-600 hover:bg-[var(--subtle)] transition duration-150 shadow-xs"
            >
              <RotateCcw size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
