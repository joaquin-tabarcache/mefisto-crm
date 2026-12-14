import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCrmStore } from '../../store/crmStore';
import { Modal } from './Modal';
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from '../ui/command';
import { formatCurrency } from '../../lib/utils';
import { fetchBnaOfficialDollar } from '../../services/dolarBnaService';
import { toast } from '../ui/sonner';
import {
  Kanban,
  Users,
  BookOpen,
  CheckSquare,
  BarChart3,
  Sun,
  Calendar,
  Building2,
  Briefcase,
  RefreshCw,
  Package,
  RotateCcw,
} from 'lucide-react';

interface GlobalCommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export const GlobalCommandPalette: React.FC<GlobalCommandPaletteProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const {
    deals,
    accounts,
    tasks,
    products,
    activeUser,
    theme,
    toggleTheme,
    resetToDefaults,
  } = useCrmStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const isManager = activeUser?.role === 'director' || activeUser?.role === 'manager';

  const runAction = (fn: () => void) => {
    fn();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="global-cmd-title"
      maxWidthClass="max-w-lg"
      panelClassName="p-0 overflow-hidden"
    >
      <h2 id="global-cmd-title" className="sr-only">
        Búsqueda rápida y navegación
      </h2>
      <Command className="rounded-md border-0">
        <CommandInput placeholder="Buscar negocio, empresa, producto o ir a una sección..." autoFocus />
        <CommandList className="max-h-[380px] p-2">
          <CommandEmpty>No se encontraron resultados para tu búsqueda.</CommandEmpty>

          <CommandGroup heading="Secciones principales">
            <CommandItem onSelect={() => runAction(() => navigate('/hoy'))} className="gap-2.5 py-2">
              <Calendar size={15} className="text-[var(--blue)]" />
              <span>Hoy — Resumen de tu jornada</span>
            </CommandItem>
            <CommandItem onSelect={() => runAction(() => navigate('/ventas'))} className="gap-2.5 py-2">
              <Kanban size={15} className="text-[var(--blue)]" />
              <span>Ventas — Embudo comercial</span>
            </CommandItem>
            <CommandItem onSelect={() => runAction(() => navigate('/catalogo'))} className="gap-2.5 py-2">
              <Package size={15} className="text-[var(--blue)]" />
              <span>Catálogo — Lista de precios USD/ARS</span>
            </CommandItem>
            {isManager && (
              <CommandItem onSelect={() => runAction(() => navigate('/equipo'))} className="gap-2.5 py-2">
                <BarChart3 size={15} className="text-[var(--blue)]" />
                <span>Capacidad y metas (Gerencia)</span>
              </CommandItem>
            )}
            <CommandItem onSelect={() => runAction(() => navigate('/cuentas'))} className="gap-2.5 py-2">
              <Users size={15} className="text-[var(--blue)]" />
              <span>Cuentas y contactos</span>
            </CommandItem>
            <CommandItem onSelect={() => runAction(() => navigate('/guias'))} className="gap-2.5 py-2">
              <BookOpen size={15} className="text-[var(--blue)]" />
              <span>Guías de venta y mensajes</span>
            </CommandItem>
            <CommandItem onSelect={() => runAction(() => navigate('/tareas'))} className="gap-2.5 py-2">
              <CheckSquare size={15} className="text-[var(--blue)]" />
              <span>Actividades y tareas</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Negocios activos">
            {deals.slice(0, 6).map((deal) => (
              <CommandItem
                key={deal.id}
                value={`negocio ${deal.title}`}
                onSelect={() =>
                  runAction(() => {
                    navigate(`/ventas?dealId=${deal.id}`);
                    window.dispatchEvent(new CustomEvent('mefisto-open-deal', { detail: deal.id }));
                  })
                }
                className="justify-between py-2"
              >
                <div className="flex items-center gap-2 truncate">
                  <Briefcase size={14} className="text-[var(--muted)] shrink-0" />
                  <span className="truncate font-medium">{deal.title}</span>
                </div>
                <span className="text-xs font-display font-bold text-[var(--ink)] tabular-nums ml-2 shrink-0">
                  {formatCurrency(deal.value, deal.currency || 'USD')}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Catálogo bimonetario (USD / ARS)">
            {products.slice(0, 6).map((prod) => (
              <CommandItem
                key={prod.id}
                value={`producto catalogo ${prod.sku} ${prod.name} ${prod.category}`}
                onSelect={() => runAction(() => navigate('/catalogo'))}
                className="justify-between py-2"
              >
                <div className="flex items-center gap-2 truncate">
                  <Package size={14} className="text-[var(--blue)] shrink-0" />
                  <span className="font-mono text-[11px] text-[var(--muted)] shrink-0">{prod.sku}</span>
                  <span className="truncate font-medium">{prod.name}</span>
                </div>
                <span className="text-xs font-display font-bold text-[var(--ink)] tabular-nums ml-2 shrink-0">
                  {formatCurrency(prod.price, prod.currency)}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Empresas / Clientes">
            {accounts.map((acc) => (
              <CommandItem
                key={acc.id}
                value={`empresa cuenta ${acc.name} ${acc.industry}`}
                onSelect={() => runAction(() => navigate(`/cuentas/${acc.id}`))}
                className="justify-between py-2"
              >
                <div className="flex items-center gap-2 truncate">
                  <Building2 size={14} className="text-[var(--blue)] shrink-0" />
                  <span className="truncate font-medium">{acc.name}</span>
                </div>
                <span className="text-xs text-[var(--muted)] ml-2 shrink-0">{acc.industry}</span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Acciones rápidas">
            <CommandItem
              value="sincronizar actualizar dolar oficial banco nacion bna"
              onSelect={() =>
                runAction(() => {
                  void fetchBnaOfficialDollar(true).then((q) => {
                    window.dispatchEvent(new CustomEvent('mefisto-bna-updated', { detail: q }));
                    toast.success(`Dólar Oficial BNA actualizado: $ ${q.venta}`, {
                      description: `Compra: $ ${q.compra} · Venta: $ ${q.venta} (${q.sourceLabel})`,
                    });
                  });
                })
              }
              className="gap-2.5 py-2"
            >
              <RefreshCw size={14} className="text-[#065F46] dark:text-[#6EE7B7]" />
              <span>Sincronizar Dólar Oficial Banco Nación (BNA)</span>
            </CommandItem>
            <CommandItem
              value="cambiar tema modo claro oscuro"
              onSelect={() => runAction(() => toggleTheme())}
              className="gap-2.5 py-2"
            >
              <Sun size={14} className="text-[var(--muted)]" />
              <span>Cambiar a modo {theme === 'dark' ? 'claro' : 'oscuro'}</span>
            </CommandItem>
            <CommandItem
              value={`tareas pendientes (${tasks.filter((t) => !t.completed).length})`}
              onSelect={() => runAction(() => navigate('/tareas'))}
              className="gap-2.5 py-2"
            >
              <CheckSquare size={14} className="text-[var(--muted)]" />
              <span>Ver tareas pendientes ({tasks.filter((t) => !t.completed).length})</span>
            </CommandItem>
            <CommandItem
              value="restablecer reiniciar datos ejemplo demo factory reset"
              onSelect={() =>
                runAction(() => {
                  void resetToDefaults().then(() => {
                    toast.success('Datos de ejemplo restablecidos correctamente');
                  });
                })
              }
              className="gap-2.5 py-2"
            >
              <RotateCcw size={14} className="text-rose-600 dark:text-rose-400" />
              <span>Restablecer datos de ejemplo (Demo)</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </Modal>
  );
};
