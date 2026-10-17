import React, { useState, useEffect } from 'react';
import { useCrmStore } from '../../store/crmStore';
import { Building2, Moon, Sun, Database, HardDrive, Search } from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import { BackupModal } from './BackupModal';
import { GlobalCommandPalette } from './GlobalCommandPalette';
import { ActionTooltip } from '../ui/tooltip';

interface HeaderProps {
  onTenantChange?: () => void;
  onUserChange?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onTenantChange, onUserChange }) => {
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);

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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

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
  const isManager = activeUser.role === 'director' || activeUser.role === 'manager';

  return (
    <>
      <header className="sticky top-0 z-40 bg-[var(--paper)] border-b border-[var(--line)] px-4 lg:px-8 py-2.5 transition-colors duration-150">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Identidad de marca e indicador de modo local */}
          <div className="flex items-center gap-3.5 w-full md:w-auto justify-between md:justify-start">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded bg-[var(--blue)] text-white font-display font-bold text-lg flex items-center justify-center select-none">
                M
              </div>
              <div className="flex flex-col">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-bold text-[var(--ink)] leading-none">
                    Mefisto CRM
                  </span>
                  <span
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-[var(--subtle)] text-[var(--ink)] border border-[var(--line)]"
                    title="Los datos se guardan de forma privada en el almacenamiento IndexedDB de este navegador"
                  >
                    <HardDrive size={11} className="text-[#065F46] dark:text-[#6EE7B7] shrink-0" />
                    <span>Modo demo: los datos quedan en este navegador</span>
                  </span>
                </div>
                <span className="text-xs text-[var(--muted)] font-normal mt-0.5">
                  Gestión comercial para pymes
                </span>
              </div>
            </div>

            <div className="md:hidden flex items-center gap-1.5">
              <button
                onClick={() => setIsCommandOpen(true)}
                title="Búsqueda rápida (Ctrl+K)"
                aria-label="Búsqueda rápida"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] hover:bg-[var(--subtle)] transition"
              >
                <Search size={18} />
              </button>
              <button
                onClick={toggleTheme}
                title={isDarkMode ? 'Cambiar tema a modo claro' : 'Cambiar tema a modo oscuro'}
                aria-label={isDarkMode ? 'Cambiar tema a modo claro' : 'Cambiar tema a modo oscuro'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] hover:bg-[var(--subtle)] transition"
              >
                {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <button
                onClick={() => setIsBackupOpen(true)}
                title="Copia de seguridad y datos de ejemplo"
                aria-label="Copia de seguridad y datos de ejemplo"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] hover:bg-[var(--subtle)] transition"
              >
                <Database size={18} />
              </button>
            </div>
          </div>

          {/* Selector de Empresa, Rol ("Ver como") y Controles */}
          <div className="flex flex-wrap items-center gap-2 md:gap-2.5 w-full md:w-auto justify-end">
            {/* Búsqueda Global Ctrl+K */}
            <button
              onClick={() => setIsCommandOpen(true)}
              title="Búsqueda rápida de negocios, clientes y secciones (Ctrl+K)"
              className="hidden md:flex items-center gap-2 bg-[var(--card)] hover:bg-[var(--subtle)] border border-[var(--line)] px-3 py-1.5 min-h-[40px] rounded text-xs text-[var(--muted)] hover:text-[var(--ink)] transition cursor-pointer"
            >
              <Search size={14} className="text-[var(--blue)]" aria-hidden="true" />
              <span>Buscar o ir a…</span>
              <kbd className="px-1.5 py-0.5 text-[11px] font-semibold bg-[var(--subtle)] text-[var(--ink)] border border-[var(--line)] rounded">
                Ctrl K
              </kbd>
            </button>

            {/* Selector de Empresa */}
            <div className="flex items-center gap-2 bg-[var(--card)] border border-[var(--line)] px-3 py-1.5 min-h-[40px] rounded text-sm">
              <Building2 size={15} className="text-[var(--blue)] shrink-0" aria-hidden="true" />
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

            {/* Selector "Ver como" (Rol / Usuario) */}
            <div className="flex items-center gap-2 bg-[var(--card)] border border-[var(--line)] px-3 py-1.5 min-h-[40px] rounded text-sm">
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
                className={`text-xs px-2 py-0.5 rounded font-semibold ${
                  isManager ? 'badge-amber' : 'bg-[var(--subtle)] text-[var(--ink)] border border-[var(--line)]'
                }`}
              >
                {isManager ? 'Gerencia' : 'Ventas'}
              </span>
            </div>

            {/* Controles de Tema y Respaldo / Datos de ejemplo */}
            <div className="hidden md:flex items-center gap-1.5">
              <ActionTooltip label={isDarkMode ? 'Cambiar tema a modo claro' : 'Cambiar tema a modo oscuro'}>
                <button
                  onClick={toggleTheme}
                  title={isDarkMode ? 'Cambiar tema a modo claro' : 'Cambiar tema a modo oscuro'}
                  aria-label={isDarkMode ? 'Cambiar tema a modo claro' : 'Cambiar tema a modo oscuro'}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] hover:bg-[var(--subtle)] transition duration-150 cursor-pointer"
                >
                  {isDarkMode ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
                </button>
              </ActionTooltip>

              <ActionTooltip label="Respaldo JSON y restablecer datos de ejemplo">
                <button
                  onClick={() => setIsBackupOpen(true)}
                  title="Datos y respaldo (JSON y datos de ejemplo)"
                  className="min-h-[40px] px-2.5 flex items-center gap-1.5 rounded border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--blue)] hover:bg-[var(--subtle)] transition duration-150 text-xs font-medium cursor-pointer"
                >
                  <Database size={15} aria-hidden="true" className="text-[var(--blue)]" />
                  <span>Datos y respaldo</span>
                </button>
              </ActionTooltip>
            </div>
          </div>
        </div>
      </header>

      {/* Búsqueda rápida global Ctrl+K */}
      <GlobalCommandPalette open={isCommandOpen} onClose={() => setIsCommandOpen(false)} />

      {/* Modal de Respaldo y Restablecimiento */}
      <BackupModal isOpen={isBackupOpen} onClose={() => setIsBackupOpen(false)} />
    </>
  );
};
