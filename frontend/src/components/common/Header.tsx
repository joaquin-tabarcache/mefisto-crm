import React, { useState } from 'react';
import { useCrmStore } from '../../store/crmStore';
import { Building2, Moon, Sun, Database, HardDrive } from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import { BackupModal } from './BackupModal';
import { ActionTooltip } from '../ui/tooltip';

interface HeaderProps {
  onTenantChange?: () => void;
  onUserChange?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onTenantChange, onUserChange }) => {
  const [isBackupOpen, setIsBackupOpen] = useState(false);

  const {
    activeTenant,
    activeUser,
    tenants,
    users,
    theme,
    toggleTheme,
    setActiveTenant,
    setActiveUser,
  } = useCrmStore();

  const handleTenantSelect = async (id: string) => {
    await setActiveTenant(id);
    onTenantChange?.();
  };

  const handleUserSelect = async (id: string) => {
    await setActiveUser(id);
    onUserChange?.();
  };

  if (!activeTenant || !activeUser) return null;

  const isDarkMode = theme === 'dark';

  return (
    <>
      <header className="sticky top-0 z-40 bg-[var(--paper)] border-b border-[var(--line)] px-4 lg:px-8 py-3 transition-colors duration-200">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Brand identity & Demo Mode indicator */}
          <div className="flex items-center gap-3.5 w-full md:w-auto justify-between md:justify-start">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[var(--blue)] text-white font-bold text-lg flex items-center justify-center shadow-xs select-none">
                M
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg font-bold text-[var(--ink)] leading-none">
                    Mefisto <span className="text-[var(--blue)]">CRM</span>
                  </span>
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--subtle)] text-[var(--muted)] border border-[var(--line)]"
                    title="Los datos se guardan de forma privada en el almacenamiento IndexedDB de este navegador"
                  >
                    <HardDrive size={10} className="text-emerald-500" />
                    <span>Modo demo: los datos quedan en este navegador</span>
                  </span>
                </div>
                <span className="text-xs text-[var(--muted)] font-normal mt-0.5">
                  Crecimiento B2B para pymes
                </span>
              </div>
            </div>

            <div className="md:hidden flex items-center gap-2">
              <button
                onClick={toggleTheme}
                title={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                aria-label={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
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
              <Building2 size={16} className="text-[var(--blue)] shrink-0" aria-hidden="true" />
              <label htmlFor="tenant-select" className="sr-only">
                Empresa activa
              </label>
              <select
                id="tenant-select"
                value={activeTenant.id}
                onChange={(e) => void handleTenantSelect(e.target.value)}
                className="bg-transparent text-[var(--ink)] font-semibold text-sm focus:outline-none cursor-pointer pr-1"
                title="Cambiar empresa"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id} className="bg-[var(--card)] text-[var(--ink)]">
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            {/* User & Role Switcher with "Ver como" label */}
            <div className="flex items-center gap-2 bg-[var(--card)] border border-[var(--line)] px-3 py-1.5 rounded-lg text-sm shadow-xs">
              <span className="text-xs text-[var(--muted)] font-medium select-none">Ver como:</span>
              <UserAvatar name={activeUser.name} avatar={activeUser.avatar} size="sm" />
              <label htmlFor="user-select" className="sr-only">
                Ver como usuario
              </label>
              <select
                id="user-select"
                value={activeUser.id}
                onChange={(e) => void handleUserSelect(e.target.value)}
                className="bg-transparent text-[var(--ink)] font-medium text-sm focus:outline-none cursor-pointer"
                title="Cambiar rol o usuario simulado"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id} className="bg-[var(--card)] text-[var(--ink)]">
                    {u.name} — {u.role === 'director' || u.role === 'manager' ? 'Gerencia' : 'Ventas'}
                  </option>
                ))}
              </select>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                  activeUser.role === 'director' || activeUser.role === 'manager'
                    ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'bg-[var(--blue)]/15 text-[var(--blue)]'
                }`}
              >
                {activeUser.role === 'director' || activeUser.role === 'manager' ? 'Gerencia' : 'Ventas'}
              </span>
            </div>

            {/* Quick Actions (Theme & Backup / Data) */}
            <div className="hidden md:flex items-center gap-1.5">
              <ActionTooltip label={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}>
                <button
                  onClick={toggleTheme}
                  aria-label={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                  className="p-2 rounded-lg border border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--subtle)] transition duration-150 shadow-xs cursor-pointer"
                >
                  {isDarkMode ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
                </button>
              </ActionTooltip>

              <ActionTooltip label="Copia de seguridad y gestión de datos">
                <button
                  onClick={() => setIsBackupOpen(true)}
                  aria-label="Copia de seguridad y gestión de datos"
                  className="p-2 rounded-lg border border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--blue)] hover:bg-[var(--subtle)] transition duration-150 shadow-xs cursor-pointer"
                >
                  <Database size={16} aria-hidden="true" />
                </button>
              </ActionTooltip>
            </div>
          </div>
        </div>
      </header>

      {/* Backup Modal */}
      <BackupModal isOpen={isBackupOpen} onClose={() => setIsBackupOpen(false)} />
    </>
  );
};
