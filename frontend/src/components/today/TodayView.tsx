import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCrmStore } from '../../store/crmStore';
import { formatCurrency } from '../../lib/utils';
import {
  fetchBnaOfficialDollar,
  getCachedBnaQuote,
  type BnaDollarQuote,
} from '../../services/dolarBnaService';
import { FunnelVelocityChart, GoalRadialChart } from '../common/CrmMotionCharts';
import { toast } from '../ui/sonner';
import {
  Calendar,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  MessageCircle,
  Clock,
  DollarSign,
  RefreshCw,
  X,
  Sparkles,
} from 'lucide-react';

const ONBOARDING_DISMISSED_KEY = 'mefisto_onboarding_dismissed';

export const TodayView: React.FC = () => {
  const navigate = useNavigate();
  const {
    activeUser,
    activeTenant,
    deals,
    stages,
    tasks,
    accounts,
    contacts,
    getForecastSummary,
    toggleTask,
  } = useCrmStore();

  const [bnaQuote, setBnaQuote] = useState<BnaDollarQuote>(() => getCachedBnaQuote());
  const [isSyncingBna, setIsSyncingBna] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ONBOARDING_DISMISSED_KEY) !== 'true';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    let mounted = true;
    void fetchBnaOfficialDollar(true).then((quote) => {
      if (mounted) setBnaQuote(quote);
    });
    const onBnaEvent = (evt: Event) => {
      const detail = (evt as CustomEvent<BnaDollarQuote>).detail;
      if (detail && Number.isFinite(detail.venta)) {
        setBnaQuote(detail);
      }
    };
    window.addEventListener('mefisto-bna-updated', onBnaEvent);
    return () => {
      mounted = false;
      window.removeEventListener('mefisto-bna-updated', onBnaEvent);
    };
  }, []);

  const handleRefreshBna = async () => {
    setIsSyncingBna(true);
    try {
      const quote = await fetchBnaOfficialDollar(true);
      setBnaQuote(quote);
      toast.success(`Dólar Oficial Banco Nación: $${quote.venta}`, {
        description: `Compra $${quote.compra} · Venta $${quote.venta} (${quote.sourceLabel})`,
      });
    } finally {
      setIsSyncingBna(false);
    }
  };

  const dismissOnboarding = () => {
    setShowOnboarding(false);
    try {
      localStorage.setItem(ONBOARDING_DISMISSED_KEY, 'true');
    } catch {
      // ignore
    }
  };

  const handleCompleteTaskWithUndo = (taskId: string, taskTitle: string) => {
    void toggleTask(taskId);
    toast.success(`Tarea cumplida: "${taskTitle}"`, {
      action: {
        label: 'Deshacer',
        onClick: () => {
          void toggleTask(taskId);
        },
      },
    });
  };

  const todayStr = new Date().toISOString().split('T')[0];

  // Tasks due today or overdue
  const pendingTasks = tasks.filter((t) => !t.completed);
  const urgentOrOverdueTasks = pendingTasks.filter((t) => {
    return t.dueDate <= todayStr || t.priority === 'urgent';
  });

  // Stalled deals
  const stalledDeals = deals.filter((d) => {
    if (d.isClosedWon || d.isClosedLost) return false;
    const stage = stages.find((s) => s.id === d.stageId);
    return stage && stage.slaDays > 0 && d.daysInStage > stage.slaDays;
  });

  const forecast = getForecastSummary();

  return (
    <div className="flex-1 bg-[var(--paper)] text-[var(--ink)] p-4 lg:p-8 space-y-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Welcome greeting */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--line)] pb-5">
          <div>
            <span className="text-xs font-medium text-[var(--muted)]">
              Resumen de tu jornada comercial
            </span>
            <h1 className="text-2xl md:text-3xl font-bold font-display text-[var(--ink)] mt-0.5">
              ¡Hola, {activeUser?.name || 'equipo'}!
            </h1>
            <p className="text-sm text-[var(--muted)] mt-0.5 max-w-[68ch]">
              Prioridades del día para {activeTenant?.name || 'la empresa'}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Live BNA Official Dollar Badge */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-md border border-[var(--line)] bg-[var(--card)] text-xs tabular-nums">
              <DollarSign size={14} className="text-[#065F46] dark:text-[#6EE7B7]" />
              <div>
                <span className="text-[var(--muted)] font-medium mr-1.5">Dólar BNA Oficial:</span>
                <strong className="font-display text-sm text-[var(--ink)]">
                  Compra ${bnaQuote.compra} · Venta ${bnaQuote.venta}
                </strong>
              </div>
              <button
                type="button"
                onClick={() => void handleRefreshBna()}
                disabled={isSyncingBna}
                title={`Sincronizar con ${bnaQuote.sourceLabel}`}
                aria-label="Sincronizar cotización del Banco Nación"
                className="p-1 rounded hover:bg-[var(--subtle)] text-[var(--muted)] hover:text-[var(--blue)] transition cursor-pointer"
              >
                <RefreshCw size={12} className={isSyncingBna ? 'animate-spin text-[var(--blue)]' : ''} />
              </button>
            </div>

            <button
              onClick={() => navigate('/ventas')}
              className="min-h-[42px] flex items-center gap-2 px-4 py-2 rounded-md bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white font-semibold text-sm transition cursor-pointer"
            >
              <TrendingUp size={16} />
              <span>Ir al embudo de ventas</span>
            </button>
          </div>
        </div>

        {/* Dismissible Onboarding Checklist for PyME teams */}
        {showOnboarding && (
          <div className="p-4 rounded-lg border border-[var(--blue)]/30 bg-[var(--card)] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--blue)]">
                <Sparkles size={14} />
                <span>Primeros pasos sugeridos para hoy</span>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ink)] pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/cuentas')}
                  className="hover:text-[var(--blue)] hover:underline font-medium cursor-pointer"
                >
                  1. Revisar cuentas y contactos ({accounts.length})
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/ventas')}
                  className="hover:text-[var(--blue)] hover:underline font-medium cursor-pointer"
                >
                  2. Actualizar negocios en el tablero ({deals.length})
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/guias')}
                  className="hover:text-[var(--blue)] hover:underline font-medium cursor-pointer"
                >
                  3. Mandar seguimiento por WhatsApp con plantillas
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissOnboarding}
              aria-label="Ocultar guía de primeros pasos"
              className="self-end md:self-center text-xs text-[var(--muted)] hover:text-[var(--ink)] flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--line)] cursor-pointer"
            >
              <X size={13} />
              <span>Ocultar</span>
            </button>
          </div>
        )}

        {/* Cinta de Pulso Comercial (.ledger-strip) */}
        <div className="ledger-strip rounded-md overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--line)] tabular-nums">
          <div className="p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium">
              <span>Objetivo del mes</span>
              <TrendingUp size={15} className="text-[var(--blue)]" />
            </div>
            <div className="mt-2 text-2xl font-bold font-display text-[var(--ink)]">
              {formatCurrency(forecast.totalTeamQuota)}
            </div>
            <p className="text-xs text-[var(--muted)] mt-1">
              Cerrado: {formatCurrency(forecast.wonRevenue)} ({forecast.totalTeamQuota > 0 ? Math.round((forecast.wonRevenue / forecast.totalTeamQuota) * 100) : 0}%)
            </p>
          </div>

          <div className="p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium">
              <span>Venta estimada</span>
              <Clock size={15} className="text-[#065F46] dark:text-[#6EE7B7]" />
            </div>
            <div className="mt-2 text-2xl font-bold font-display text-[var(--blue)]">
              {formatCurrency(forecast.weightedForecast)}
            </div>
            <p className="text-xs text-[var(--muted)] mt-1">
              En {forecast.activeDealsCount} negocios activos
            </p>
          </div>

          <div className="p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium">
              <span>Tareas para hoy</span>
              <Calendar size={15} className="text-[#78350F] dark:text-[#FDE68A]" />
            </div>
            <div className="mt-2 text-2xl font-bold font-display text-[var(--ink)]">
              {urgentOrOverdueTasks.length}
            </div>
            <p className="text-xs text-[var(--muted)] mt-1">
              {pendingTasks.length} pendientes en total
            </p>
          </div>

          <div className="p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium">
              <span>Negocios frenados</span>
              <AlertTriangle size={15} className="text-[#991B1B] dark:text-[#FCA5A5]" />
            </div>
            <div className="mt-2 text-2xl font-bold font-display text-[#991B1B] dark:text-[#FCA5A5]">
              {stalledDeals.length}
            </div>
            <p className="text-xs text-[var(--muted)] mt-1">
              Requieren contacto hoy
            </p>
          </div>
        </div>

        {/* Motion Graphics Charts: Goal Gauge & Funnel Velocity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-card-enter">
          <GoalRadialChart
            quota={forecast.totalTeamQuota}
            wonRevenue={forecast.wonRevenue}
            weightedForecast={forecast.weightedForecast}
            commitForecast={forecast.commitForecast}
          />
          <FunnelVelocityChart
            stages={stages}
            deals={deals}
            exchangeRate={bnaQuote.venta}
            onSelectStage={() => navigate('/ventas')}
          />
        </div>

        {/* Action sections: Urgent Tasks & Stalled Deals */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Priority Tasks */}
          <div className="border border-[var(--line)] rounded-md bg-[var(--card)] p-5 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} className="text-[var(--blue)]" />
                <h2 className="text-base font-bold font-display text-[var(--ink)]">
                  Tareas para hoy y vencidas
                </h2>
              </div>
              <button
                onClick={() => navigate('/tareas')}
                className="text-xs font-semibold text-[var(--blue)] hover:underline cursor-pointer"
              >
                Ver todas las tareas
              </button>
            </div>

            {urgentOrOverdueTasks.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center border border-dashed border-[var(--line)] rounded-md">
                <CheckCircle2 size={28} className="text-[#065F46] dark:text-[#6EE7B7] mb-2" />
                <p className="text-sm font-semibold text-[var(--ink)]">Estás al día</p>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  No tenés tareas pendientes urgentes para hoy.
                </p>
              </div>
            ) : (
              <div className="space-y-2 flex-1">
                {urgentOrOverdueTasks.slice(0, 5).map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between p-3 rounded border border-[var(--line)] hover:border-[var(--blue)]/50 hover:bg-[var(--subtle)] transition gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleCompleteTaskWithUndo(task.id, task.title)}
                        aria-label={`Marcar tarea "${task.title}" como cumplida`}
                        className="w-6 h-6 rounded border border-[var(--line)] hover:border-[#059669] flex items-center justify-center transition shrink-0 cursor-pointer"
                        title="Marcar como cumplida"
                      >
                        <CheckCircle2 size={14} className="text-transparent hover:text-[#059669]" />
                      </button>
                      <div>
                        <p className="text-sm font-medium text-[var(--ink)] line-clamp-1">
                          {task.title}
                        </p>
                        <p className="text-xs text-[var(--muted)] tabular-nums">
                          Vence: {task.dueDate}
                        </p>
                      </div>
                    </div>
                    {task.priority === 'urgent' && (
                      <span className="text-xs px-2 py-0.5 rounded badge-rose">
                        Urgente
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Stalled Deals */}
          <div className="border border-[var(--line)] rounded-md bg-[var(--card)] p-5 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle size={18} className="text-[#78350F] dark:text-[#FDE68A]" />
                <h2 className="text-base font-bold font-display text-[var(--ink)]">
                  Negocios frenados que requieren contacto
                </h2>
              </div>
              <button
                onClick={() => navigate('/ventas')}
                className="text-xs font-semibold text-[var(--blue)] hover:underline cursor-pointer"
              >
                Abrir embudo
              </button>
            </div>

            {stalledDeals.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center border border-dashed border-[var(--line)] rounded-md">
                <CheckCircle2 size={28} className="text-[var(--blue)] mb-2" />
                <p className="text-sm font-semibold text-[var(--ink)]">Ningún negocio frenado</p>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  El ritmo de tus ventas está dentro de los tiempos esperados.
                </p>
              </div>
            ) : (
              <div className="space-y-2 flex-1">
                {stalledDeals.slice(0, 5).map((deal) => {
                  const acc = accounts.find((a) => a.id === deal.accountId);
                  const stage = stages.find((s) => s.id === deal.stageId);
                  const dealContact = contacts.find((c) => c.accountId === deal.accountId);

                  return (
                    <div
                      key={deal.id}
                      className="flex items-center justify-between p-3 rounded border border-[var(--line)] hover:border-[#D97706] transition gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--ink)] line-clamp-1">
                          {deal.title}
                        </p>
                        <p className="text-xs text-[var(--muted)] tabular-nums">
                          {acc?.name || 'Cliente'} • {stage?.name} • {deal.daysInStage} días (máx: {stage?.slaDays})
                        </p>
                        <p className="text-[11px] font-medium text-[var(--blue)] mt-0.5">
                          Próximo paso sugerido: Escribir a {dealContact?.name.split(' ')[0] || 'contacto'} para destrabar {stage?.name.toLowerCase()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        {dealContact?.phone && (
                          <a
                            href={`https://wa.me/${dealContact.phone.replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Enviar WhatsApp a ${dealContact.name}`}
                            className="px-2.5 py-1.5 rounded btn-whatsapp transition flex items-center gap-1 text-xs font-semibold"
                            title={`Mandar WhatsApp a ${dealContact.name}`}
                          >
                            <MessageCircle size={14} />
                            <span className="hidden sm:inline">WhatsApp</span>
                          </a>
                        )}
                        <span className="font-display text-sm font-bold text-[var(--ink)]">
                          {formatCurrency(deal.value)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TodayView;

