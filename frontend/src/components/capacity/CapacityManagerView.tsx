import React, { useState, useEffect } from 'react';
import { crmStorage } from '../../services/storage';
import { EmployeeCapacityMetrics, Deal, User } from '../../types/crm';
import { formatCurrency, formatPercentage } from '../../lib/utils';
import {
  TrendingUp,
  Target,
  Flame,
  CheckCircle2,
  AlertTriangle,
  Scale,
} from 'lucide-react';

export const CapacityManagerView: React.FC = () => {
  const [capacityMetrics, setCapacityMetrics] = useState<EmployeeCapacityMetrics[]>([]);
  const [forecastSummary, setForecastSummary] = useState<any>(null);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedRep, setSelectedRep] = useState<User | null>(null);

  const refresh = () => {
    setCapacityMetrics(crmStorage.getEmployeeCapacityMetrics());
    setForecastSummary(crmStorage.getForecastSummary());
    setDeals(crmStorage.getDeals());
  };

  useEffect(() => {
    refresh();
    const unsub = crmStorage.subscribe(refresh);
    return () => unsub();
  }, []);

  if (!forecastSummary) return null;

  return (
    <div className="flex-1 flex flex-col p-4 lg:p-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="pb-6 border-b border-[var(--line)]">
        <h1 className="text-2xl lg:text-3xl font-semibold text-[var(--ink)] tracking-tight">
          Capacidad del equipo y pronóstico
        </h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          Supervisión de metas mensuales, carga de trabajo por vendedor y alertas de saturación.
        </p>
      </div>

      {/* 5 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 py-6 border-b border-[var(--line)]">
        {/* Card 1: Pipeline Coverage */}
        <div className="bg-[var(--card)] border border-[var(--line)] p-5 rounded-xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-sm text-[var(--muted)]">
            <span className="font-medium">Cobertura de cuota</span>
            <Target size={18} className="text-[var(--blue)]" />
          </div>
          <div className="my-3">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold text-[var(--ink)]">
                {forecastSummary.coverageRatio}x
              </span>
              <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                Meta: 3.5x
              </span>
            </div>
            <div className="w-full bg-[var(--subtle)] h-2 rounded-full mt-3 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  forecastSummary.coverageRatio >= 3.0 ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                style={{ width: `${Math.min(100, (forecastSummary.coverageRatio / 4) * 100)}%` }}
              />
            </div>
          </div>
          <span className="text-xs text-[var(--muted)]">
            {forecastSummary.coverageRatio >= 3.0
              ? 'Volumen saludable para la meta.'
              : 'Requiere más prospección.'}
          </span>
        </div>

        {/* Card 2: Weighted Forecast */}
        <div className="bg-[var(--card)] border border-[var(--line)] p-5 rounded-xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-sm text-[var(--muted)]">
            <span className="font-medium">Pronóstico ponderado</span>
            <TrendingUp size={18} className="text-[var(--blue)]" />
          </div>
          <div className="my-3">
            <span className="font-display text-2xl font-bold text-[var(--blue)]">
              {formatCurrency(forecastSummary.weightedForecast)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>Cuota: {formatCurrency(forecastSummary.totalTeamQuota)}</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-bold">
              {Math.round((forecastSummary.weightedForecast / (forecastSummary.totalTeamQuota || 1)) * 100)}%
            </span>
          </div>
        </div>

        {/* Card 3: Commit Forecast */}
        <div className="bg-[var(--card)] border border-[var(--line)] p-5 rounded-xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-sm text-[var(--muted)]">
            <span className="font-medium">Comprometido</span>
            <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="my-3">
            <span className="font-display text-2xl font-bold text-[var(--ink)]">
              {formatCurrency(forecastSummary.commitForecast)}
            </span>
          </div>
          <span className="text-xs text-[var(--muted)]">
            Negociación y contratos ganados.
          </span>
        </div>

        {/* Card 4: Best Case Forecast */}
        <div className="bg-[var(--card)] border border-[var(--line)] p-5 rounded-xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-sm text-[var(--muted)]">
            <span className="font-medium">Mejor caso (Best Case)</span>
            <TrendingUp size={18} className="text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="my-3">
            <span className="font-display text-2xl font-bold text-[var(--ink)]">
              {formatCurrency(forecastSummary.bestCaseForecast)}
            </span>
          </div>
          <span className="text-xs text-[var(--muted)]">
            Propuestas avanzadas y acuerdos clave.
          </span>
        </div>

        {/* Card 5: Stalled Deals Alert */}
        <div className="bg-[var(--card)] border border-[var(--line)] p-5 rounded-xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-sm text-[var(--muted)]">
            <span className="font-medium">Riesgo en pipeline</span>
            <Flame size={18} className="text-amber-500" />
          </div>
          <div className="my-3 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-amber-700 dark:text-amber-400">
              {forecastSummary.stalledDealsCount}
            </span>
            <span className="text-xs text-[var(--muted)] font-medium">deals demorados</span>
          </div>
          <span className="text-xs text-amber-800 dark:text-amber-300">
            SLA excedido en etapa.
          </span>
        </div>
      </div>

      {/* Reps Capacity Matrix */}
      <div className="pt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--ink)]">
              Carga y capacidad por ejecutivo
            </h2>
            <p className="text-sm text-[var(--muted)]">
              Deals activos en relación con el límite sugerido por persona.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Óptimo (hasta 79%)
            </span>
            <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> Al límite (80-99%)
            </span>
            <span className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-rose-500" /> Saturado (&ge;100%)
            </span>
          </div>
        </div>

        {/* Table of Reps */}
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--paper)] border-b border-[var(--line)] text-[var(--muted)] text-xs font-semibold">
                <tr>
                  <th className="py-3.5 px-5">Ejecutivo comercial</th>
                  <th className="py-3.5 px-5">Deals activos / Máx</th>
                  <th className="py-3.5 px-5">Utilización de capacidad</th>
                  <th className="py-3.5 px-5">Pipeline ponderado</th>
                  <th className="py-3.5 px-5">Cuota mensual</th>
                  <th className="py-3.5 px-5">Tasa de cierre</th>
                  <th className="py-3.5 px-5 text-right">Deals demorados</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {capacityMetrics.map((metric) => {
                  const { user, activeDealsCount, capacityUtilizationPercentage, status } = metric;
                  const isOver = status === 'overloaded';
                  const isWarn = status === 'warning';

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-[var(--subtle)]/50 transition cursor-pointer"
                      onClick={() => setSelectedRep(user)}
                    >
                      {/* Name & Avatar */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-9 h-9 rounded-full object-cover ring-1 ring-[var(--line)]"
                          />
                          <div>
                            <div className="font-semibold text-[var(--ink)]">{user.name}</div>
                            <div className="text-xs text-[var(--muted)]">{user.title}</div>
                          </div>
                        </div>
                      </td>

                      {/* Deals Count */}
                      <td className="py-3.5 px-5">
                        <span className="font-bold text-[var(--ink)]">{activeDealsCount}</span>
                        <span className="text-[var(--muted)] text-xs"> / {user.maxActiveDeals}</span>
                      </td>

                      {/* Capacity Bar & Status */}
                      <td className="py-3.5 px-5 min-w-[200px]">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span
                            className={`font-semibold ${
                              isOver
                                ? 'text-rose-700 dark:text-rose-400'
                                : isWarn
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {status === 'safe'
                              ? 'Holgado'
                              : status === 'optimal'
                              ? 'Óptimo'
                              : status === 'warning'
                              ? 'Al límite'
                              : 'Sobrecargado'}
                          </span>
                          <span className="font-bold">{capacityUtilizationPercentage}%</span>
                        </div>
                        <div className="w-full bg-[var(--subtle)] h-2.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isOver ? 'bg-rose-500' : isWarn ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, capacityUtilizationPercentage)}%` }}
                          />
                        </div>
                      </td>

                      {/* Weighted Pipeline */}
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-[var(--ink)]">
                          {formatCurrency(metric.weightedPipelineValue)}
                        </div>
                        <div className="text-xs text-[var(--muted)]">
                          Total: {formatCurrency(metric.totalPipelineValue)}
                        </div>
                      </td>

                      {/* Quota */}
                      <td className="py-3.5 px-5">
                        <div className="text-[var(--ink)] font-medium">{formatCurrency(user.quotaMonthly)}</div>
                        <div className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                          Logrado: {metric.quotaAttainmentPercentage}%
                        </div>
                      </td>

                      {/* Win Rate */}
                      <td className="py-3.5 px-5">
                        <span className="font-bold text-[var(--ink)]">{metric.averageWinRate}%</span>
                      </td>

                      {/* Stalled Deals */}
                      <td className="py-3.5 px-5 text-right">
                        {metric.stalledDealsCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-500/15 px-2.5 py-1 rounded-full">
                            <AlertTriangle size={13} /> {metric.stalledDealsCount} demorados
                          </span>
                        ) : (
                          <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Al día</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Guidelines for Rebalancing */}
      <div className="mt-8 bg-[var(--paper)] border border-[var(--line)] p-6 rounded-xl">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)] mb-4">
          <Scale size={18} className="text-[var(--blue)]" />
          Recomendaciones de balance operativo
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-[var(--muted)]">
          <div className="border-l-2 border-[var(--blue)] pl-3.5">
            <strong className="text-[var(--ink)] block mb-1">Prevenir saturación</strong>
            Si un ejecutivo pasa del 85% de capacidad, deriva nuevas oportunidades a colegas disponibles para no alargar tiempos de respuesta.
          </div>
          <div className="border-l-2 border-amber-500 pl-3.5">
            <strong className="text-[var(--ink)] block mb-1">Atención a deals demorados</strong>
            Revisa con el equipo las oportunidades con más de 14 días sin avance para definir si requieren apoyo comercial o cierre por descarte.
          </div>
          <div className="border-l-2 border-emerald-500 pl-3.5">
            <strong className="text-[var(--ink)] block mb-1">Involucrar al tomador de decisión</strong>
            Las oportunidades que no cuentan con un contacto decisor registrado tienen menor probabilidad real de concretarse este mes.
          </div>
        </div>
      </div>
    </div>
  );
};
