import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCrmStore } from '../../store/crmStore';
import { formatCurrency } from '../../lib/utils';
import {
  fetchBnaOfficialDollar,
  getCachedBnaQuote,
  type BnaDollarQuote,
} from '../../services/dolarBnaService';
import { useAnimatedNumber } from '../../hooks/useAnimatedNumber';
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

  const animatedQuota = useAnimatedNumber(Math.round(forecast.totalTeamQuota));
  const animatedForecast = useAnimatedNumber(Math.round(forecast.weightedForecast));
  const animatedUrgentTasks = useAnimatedNumber(urgentOrOverdueTasks.length, { duration: 280 });
  const animatedStalledDeals = useAnimatedNumber(stalledDeals.length, { duration: 280 });

  return (
    <div className="flex-1 bg-[var(--paper)] text-[var(--ink)] px-4 lg:px-8 pt-4 lg:pt-5 pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Compact Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[var(--line)] pb-3.5">
          <div>
            <h1 className="text-2xl md:text-[26px] font-bold font-display text-[var(--ink)] leading-tight">
              ¡Hola, {activeUser?.name || 'equipo'}!
            </h1>
            <p className="text-xs sm:text-sm text-[var(--muted)] mt-0.5">
              Prioridades del día para {activeTenant?.name || 'la empresa'}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Live BNA Official Dollar Badge */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-[var(--line)] bg-[var(--card)] text-xs tabular-nums">
              <DollarSign size={13} className="text-[#065F46] dark:text-[#6EE7B7] shrink-0" aria-hidden="true" />
              <span className="text-[var(--muted)] font-medium">BNA:</span>
              <strong className="font-display text-sm text-[var(--ink)]">
                C ${bnaQuote.compra} / V ${bnaQuote.venta}
              </strong>
              <button
                type="button"
                onClick={() => void handleRefreshBna()}
                disabled={isSyncingBna}
                title={`Sincronizar con ${bnaQuote.sourceLabel}`}
                aria-label="Sincronizar cotización del Banco Nación"
                className="p-1 rounded hover:bg-[var(--subtle)] text-[var(--muted)] hover:text-[var(--blue)] btn-press cursor-pointer"
              >
                <RefreshCw size={12} className={isSyncingBna ? 'animate-spin text-[var(--blue)]' : ''} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate('/ventas')}
              className="h-9 flex items-center gap-1.5 px-3.5 rounded-md bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white font-semibold text-xs sm:text-sm btn-press cursor-pointer"
            >
              <TrendingUp size={15} aria-hidden="true" />
              <span>Ir al embudo</span>
            </button>
          </div>
        </div>

        {/* Slim 1-line Dismissible Onboarding Strip */}
        {showOnboarding && (
          <div className="px-3 py-2 rounded-md border border-[var(--line)] border-l-2 border-l-[var(--blue)] bg-[var(--card)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--blue)]">
                <Sparkles size={13} aria-hidden="true" />
                <span>Atajos rápidos:</span>
              </span>
              <button
                type="button"
                onClick={() => navigate('/cuentas')}
                className="text-[var(--ink)] hover:text-[var(--blue)] hover:underline font-medium cursor-pointer"
              >
                Cuentas ({accounts.length})
              </button>
              <button
                type="button"
                onClick={() => navigate('/ventas')}
                className="text-[var(--ink)] hover:text-[var(--blue)] hover:underline font-medium cursor-pointer"
              >
                Embudo ({deals.length})
              </button>
              <button
                type="button"
                onClick={() => navigate('/catalogo')}
                className="text-[var(--ink)] hover:text-[var(--blue)] hover:underline font-medium cursor-pointer"
              >
                Catálogo ARS/USD
              </button>
              <button
                type="button"
                onClick={() => navigate('/guias')}
                className="text-[var(--ink)] hover:text-[var(--blue)] hover:underline font-medium cursor-pointer"
              >
                Plantillas WhatsApp
              </button>
            </div>
            <button
              type="button"
              onClick={dismissOnboarding}
              aria-label="Ocultar guía de primeros pasos"
              className="p-1 rounded text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--subtle)] btn-press cursor-pointer"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Compact Ledger Strip (.ledger-strip) */}
        <div className="ledger-strip rounded-md overflow-hidden grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--line)] tabular-nums">
          <div className="p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium">
              <span>Objetivo del mes</span>
              <TrendingUp size={14} className="text-[var(--blue)]" aria-hidden="true" />
            </div>
            <div className="mt-1 text-2xl font-bold font-display text-[var(--ink)]">
              {formatCurrency(animatedQuota)}
            </div>
            <p className="text-[11px] text-[var(--muted)] mt-0.5">
              Cerrado: {formatCurrency(forecast.wonRevenue)} ({forecast.totalTeamQuota > 0 ? Math.round((forecast.wonRevenue / forecast.totalTeamQuota) * 100) : 0}%)
            </p>
          </div>

          <div className="p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium">
              <span>Venta estimada</span>
              <Clock size={14} className="text-[#065F46] dark:text-[#6EE7B7]" aria-hidden="true" />
            </div>
            <div className="mt-1 text-2xl font-bold font-display text-[var(--blue)]">
              {formatCurrency(animatedForecast)}
            </div>
            <p className="text-[11px] text-[var(--muted)] mt-0.5">
              En {forecast.activeDealsCount} negocios activos
            </p>
          </div>

          <div className="p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium">
              <span>Tareas para hoy</span>
              <Calendar size={14} className="text-[#78350F] dark:text-[#FDE68A]" aria-hidden="true" />
            </div>
            <div className="mt-1 text-2xl font-bold font-display text-[var(--ink)]">
              {animatedUrgentTasks}
            </div>
            <p className="text-[11px] text-[var(--muted)] mt-0.5">
              {pendingTasks.length} pendientes en total
            </p>
          </div>

          <div className="p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium">
              <span>Negocios frenados</span>
              <AlertTriangle size={14} className="text-[#991B1B] dark:text-[#FCA5A5]" aria-hidden="true" />
            </div>
            <div className="mt-1 text-2xl font-bold font-display text-[#991B1B] dark:text-[#FCA5A5]">
              {animatedStalledDeals}
            </div>
            <p className="text-[11px] text-[var(--muted)] mt-0.5">
              Requieren contacto hoy
            </p>
          </div>
        </div>

        {/* Motion Graphics Charts: Goal Gauge & Funnel Velocity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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

        {/* Action Sections: Urgent Tasks & Stalled Deals (immediately visible on 1440x900) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Priority Tasks */}
          <div className="border border-[var(--line)] rounded-md bg-[var(--card)] p-4 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-[var(--blue)]" aria-hidden="true" />
                <h2 className="text-base font-bold font-display text-[var(--ink)]">
                  Tareas para hoy y vencidas
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/tareas')}
                className="text-xs font-semibold text-[var(--blue)] hover:underline cursor-pointer"
              >
                Ver todas
              </button>
            </div>

            {urgentOrOverdueTasks.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center border border-dashed border-[var(--line)] rounded-md">
                <CheckCircle2 size={24} className="text-[#065F46] dark:text-[#6EE7B7] mb-1.5" aria-hidden="true" />
                <p className="text-sm font-semibold text-[var(--ink)]">Estás al día</p>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  No tenés tareas pendientes urgentes para hoy.
                </p>
              </div>
            ) : (
              <div className="space-y-2 flex-1">
                {urgentOrOverdueTasks.slice(0, 5).map((task, idx) => (
                  <div
                    key={task.id}
                    style={{ '--stagger-index': idx } as React.CSSProperties}
                    className="animate-stagger flex items-center justify-between p-2.5 rounded-md border border-[var(--line)] hover:border-[var(--blue)]/50 hover:bg-[var(--subtle)]/50 transition-[border-color,background-color] duration-150 gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleCompleteTaskWithUndo(task.id, task.title)}
                        aria-label={`Marcar tarea "${task.title}" como cumplida`}
                        className="w-6 h-6 rounded border border-[var(--line)] hover:border-[#059669] flex items-center justify-center btn-press shrink-0 cursor-pointer"
                        title="Marcar como cumplida"
                      >
                        <CheckCircle2 size={13} className="text-transparent hover:text-[#059669]" />
                      </button>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--ink)] truncate">
                          {task.title}
                        </p>
                        <p className="text-xs text-[var(--muted)] tabular-nums">
                          Vence: {task.dueDate}
                        </p>
                      </div>
                    </div>
                    {task.priority === 'urgent' && (
                      <span className="text-[11px] px-2 py-0.5 rounded badge-rose font-semibold shrink-0">
                        Urgente
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Stalled Deals */}
          <div className="border border-[var(--line)] rounded-md bg-[var(--card)] p-4 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle size={16} className="text-[#78350F] dark:text-[#FDE68A]" aria-hidden="true" />
                <h2 className="text-base font-bold font-display text-[var(--ink)]">
                  Negocios frenados que requieren contacto
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/ventas')}
                className="text-xs font-semibold text-[var(--blue)] hover:underline cursor-pointer"
              >
                Abrir embudo
              </button>
            </div>

            {stalledDeals.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center border border-dashed border-[var(--line)] rounded-md">
                <CheckCircle2 size={24} className="text-[var(--blue)] mb-1.5" aria-hidden="true" />
                <p className="text-sm font-semibold text-[var(--ink)]">Ningún negocio frenado</p>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  El ritmo de tus ventas está dentro de los tiempos esperados.
                </p>
              </div>
            ) : (
              <div className="space-y-2 flex-1">
                {stalledDeals.slice(0, 5).map((deal, idx) => {
                  const acc = accounts.find((a) => a.id === deal.accountId);
                  const stage = stages.find((s) => s.id === deal.stageId);
                  const dealContact = contacts.find((c) => c.accountId === deal.accountId);

                  return (
                    <div
                      key={deal.id}
                      style={{ '--stagger-index': idx } as React.CSSProperties}
                      className="animate-stagger flex items-center justify-between p-2.5 rounded-md border border-[var(--line)] hover:border-[#D97706] transition-colors duration-150 gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--ink)] truncate">
                          {deal.title}
                        </p>
                        <p className="text-xs text-[var(--muted)] tabular-nums truncate">
                          {acc?.name || 'Cliente'} — {stage?.name} ({deal.daysInStage}d / máx {stage?.slaDays}d)
                        </p>
                        <p className="text-[11px] font-medium text-[var(--blue)] mt-0.5 truncate">
                          Escribir a {dealContact?.name.split(' ')[0] || 'contacto'} para destrabar {stage?.name.toLowerCase()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        {dealContact?.phone && (
                          <a
                            href={`https://wa.me/${dealContact.phone.replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Enviar WhatsApp a ${dealContact.name}`}
                            className="px-2.5 py-1.5 rounded-md btn-whatsapp flex items-center gap-1 text-xs font-semibold"
                            title={`Mandar WhatsApp a ${dealContact.name}`}
                          >
                            <MessageCircle size={13} aria-hidden="true" />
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
