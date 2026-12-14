import React, { useState, useEffect } from 'react';
import { useCrmStore } from '../../store/crmStore';
import { Building2, Moon, Sun, Database, Search, ChevronDown, User } from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import { BackupModal } from './BackupModal';
import { GlobalCommandPalette } from './GlobalCommandPalette';
import { ActionTooltip } from '../ui/tooltip';
import { Popover, PopoverTrigger, PopoverContent } from '../ui/popover';

interface HeaderProps {
  onTenantChange?: () => void;
  onUserChange?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onTenantChange, onUserChange }) => {
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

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

  return (
    <>
      <header className="sticky top-0 z-40 h-14 bg-[var(--paper)] border-b border-[var(--line)] px-3 sm:px-4 lg:px-8 flex items-center">
        <div className="w-full max-w-7xl mx-auto flex items-center justify-between gap-2 min-w-0">
          {/* Identidad de marca compacta */}
          <div className="flex items-center gap-2.5 shrink-0 min-w-0">
            <div className="w-8 h-8 shrink-0 rounded-md bg-[var(--blue)] text-white font-display font-bold text-lg flex items-center justify-center select-none">
              M
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-[var(--ink)] leading-none whitespace-nowrap">
              Mefisto CRM
            </span>
          </div>

          {/* Controles unificados en una sola fila (desktop 56px y móvil 56px) */}
          <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
            {/* Búsqueda rápida Ctrl+K (icono compacto en móvil, barra corta en desktop) */}
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              title="Búsqueda rápida de negocios, clientes y secciones (Ctrl+K)"
              className="h-9 min-w-[36px] md:px-2.5 flex items-center justify-center gap-2 rounded-md border border-[var(--line)] bg-[var(--card)] hover:bg-[var(--subtle)] text-xs text-[var(--muted)] hover:text-[var(--ink)] btn-press cursor-pointer shrink-0"
            >
              <Search size={15} className="text-[var(--blue)] shrink-0" aria-hidden="true" />
              <span className="sr-only md:hidden">Buscar</span>
              <span className="hidden md:inline whitespace-nowrap">Buscar…</span>
              <kbd
                aria-hidden="true"
                className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[11px] font-semibold bg-[var(--subtle)] text-[var(--ink)] border border-[var(--line)] rounded"
              >
                Ctrl K
              </kbd>
            </button>

            {/* Selector de Empresa (Desktop) */}
            <div className="hidden md:flex items-center gap-1.5 h-9 px-2.5 rounded-md border border-[var(--line)] bg-[var(--card)] text-xs min-w-0">
              <Building2 size={14} className="text-[var(--blue)] shrink-0" aria-hidden="true" />
              <label htmlFor="tenant-select" className="sr-only">
                Empresa activa
              </label>
              <select
                id="tenant-select"
                value={activeTenant.id}
                onChange={(e) => void handleTenantSelect(e.target.value)}
                className="bg-transparent text-[var(--ink)] font-semibold text-xs focus:outline-none cursor-pointer max-w-[155px] truncate"
                title="Cambiar empresa"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id} className="bg-[var(--card)] text-[var(--ink)]">
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Selector de Usuario / Rol (Desktop — sin badge redundante) */}
            <div className="hidden md:flex items-center gap-1.5 h-9 px-2.5 rounded-md border border-[var(--line)] bg-[var(--card)] text-xs min-w-0">
              <UserAvatar name={activeUser.name} avatar={activeUser.avatar} size="sm" />
              <label htmlFor="user-select" className="sr-only">
                Ver como usuario
              </label>
              <select
                id="user-select"
                value={activeUser.id}
                onChange={(e) => void handleUserSelect(e.target.value)}
                className="bg-transparent text-[var(--ink)] font-medium text-xs focus:outline-none cursor-pointer max-w-[175px] truncate"
                title="Cambiar usuario o rol simulado"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id} className="bg-[var(--card)] text-[var(--ink)]">
                    {u.name} · {u.role === 'director' || u.role === 'manager' ? 'Gerencia' : 'Ventas'}
                  </option>
                ))}
              </select>
            </div>

            {/* Único botón de tema visible en móvil y desktop */}
            <ActionTooltip label={isDarkMode ? 'Cambiar tema a modo claro' : 'Cambiar tema a modo oscuro'}>
              <button
                type="button"
                onClick={toggleTheme}
                title={isDarkMode ? 'Cambiar tema a modo claro' : 'Cambiar tema a modo oscuro'}
                aria-label={isDarkMode ? 'Cambiar tema a modo claro' : 'Cambiar tema a modo oscuro'}
                className="h-9 w-9 shrink-0 flex items-center justify-center rounded-md border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] hover:bg-[var(--subtle)] btn-press cursor-pointer"
              >
                {isDarkMode ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
              </button>
            </ActionTooltip>

            {/* Botón Datos con punto de estado local discreto (Desktop) */}
            <div className="hidden md:flex">
              <ActionTooltip label="Modo demo local: los datos se guardan en este navegador · Exportar o restablecer JSON">
                <button
                  type="button"
                  onClick={() => setIsBackupOpen(true)}
                  title="Datos locales y respaldo JSON"
                  className="h-9 px-2.5 flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--blue)] hover:bg-[var(--subtle)] btn-press text-xs font-medium cursor-pointer shrink-0"
                >
                  <Database size={14} aria-hidden="true" className="text-[var(--blue)] shrink-0" />
                  <span>Datos</span>
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-[#059669] dark:bg-[#6EE7B7] shrink-0"
                  />
                </button>
              </ActionTooltip>
            </div>

            {/* Popover compacto de Empresa / Perfil / Datos (Solo móvil < md) */}
            <div className="md:hidden">
              <Popover open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="Cambiar empresa, usuario y respaldo de datos"
                    className="h-9 px-2 flex items-center gap-1 rounded-md border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] hover:bg-[var(--subtle)] btn-press cursor-pointer shrink-0"
                  >
                    <User size={15} className="text-[var(--blue)] shrink-0" aria-hidden="true" />
                    <ChevronDown size={13} className="text-[var(--muted)] shrink-0" aria-hidden="true" />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" sideOffset={6} className="w-72 p-3.5 rounded-lg space-y-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="mobile-tenant-select"
                      className="text-[11px] font-semibold text-[var(--muted)] flex items-center gap-1.5"
                    >
                      <Building2 size={12} className="text-[var(--blue)]" aria-hidden="true" />
                      <span>Empresa activa</span>
                    </label>
                    <select
                      id="mobile-tenant-select"
                      value={activeTenant.id}
                      onChange={(e) => void handleTenantSelect(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-md border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                    >
                      {tenants.map((t) => (
                        <option key={t.id} value={t.id} className="bg-[var(--card)] text-[var(--ink)]">
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="mobile-user-select"
                      className="text-[11px] font-semibold text-[var(--muted)] block"
                    >
                      Ver como
                    </label>
                    <select
                      id="mobile-user-select"
                      value={activeUser.id}
                      onChange={(e) => void handleUserSelect(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-md border border-[var(--line)] bg-[var(--paper)] text-xs font-medium text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                    >
                      {users.map((u) => (
                        <option key={u.id} value={u.id} className="bg-[var(--card)] text-[var(--ink)]">
                          {u.name} · {u.role === 'director' || u.role === 'manager' ? 'Gerencia' : 'Ventas'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pt-2.5 border-t border-[var(--line)] flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-[#059669] dark:bg-[#6EE7B7] shrink-0"
                      />
                      <span>Demo local</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setIsBackupOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[var(--line)] bg-[var(--paper)] hover:border-[var(--blue)] text-xs font-semibold text-[var(--ink)] btn-press cursor-pointer"
                    >
                      <Database size={13} className="text-[var(--blue)]" aria-hidden="true" />
                      <span>Datos y respaldo</span>
                    </button>
                  </div>
                </PopoverContent>
              </Popover>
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
