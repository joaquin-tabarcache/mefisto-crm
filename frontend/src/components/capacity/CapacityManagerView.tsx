import React, { useState, useEffect, useCallback } from 'react';
import { crmStorage } from '../../services/storage';
import { EmployeeCapacityMetrics, Deal, User } from '../../types/crm';
import type { ForecastSummary } from '../../utils/domainMetrics';
import { formatCurrency, getStoredExchangeRate } from '../../lib/utils';
import { ES_AR, formatJobTitle, pluralize } from '../../i18n/es-AR';
import { useAnimatedNumber } from '../../hooks/useAnimatedNumber';
import { UserAvatar } from '../common/UserAvatar';
import { ActionTooltip } from '../ui/tooltip';
import { GoalRadialChart, LossReasonAnalyticsChart } from '../common/CrmMotionCharts';
import {
  TrendingUp,
  Target,
  Flame,
  CheckCircle2,
  AlertTriangle,
  Scale,
  HelpCircle,
} from 'lucide-react';

export const CapacityManagerView: React.FC = () => {
  const [capacityMetrics, setCapacityMetrics] = useState<EmployeeCapacityMetrics[]>(() =>
    crmStorage.getEmployeeCapacityMetrics()
  );
  const [forecastSummary, setForecastSummary] = useState<ForecastSummary>(() =>
    crmStorage.getForecastSummary()
  );
  const [deals, setDeals] = useState<Deal[]>(() => crmStorage.getDeals());
  const [users, setUsers] = useState<User[]>(() => crmStorage.getUsers());

  const refresh = useCallback(() => {
    setCapacityMetrics(crmStorage.getEmployeeCapacityMetrics());
    setForecastSummary(crmStorage.getForecastSummary());
    setDeals(crmStorage.getDeals());
    setUsers(crmStorage.getUsers());
  }, []);

  useEffect(() => {
    return crmStorage.subscribe(refresh);
  }, [refresh]);

  const animatedCoverage = useAnimatedNumber(forecastSummary.coverageRatio, { decimals: 1, duration: 360 });
  const animatedWeighted = useAnimatedNumber(Math.round(forecastSummary.weightedForecast));
  const animatedCommit = useAnimatedNumber(Math.round(forecastSummary.commitForecast));
  const animatedBestCase = useAnimatedNumber(Math.round(forecastSummary.bestCaseForecast));
  const animatedStalled = useAnimatedNumber(forecastSummary.stalledDealsCount, { duration: 280 });

  return (
    <div className="flex-1 flex flex-col px-4 lg:px-8 pt-4 lg:pt-5 pb-20 md:pb-8 max-w-7xl mx-auto w-full">
      {/* Editorial Header */}
      <div className="pb-4 border-b border-[var(--line)]">
        <h1 className="text-2xl lg:text-[26px] font-bold font-display text-[var(--ink)] leading-tight">
          {ES_AR.capacity.title}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--muted)] mt-0.5 max-w-[68ch]">
          {ES_AR.capacity.subtitle}
        </p>
      </div>

      {/* 5 Executive KPI Cards (Sharp Hermes V2 geometry) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 py-5 border-b border-[var(--line)]">
        {/* Card 1: Pipeline Coverage */}
        <div className="bg-[var(--card)] border border-[var(--line)] p-4 rounded-md flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
            <span className="font-medium leading-snug">{ES_AR.capacity.coverage}</span>
            <Target size={16} className="text-[var(--blue)] shrink-0" aria-hidden="true" />
          </div>
          <div className="my-2.5">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="font-display text-2xl font-bold text-[var(--ink)]">
                {animatedCoverage.toFixed(1)}x
              </span>
              <span className="text-[11px] px-1.5 py-0.5 rounded badge-emerald font-semibold">
                Ideal: 3.5x
              </span>
            </div>
            <div className="w-full bg-[var(--subtle)] h-1.5 rounded-xs mt-2.5 overflow-hidden">
              <div
                className={`h-full rounded-xs animate-chart-bar-x ${
                  forecastSummary.coverageRatio >= 3.0 ? 'bg-[#059669]' : 'bg-[#D97706]'
                }`}
                style={{ width: `${Math.min(100, (forecastSummary.coverageRatio / 4) * 100)}%` }}
              />
            </div>
          </div>
          <span className="text-xs text-[var(--muted)]">
            {forecastSummary.coverageRatio >= 3.0
              ? 'Buen colchón para llegar al objetivo.'
              : 'Conviene sumar más negocios nuevos.'}
          </span>
        </div>

        {/* Card 2: Weighted Forecast */}
        <ActionTooltip label={ES_AR.capacity.weightedForecastTooltip}>
          <div
            className="bg-[var(--card)] border border-[var(--line)] p-4 rounded-md flex flex-col justify-between cursor-help"
            title={ES_AR.capacity.weightedForecastTooltip}
          >
            <div className="flex items-center justify-between text-xs text-[var(--muted)]">
              <span className="font-medium flex items-center gap-1">
                <span>{ES_AR.capacity.weightedForecast}</span>
                <HelpCircle size={12} aria-hidden="true" />
              </span>
              <TrendingUp size={16} className="text-[var(--blue)] shrink-0" aria-hidden="true" />
            </div>
            <div className="my-2.5">
              <span className="font-display text-2xl font-bold text-[var(--blue)] tabular-nums">
                {formatCurrency(animatedWeighted)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-[var(--muted)] tabular-nums">
              <span>{ES_AR.capacity.quota}: {formatCurrency(forecastSummary.totalTeamQuota)}</span>
              <span className="text-[#065F46] dark:text-[#6EE7B7] font-bold">
                {Math.round((forecastSummary.weightedForecast / (forecastSummary.totalTeamQuota || 1)) * 100)}%
              </span>
            </div>
          </div>
        </ActionTooltip>

        {/* Card 3: Commit Forecast */}
        <div className="bg-[var(--card)] border border-[var(--line)] p-4 rounded-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span className="font-medium">{ES_AR.capacity.commit}</span>
            <CheckCircle2 size={16} className="text-[#065F46] dark:text-[#6EE7B7] shrink-0" aria-hidden="true" />
          </div>
          <div className="my-2.5">
            <span className="font-display text-2xl font-bold text-[var(--ink)] tabular-nums">
              {formatCurrency(animatedCommit)}
            </span>
          </div>
          <span className="text-xs text-[var(--muted)]">
            {ES_AR.capacity.commitSubtitle}
          </span>
        </div>

        {/* Card 4: Best Case Forecast */}
        <div className="bg-[var(--card)] border border-[var(--line)] p-4 rounded-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span className="font-medium">{ES_AR.capacity.bestCase}</span>
            <TrendingUp size={16} className="text-[var(--blue)] shrink-0" aria-hidden="true" />
          </div>
          <div className="my-2.5">
            <span className="font-display text-2xl font-bold text-[var(--ink)] tabular-nums">
              {formatCurrency(animatedBestCase)}
            </span>
          </div>
          <span className="text-xs text-[var(--muted)]">
            {ES_AR.capacity.bestCaseSubtitle}
          </span>
        </div>

        {/* Card 5: Stalled Deals Alert */}
        <div className="bg-[var(--card)] border border-[var(--line)] p-4 rounded-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span className="font-medium">{ES_AR.capacity.stalledDeals}</span>
            <Flame size={16} className="text-[#78350F] dark:text-[#FDE68A] shrink-0" aria-hidden="true" />
          </div>
          <div className="my-2.5 flex items-baseline gap-2 tabular-nums">
            <span className="font-display text-2xl font-bold text-[#78350F] dark:text-[#FDE68A]">
              {animatedStalled}
            </span>
            <span className="text-xs text-[var(--muted)] font-medium">
              {forecastSummary.stalledDealsCount === 1 ? 'negocio frenado' : 'negocios frenados'}
            </span>
          </div>
          <span className="text-xs text-[#78350F] dark:text-[#FDE68A] font-medium">
            {ES_AR.capacity.slaExceeded}.
          </span>
        </div>
      </div>

      {/* Reps Capacity Matrix */}
      <div className="pt-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[var(--ink)]">
              Carga de trabajo y objetivos por vendedor
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted)]">
              Negocios activos en relación con el tope recomendado por persona.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-[#065F46] dark:text-[#6EE7B7] font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#059669]" aria-hidden="true" /> {ES_AR.capacity.status.safe} / {ES_AR.capacity.status.optimal} (&lt;80%)
            </span>
            <span className="flex items-center gap-1.5 text-[#78350F] dark:text-[#FDE68A] font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#D97706]" aria-hidden="true" /> {ES_AR.capacity.status.warning} (80-99%)
            </span>
            <span className="flex items-center gap-1.5 text-[#991B1B] dark:text-[#FCA5A5] font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#E11D48]" aria-hidden="true" /> {ES_AR.capacity.status.overloaded} (&ge;100%)
            </span>
          </div>
        </div>

        {/* Table of Reps */}
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-md overflow-hidden">
          <div
            tabIndex={0}
            role="region"
            aria-label="Tabla de capacidad y objetivos por vendedor"
            className="overflow-x-auto"
          >
            <table className="w-full text-left text-sm tabular-nums">
              <thead className="bg-[var(--paper)] border-b border-[var(--line)] text-[var(--muted)] text-xs font-semibold">
                <tr>
                  <th className="py-3 px-4">Vendedor</th>
                  <th className="py-3 px-4">Activos / Tope</th>
                  <th className="py-3 px-4">Carga de trabajo</th>
                  <th className="py-3 px-4">{ES_AR.capacity.weightedForecast}</th>
                  <th className="py-3 px-4">{ES_AR.capacity.quota}</th>
                  <th className="py-3 px-4">{ES_AR.capacity.winRate}</th>
                  <th className="py-3 px-4 text-right">{ES_AR.capacity.stalledDeals}</th>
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
                      className="hover:bg-[var(--subtle)]/50 transition-colors duration-150"
                    >
                      {/* Name & Avatar */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <UserAvatar name={user.name} avatar={user.avatar} size="md" />
                          <div>
                            <div className="font-semibold text-[var(--ink)]">{user.name}</div>
                            <div className="text-xs text-[var(--muted)]">{formatJobTitle(user.title)}</div>
                          </div>
                        </div>
                      </td>

                      {/* Deals Count */}
                      <td className="py-3 px-4">
                        <span className="font-bold text-[var(--ink)]">{activeDealsCount}</span>
                        <span className="text-[var(--muted)] text-xs"> / {user.maxActiveDeals}</span>
                      </td>

                      {/* Capacity Bar & Status */}
                      <td className="py-3 px-4 min-w-[190px]">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span
                            className={`px-1.5 py-0.5 rounded font-medium ${
                              isOver
                                ? 'badge-rose'
                                : isWarn
                                ? 'badge-amber'
                                : 'badge-emerald'
                            }`}
                          >
                            {ES_AR.capacity.status[status]}
                          </span>
                          <span className="font-bold text-[var(--ink)]">{capacityUtilizationPercentage}%</span>
                        </div>
                        <div className="w-full bg-[var(--subtle)] h-1.5 rounded-xs overflow-hidden">
                          <div
                            className={`h-full rounded-xs animate-chart-bar-x ${
                              isOver ? 'bg-[#E11D48]' : isWarn ? 'bg-[#D97706]' : 'bg-[#059669]'
                            }`}
                            style={{ width: `${Math.min(100, capacityUtilizationPercentage)}%` }}
                          />
                        </div>
                      </td>

                      {/* Weighted Pipeline */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[var(--ink)]">
                          {formatCurrency(metric.weightedPipelineValue)}
                        </div>
                        <div className="text-xs text-[var(--muted)]">
                          En embudo: {formatCurrency(metric.totalPipelineValue)}
                        </div>
                      </td>

                      {/* Quota */}
                      <td className="py-3 px-4">
                        <div className="text-[var(--ink)] font-medium">{formatCurrency(user.quotaMonthly)}</div>
                        <div className="text-xs text-[#065F46] dark:text-[#6EE7B7] font-semibold">
                          Cumplido: {metric.quotaAttainmentPercentage}%
                        </div>
                      </td>

                      {/* Win Rate */}
                      <td className="py-3 px-4">
                        <span className="font-bold text-[var(--ink)]">{metric.averageWinRate}%</span>
                      </td>

                      {/* Stalled Deals */}
                      <td className="py-3 px-4 text-right">
                        {metric.stalledDealsCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded badge-amber font-semibold">
                            <AlertTriangle size={12} aria-hidden="true" />{' '}
                            {pluralize(metric.stalledDealsCount, 'frenado', 'frenados')}
                          </span>
                        ) : (
                          <span className="text-xs px-2 py-0.5 rounded badge-emerald font-semibold">Al día</span>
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

      {/* Analytics & Loss Reasons Charts */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5">
          <GoalRadialChart
            quota={forecastSummary.totalTeamQuota}
            wonRevenue={forecastSummary.wonRevenue}
            weightedForecast={forecastSummary.weightedForecast}
            commitForecast={forecastSummary.commitForecast}
          />
        </div>
        <div className="lg:col-span-7">
          <LossReasonAnalyticsChart
            deals={deals}
            users={users}
            exchangeRate={getStoredExchangeRate()}
          />
        </div>
      </div>

      {/* Guidelines for Rebalancing */}
      <div className="mt-6 bg-[var(--card)] border border-[var(--line)] p-5 rounded-md">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)] mb-3.5">
          <Scale size={16} className="text-[var(--blue)]" aria-hidden="true" />
          <span>Sugerencias para repartir el trabajo del equipo</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs sm:text-sm text-[var(--muted)]">
          <div className="border-l-2 border-[var(--blue)] pl-3.5">
            <strong className="text-[var(--ink)] block mb-1">Evitar que alguien quede sobrecargado</strong>
            Si un vendedor pasa del 85% de su capacidad, pasale los nuevos contactos a quien esté con espacio para responder rápido por WhatsApp.
          </div>
          <div className="border-l-2 border-[#D97706] pl-3.5">
            <strong className="text-[var(--ink)] block mb-1">Destrabar negocios frenados</strong>
            Revisá con el equipo los negocios que pasaron el tiempo máximo en su etapa para decidir si conviene hacer un llamado corto o darlos por cerrados.
          </div>
          <div className="border-l-2 border-[#059669] pl-3.5">
            <strong className="text-[var(--ink)] block mb-1">Hablar con quien decide</strong>
            Los negocios que no tienen identificado a quien decide la compra rara vez se cierran dentro del mes.
          </div>
        </div>
      </div>
    </div>
  );
};
