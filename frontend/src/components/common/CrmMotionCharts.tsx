import React, { useState } from 'react';
import { Deal, Stage, User } from '../../types/crm';
import { formatCurrency, formatPercentage, toUsdEquivalent } from '../../lib/utils';
import { pluralize } from '../../i18n/es-AR';
import { TrendingUp, PieChart, BarChart3, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';

// 1. Animated Funnel & Conversion Chart (Hoy & Ventas)
interface FunnelVelocityChartProps {
  stages: Stage[];
  deals: Deal[];
  exchangeRate: number;
  onSelectStage?: (stageId: string) => void;
}

export const FunnelVelocityChart: React.FC<FunnelVelocityChartProps> = ({
  stages,
  deals,
  exchangeRate,
  onSelectStage,
}) => {
  const [hoveredStageId, setHoveredStageId] = useState<string | null>(null);

  const stageMetrics = stages.map((stage) => {
    const stageDeals = deals.filter((d) => d.stageId === stage.id);
    const totalUsd = stageDeals.reduce(
      (acc, d) => acc + toUsdEquivalent(d.value, d.currency || 'USD', exchangeRate),
      0
    );
    const stalledCount = stageDeals.filter(
      (d) => !d.isClosedWon && !d.isClosedLost && stage.slaDays > 0 && d.daysInStage > stage.slaDays
    ).length;
    return {
      stage,
      count: stageDeals.length,
      totalUsd,
      stalledCount,
    };
  });

  const maxValue = Math.max(...stageMetrics.map((m) => m.totalUsd), 10000);

  return (
    <div className="bg-[var(--card)] border border-[var(--line)] rounded-lg p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--line)] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 size={16} className="text-[var(--blue)]" />
            <h3 className="text-sm font-semibold text-[var(--ink)]">
               Flujo del embudo comercial por etapa
            </h3>
          </div>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Volumen en USD equivalente, cantidad de negocios y alertas por tiempo en etapa.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium text-[var(--muted)]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[var(--blue)] inline-block" /> En curso
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#059669] inline-block" /> Ganado
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706] inline-block" /> Con demora
          </span>
        </div>
      </div>

      <div className="space-y-3 pt-1">
        {stageMetrics.map(({ stage, count, totalUsd, stalledCount }, idx) => {
          const isWon = stage.winProbability === 1.0;
          const isLost = stage.winProbability === 0.0;
          const ratio = Math.max(count > 0 ? 0.06 : 0.015, Math.min(1, totalUsd / maxValue));
          const isHovered = hoveredStageId === stage.id;

          const barColor = isWon
            ? 'bg-[#059669]'
            : isLost
            ? 'bg-[#991B1B]/70 dark:bg-[#FCA5A5]/60'
            : stalledCount > 0
            ? 'bg-[#D97706]'
            : 'bg-[var(--blue)]';

          return (
            <div
              key={stage.id}
              onMouseEnter={() => setHoveredStageId(stage.id)}
              onMouseLeave={() => setHoveredStageId(null)}
              onClick={() => onSelectStage?.(stage.id)}
              className={`group rounded-md p-2 -mx-2 transition-colors duration-150 ${
                onSelectStage ? 'cursor-pointer hover:bg-[var(--subtle)]/70' : ''
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-[var(--ink)] truncate">{stage.name}</span>
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--subtle)] text-[var(--muted)] font-medium">
                    {pluralize(count, 'negocio')}
                  </span>
                  {stalledCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded badge-amber font-semibold">
                      <AlertTriangle size={10} />
                      {stalledCount} frenado{stalledCount > 1 ? 's' : ''}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[11px] text-[var(--muted)]">
                    Chance: <strong className="text-[var(--ink)]">{formatPercentage(stage.winProbability)}</strong>
                  </span>
                  <span className="font-display font-bold text-sm text-[var(--ink)] w-24 text-right">
                    {formatCurrency(Math.round(totalUsd), 'USD')}
                  </span>
                </div>
              </div>

              {/* Animated Horizontal Bar using transform: scaleX */}
              <div className="w-full h-3 bg-[var(--subtle)] rounded-sm overflow-hidden relative">
                <div
                  className={`h-full rounded-sm animate-chart-bar-x transition-transform duration-300 ${barColor}`}
                  style={{
                    width: `${Math.round(ratio * 100)}%`,
                    animationDelay: `${idx * 65}ms`,
                    transform: isHovered ? 'scaleY(1.12)' : undefined,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 2. Animated Radial Goal Gauge & Trend Sparkline (Hoy & Capacidad)
interface GoalRadialChartProps {
  quota: number;
  wonRevenue: number;
  weightedForecast: number;
  commitForecast: number;
}

export const GoalRadialChart: React.FC<GoalRadialChartProps> = ({
  quota,
  wonRevenue,
  weightedForecast,
  commitForecast,
}) => {
  const safeQuota = Math.max(quota, 1);
  const wonPct = Math.min(100, Math.round((wonRevenue / safeQuota) * 100));
  const commitPct = Math.min(100, Math.round(((wonRevenue + commitForecast) / safeQuota) * 100));
  const projectedPct = Math.min(100, Math.round(((wonRevenue + weightedForecast) / safeQuota) * 100));
  const remainingAmount = Math.max(0, quota - wonRevenue);

  // Wide SVG semi-circle gauge parameters (360x200 viewBox, radius 142)
  const radius = 142;
  const circumference = Math.PI * radius; // ~446.1
  const wonStroke = (wonPct / 100) * circumference;
  const projectedStroke = (projectedPct / 100) * circumference;

  return (
    <div className="bg-[var(--card)] border border-[var(--line)] rounded-lg p-5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-[#065F46] dark:text-[#6EE7B7]" />
            <h3 className="text-sm font-semibold text-[var(--ink)]">
              Termómetro de objetivo mensual
            </h3>
          </div>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Avance de ventas cerradas + proyección ponderada del equipo.
          </p>
        </div>
        <span className="text-xs px-2.5 py-1 rounded badge-emerald font-semibold tabular-nums">
          Proyección: {projectedPct}%
        </span>
      </div>

      {/* Main Gauge Centered & Prominent */}
      <div className="flex flex-col items-center justify-center py-4 flex-1">
        <div className="relative flex flex-col items-center justify-center w-full max-w-[360px]">
          <svg
            width="360"
            height="196"
            viewBox="0 0 360 196"
            role="img"
            aria-label={`Avance de objetivo mensual: ${wonPct}% cerrado y ${projectedPct}% proyectado`}
            className="overflow-visible w-full max-w-[340px] h-auto"
          >
            {/* Tick Marks along outer arc */}
            <path
              d="M 38 172 A 142 142 0 0 1 322 172"
              fill="none"
              stroke="var(--line)"
              strokeWidth="28"
              strokeDasharray="2.5 14"
              opacity="0.45"
            />
            {/* Background Track */}
            <path
              d="M 38 172 A 142 142 0 0 1 322 172"
              fill="none"
              stroke="var(--subtle)"
              strokeWidth="24"
              strokeLinecap="round"
            />
            {/* Projected Weighted Arc */}
            <path
              d="M 38 172 A 142 142 0 0 1 322 172"
              fill="none"
              stroke="var(--blue)"
              strokeOpacity="0.35"
              strokeWidth="24"
              strokeLinecap="round"
              strokeDasharray={`${projectedStroke} ${circumference}`}
              className="animate-stroke-draw"
              style={{ '--dash-len': `${circumference}` } as React.CSSProperties}
            />
            {/* Won Revenue Arc */}
            <path
              d="M 38 172 A 142 142 0 0 1 322 172"
              fill="none"
              stroke="#059669"
              strokeWidth="24"
              strokeLinecap="round"
              strokeDasharray={`${wonStroke} ${circumference}`}
              className="animate-stroke-draw"
              style={{ '--dash-len': `${circumference}`, animationDelay: '140ms' } as React.CSSProperties}
            />
          </svg>

          <div className="-mt-20 text-center tabular-nums">
            <span className="font-display text-5xl sm:text-6xl font-bold text-[var(--ink)] block leading-none">
              {wonPct}%
            </span>
            <span className="text-xs text-[var(--muted)] font-semibold mt-1.5 block">
              Cerrado real del mes ({formatCurrency(wonRevenue)})
            </span>
          </div>

          <div className="flex items-center justify-between w-full px-5 mt-3 text-xs text-[var(--muted)] font-semibold tabular-nums">
            <span>0%</span>
            <span>50%</span>
            <span className="text-[var(--blue)]">Meta 100%</span>
          </div>
        </div>

        {/* 3-Column KPI Breakdown Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full mt-5 text-xs tabular-nums">
          <div className="p-3 rounded-md bg-[var(--paper)] border border-[var(--line)] flex flex-col justify-between">
            <span className="flex items-center gap-1.5 text-[var(--muted)] font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-[#059669] shrink-0" />
              <span>Ventas ganadas</span>
            </span>
            <strong className="font-display text-lg text-[var(--ink)] mt-1">
              {formatCurrency(wonRevenue)}
            </strong>
          </div>

          <div className="p-3 rounded-md bg-[var(--paper)] border border-[var(--line)] flex flex-col justify-between">
            <span className="flex items-center gap-1.5 text-[var(--muted)] font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--blue)] shrink-0" />
              <span>Casi cerrado (80%+)</span>
            </span>
            <strong className="font-display text-lg text-[var(--blue)] mt-1">
              {formatCurrency(commitForecast)}
            </strong>
          </div>

          <div className="p-3 rounded-md bg-[var(--paper)] border border-[var(--line)] flex flex-col justify-between">
            <span className="flex items-center gap-1.5 text-[var(--muted)] font-medium">
              <Sparkles size={12} className="text-[var(--blue)] shrink-0" />
              <span>Objetivo del mes</span>
            </span>
            <strong className="font-display text-lg text-[var(--ink)] mt-1">
              {formatCurrency(quota)}
            </strong>
          </div>
        </div>
      </div>

      {/* Bottom Full-Width Multi-Stage Thermometer Bar */}
      <div className="pt-3.5 border-t border-[var(--line)] space-y-2 tabular-nums">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--muted)] font-medium">
            Cobertura proyectada (Cerrado + Embudo ponderado)
          </span>
          <span className="font-semibold text-[var(--ink)]">
            {remainingAmount > 0
              ? `Faltan ${formatCurrency(remainingAmount)} para el 100%`
              : '¡Objetivo mensual superado!'}
          </span>
        </div>

        <div className="w-full h-3.5 bg-[var(--subtle)] rounded-sm overflow-hidden flex relative">
          <div
            className="h-full bg-[#059669] animate-chart-bar-x"
            style={{ width: `${wonPct}%` }}
            title={`Cerrado: ${wonPct}%`}
          />
          <div
            className="h-full bg-[var(--blue)]/55 animate-chart-bar-x"
            style={{
              width: `${Math.max(0, projectedPct - wonPct)}%`,
              animationDelay: '180ms',
            }}
            title={`Ponderado adicional: ${Math.max(0, projectedPct - wonPct)}%`}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
          <span>Cerrado: {wonPct}%</span>
          <span>Con casi cerrados: {commitPct}%</span>
          <span className="text-[var(--blue)] font-semibold">Total proyectado: {projectedPct}%</span>
        </div>
      </div>
    </div>
  );
};

// 3. Loss Reasons & Rep Performance Analytics Chart (Gerencia / Capacidad)
interface LossReasonAnalyticsProps {
  deals: Deal[];
  users: User[];
  exchangeRate: number;
}

const LOSS_CATEGORIES = [
  { key: 'precio', label: 'Precio / Presupuesto', match: ['precio', 'presupuesto', 'caro', 'costo', 'tarifa'], color: '#E11D48' },
  { key: 'competidor', label: 'Eligió a un competidor', match: ['competidor', 'competencia', 'otro proveedor'], color: '#D97706' },
  { key: 'timing', label: 'Postergado / Sin urgencia', match: ['posterg', 'tiempo', 'después', 'año que viene', 'frenado'], color: '#2563EB' },
  { key: 'otro', label: 'Alcance técnico / Otro', match: [], color: '#64748B' },
];

export const LossReasonAnalyticsChart: React.FC<LossReasonAnalyticsProps> = ({
  deals,
  exchangeRate,
}) => {
  const lostDeals = deals.filter((d) => d.isClosedLost);
  const wonDeals = deals.filter((d) => d.isClosedWon);

  const categorized = LOSS_CATEGORIES.map((cat) => {
    const matching = lostDeals.filter((d) => {
      const reason = (d.lossReason || '').toLowerCase();
      if (cat.key === 'otro') {
        return !LOSS_CATEGORIES.slice(0, 3).some((c) => c.match.some((m) => reason.includes(m)));
      }
      return cat.match.some((m) => reason.includes(m));
    });

    const lostUsd = matching.reduce(
      (acc, d) => acc + toUsdEquivalent(d.value, d.currency || 'USD', exchangeRate),
      0
    );

    return {
      ...cat,
      count: matching.length,
      lostUsd,
      deals: matching,
    };
  });

  const totalLostCount = Math.max(lostDeals.length, 1);
  const totalClosed = wonDeals.length + lostDeals.length;
  const winRatePct = totalClosed > 0 ? Math.round((wonDeals.length / totalClosed) * 100) : 0;

  return (
    <div className="bg-[var(--card)] border border-[var(--line)] rounded-lg p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--line)] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <PieChart size={16} className="text-rose-600 dark:text-rose-400" />
            <h3 className="text-sm font-semibold text-[var(--ink)]">
              Análisis de negocios perdidos y tasa de cierre
            </h3>
          </div>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Motivos por los que se escapan las ventas para ajustar precios o propuestas.
          </p>
        </div>

        <div className="flex items-center gap-2 tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded badge-emerald font-semibold">
            <CheckCircle2 size={13} />
            Efectividad de cierre: {winRatePct}% ({wonDeals.length}G / {lostDeals.length}P)
          </span>
        </div>
      </div>

      {lostDeals.length === 0 ? (
        <div className="p-6 text-center text-xs text-[var(--muted)] border border-dashed border-[var(--line)] rounded-md">
          No hay negocios marcados como perdidos todavía en esta empresa.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1 items-center">
          {/* Category Breakdown Bars */}
          <div className="space-y-3">
            {categorized.map((item, idx) => {
              const pct = Math.round((item.count / totalLostCount) * 100);
              return (
                <div key={item.key} className="space-y-1 tabular-nums">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--ink)] flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-xs inline-block"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.label}
                    </span>
                    <span className="text-[var(--muted)]">
                      <strong className="text-[var(--ink)]">{item.count}</strong> ({pct}%) ·{' '}
                      {formatCurrency(Math.round(item.lostUsd), 'USD')}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[var(--subtle)] rounded-sm overflow-hidden">
                    <div
                      className="h-full rounded-sm animate-chart-bar-x"
                      style={{
                        width: `${Math.max(pct, item.count > 0 ? 8 : 0)}%`,
                        backgroundColor: item.color,
                        animationDelay: `${idx * 80}ms`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recent Lost Deals Detail List */}
          <div className="bg-[var(--paper)] border border-[var(--line)] rounded-md p-3.5 space-y-2.5">
            <span className="text-xs font-semibold text-[var(--ink)] block">
              Últimos negocios perdidos y motivo registrado:
            </span>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {lostDeals.map((d) => (
                <div
                  key={d.id}
                  className="p-2.5 rounded bg-[var(--card)] border border-[var(--line)] text-xs flex items-start justify-between gap-2 tabular-nums"
                >
                  <div>
                    <div className="font-semibold text-[var(--ink)]">{d.title}</div>
                    <div className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">
                      Motivo: {d.lossReason || 'Sin especificar'}
                    </div>
                  </div>
                  <span className="font-display font-bold text-[var(--ink)] shrink-0">
                    {formatCurrency(d.value, d.currency || 'USD')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
