import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCrmStore } from '../../store/crmStore';
import { formatCurrency } from '../../lib/utils';
import {
  Calendar,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
  PlusCircle,
  MessageCircle,
  Clock,
  Sparkles,
} from 'lucide-react';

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
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--blue)]">
              <Sparkles size={14} />
              <span>Tu jornada comercial</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold font-display text-[var(--ink)] mt-1">
              ¡Hola, {activeUser?.name || 'equipo'}!
            </h1>
            <p className="text-sm text-[var(--muted)] mt-0.5">
              Acá tenés tus prioridades de hoy en {activeTenant?.name || 'la empresa'}.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/ventas')}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--blue)] hover:bg-[var(--blue)]/90 text-white font-medium text-sm transition shadow-xs"
            >
              <TrendingUp size={16} />
              <span>Ver embudo de ventas</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* Quick KPI cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--card)] shadow-xs">
            <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium">
              <span>Objetivo del mes</span>
              <TrendingUp size={16} className="text-[var(--blue)]" />
            </div>
            <div className="mt-2 text-2xl font-bold font-display text-[var(--ink)]">
              {formatCurrency(forecast.totalTeamQuota)}
            </div>
            <p className="text-xs text-[var(--muted)] mt-1">
              Cerrado: {formatCurrency(forecast.wonRevenue)} ({forecast.totalTeamQuota > 0 ? Math.round((forecast.wonRevenue / forecast.totalTeamQuota) * 100) : 0}%)
            </p>
          </div>

          <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--card)] shadow-xs">
            <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium">
              <span>Venta estimada</span>
              <Clock size={16} className="text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold font-display text-[var(--ink)]">
              {formatCurrency(forecast.weightedForecast)}
            </div>
            <p className="text-xs text-[var(--muted)] mt-1">
              En {forecast.activeDealsCount} negocios activos
            </p>
          </div>

          <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--card)] shadow-xs">
            <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium">
              <span>Tareas para hoy</span>
              <Calendar size={16} className="text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-bold font-display text-[var(--ink)]">
              {urgentOrOverdueTasks.length}
            </div>
            <p className="text-xs text-[var(--muted)] mt-1">
              {pendingTasks.length} pendientes en total
            </p>
          </div>

          <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--card)] shadow-xs">
            <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium">
              <span>Negocios frenados</span>
              <AlertTriangle size={16} className="text-rose-600" />
            </div>
            <div className="mt-2 text-2xl font-bold font-display text-rose-600">
              {stalledDeals.length}
            </div>
            <p className="text-xs text-[var(--muted)] mt-1">
              Requieren atención para no perder la venta
            </p>
          </div>
        </div>

        {/* Action sections: Urgent Tasks & Stalled Deals */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Priority Tasks */}
          <div className="border border-[var(--line)] rounded-xl bg-[var(--card)] p-5 shadow-xs flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} className="text-[var(--blue)]" />
                <h2 className="text-base font-bold font-display text-[var(--ink)]">
                  Tareas para hoy y vencidas
                </h2>
              </div>
              <button
                onClick={() => navigate('/tareas')}
                className="text-xs font-semibold text-[var(--blue)] hover:underline flex items-center gap-1"
              >
                <span>Ver todas</span>
                <ArrowRight size={12} />
              </button>
            </div>

            {urgentOrOverdueTasks.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center border border-dashed border-[var(--line)] rounded-lg">
                <CheckCircle2 size={32} className="text-emerald-500 mb-2" />
                <p className="text-sm font-semibold text-[var(--ink)]">¡Estás al día!</p>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  No tenés tareas pendientes urgentes para hoy.
                </p>
              </div>
            ) : (
              <div className="space-y-2 flex-1">
                {urgentOrOverdueTasks.slice(0, 5).map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-[var(--line)] hover:border-[var(--blue)]/40 hover:bg-[var(--subtle)] transition gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => void toggleTask(task.id)}
                        className="w-5 h-5 rounded border border-[var(--line)] hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950 flex items-center justify-center transition shrink-0"
                        title="Marcar como cumplida"
                      >
                        <CheckCircle2 size={14} className="text-transparent hover:text-emerald-600" />
                      </button>
                      <div>
                        <p className="text-sm font-medium text-[var(--ink)] line-clamp-1">
                          {task.title}
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          Vencimiento: {task.dueDate}
                        </p>
                      </div>
                    </div>
                    {task.priority === 'urgent' && (
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-rose-500/15 text-rose-600">
                        Urgente
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Stalled Deals */}
          <div className="border border-[var(--line)] rounded-xl bg-[var(--card)] p-5 shadow-xs flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle size={18} className="text-rose-600" />
                <h2 className="text-base font-bold font-display text-[var(--ink)]">
                  Negocios frenados que requieren contacto
                </h2>
              </div>
              <button
                onClick={() => navigate('/ventas')}
                className="text-xs font-semibold text-[var(--blue)] hover:underline flex items-center gap-1"
              >
                <span>Ver embudo</span>
                <ArrowRight size={12} />
              </button>
            </div>

            {stalledDeals.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center border border-dashed border-[var(--line)] rounded-lg">
                <Sparkles size={32} className="text-[var(--blue)] mb-2" />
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
                      className="flex items-center justify-between p-3 rounded-lg border border-rose-500/30 bg-rose-50/20 dark:bg-rose-950/10 hover:border-rose-500 transition gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--ink)] line-clamp-1">
                          {deal.title}
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          {acc?.name || 'Cliente'} • Etapa: {stage?.name} • Lleva {deal.daysInStage} días (máx: {stage?.slaDays})
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {dealContact?.phone && (
                          <a
                            href={`https://wa.me/${dealContact.phone.replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-md bg-[#15803d] hover:bg-[#16a34a] text-white transition"
                            title={`Mandar WhatsApp a ${dealContact.name}`}
                          >
                            <MessageCircle size={15} />
                          </a>
                        )}
                        <span className="text-xs font-bold text-[var(--ink)]">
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
