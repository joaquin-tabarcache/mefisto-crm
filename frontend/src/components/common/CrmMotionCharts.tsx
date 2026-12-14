import React, { useEffect, useState } from 'react';
import { Deal, Stage, User } from '../../types/crm';
import { formatCurrency, formatPercentage, toUsdEquivalent } from '../../lib/utils';
import { useAnimatedNumber } from '../../hooks/useAnimatedNumber';
import { TrendingUp, PieChart, BarChart3, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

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
    <div className="bg-[var(--card)] border border-[var(--line)] rounded-md p-4 flex flex-col justify-between h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 size={15} className="text-[var(--blue)] shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--ink)]">
              Embudo comercial por etapa
            </h3>
          </div>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Volumen en USD equivalente y alertas por demora.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium text-[var(--muted)] shrink-0">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-[var(--blue)] inline-block" aria-hidden="true" /> En curso
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-[#059669] inline-block" aria-hidden="true" /> Ganado
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-[#D97706] inline-block" aria-hidden="true" /> Demorado
          </span>
        </div>
      </div>

      <div className="space-y-1.5 pt-3 flex-1 flex flex-col justify-center">
        {stageMetrics.map(({ stage, count, totalUsd, stalledCount }, idx) => {
          const isWon = stage.winProbability === 1.0;
          const isLost = stage.winProbability === 0.0;
          const ratio = Math.max(count > 0 ? 0.06 : 0.015, Math.min(1, totalUsd / maxValue));
          const isHovered = hoveredStageId === stage.id;
          const isDimmed = hoveredStageId !== null && !isHovered;

          const barColor = isWon
            ? 'bg-[#059669]'
            : isLost
            ? 'bg-[#991B1B]/75 dark:bg-[#FCA5A5]/65'
            : stalledCount > 0
            ? 'bg-[#D97706]'
            : 'bg-[var(--blue)]';

          const rowContent = (
            <>
              <div className="flex items-center justify-between text-xs mb-1 tabular-nums gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-semibold text-[var(--ink)] truncate">{stage.name}</span>
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--subtle)] text-[var(--muted)] font-medium leading-none shrink-0">
                    {count}
                  </span>
                  {stalledCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded badge-amber font-semibold leading-none shrink-0">
                      <AlertTriangle size={10} aria-hidden="true" />
                      {stalledCount}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-[11px] text-[var(--muted)] hidden sm:inline">
                    {formatPercentage(stage.winProbability)}
                  </span>
                  <span className="font-display font-bold text-sm text-[var(--ink)] w-22 text-right">
                    {formatCurrency(Math.round(totalUsd), 'USD')}
                  </span>
                </div>
              </div>

              <div className="w-full h-2.5 bg-[var(--subtle)] rounded-xs overflow-hidden relative">
                <div
                  className={`h-full rounded-xs animate-chart-bar-x transition-transform duration-150 ${barColor}`}
                  style={{
                    width: `${Math.round(ratio * 100)}%`,
                    animationDelay: `${idx * 45}ms`,
                    transform: isHovered ? 'scaleY(1.18)' : undefined,
                  }}
                />
              </div>
            </>
          );

          const sharedClass = `w-full text-left rounded-md px-2 py-1.5 transition-[background-color,opacity] duration-150 ${
            isHovered ? 'bg-[var(--subtle)]/75' : ''
          } ${isDimmed ? 'opacity-65' : 'opacity-100'}`;

          if (onSelectStage) {
            return (
              <button
                key={stage.id}
                type="button"
                onMouseEnter={() => setHoveredStageId(stage.id)}
                onMouseLeave={() => setHoveredStageId(null)}
                onFocus={() => setHoveredStageId(stage.id)}
                onBlur={() => setHoveredStageId(null)}
                onClick={() => onSelectStage(stage.id)}
                className={`${sharedClass} cursor-pointer`}
              >
                {rowContent}
              </button>
            );
          }

          return (
            <div
              key={stage.id}
              onMouseEnter={() => setHoveredStageId(stage.id)}
              onMouseLeave={() => setHoveredStageId(null)}
              className={sharedClass}
            >
              {rowContent}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 2. Animated Dual-Track Editorial Goal Gauge (Hoy & Capacidad)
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
  const [svgReady, setSvgReady] = useState<boolean>(() => prefersReducedMotion());

  useEffect(() => {
    if (svgReady) return;
    const frame = requestAnimationFrame(() => setSvgReady(true));
    return () => cancelAnimationFrame(frame);
  }, [svgReady]);

  const safeQuota = Math.max(quota, 1);
  const wonPct = Math.min(100, Math.round((wonRevenue / safeQuota) * 100));
  const commitPct = Math.min(100, Math.round(((wonRevenue + commitForecast) / safeQuota) * 100));
  const projectedPct = Math.min(100, Math.round(((wonRevenue + weightedForecast) / safeQuota) * 100));
  const remainingAmount = Math.max(0, quota - wonRevenue);

  const animatedWonPct = useAnimatedNumber(wonPct, { duration: 420 });
  const animatedWonRev = useAnimatedNumber(Math.round(wonRevenue), { duration: 420 });
  const animatedCommit = useAnimatedNumber(Math.round(commitForecast), { duration: 420 });
  const animatedQuota = useAnimatedNumber(Math.round(quota), { duration: 420 });

  // Dual-track precision geometry (viewBox 320x168):
  // Inner bar (r=118): solid emerald won revenue over crisp --subtle track
  // Outer hairline (r=134): solid cobalt projected arc over crisp --line track (zero muddy lavender!)
  const innerRadius = 118;
  const innerCirc = Math.PI * innerRadius;
  const wonArc = (wonPct / 100) * innerCirc;
  const wonOffset = svgReady ? innerCirc - wonArc : innerCirc;

  const outerRadius = 134;
  const outerCirc = Math.PI * outerRadius;
  const projectedArc = (projectedPct / 100) * outerCirc;
  const projectedOffset = svgReady ? outerCirc - projectedArc : outerCirc;

  return (
    <div className="bg-[var(--card)] border border-[var(--line)] rounded-md p-4 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp size={15} className="text-[#065F46] dark:text-[#6EE7B7] shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--ink)]">
              Termómetro de objetivo mensual
            </h3>
          </div>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Ventas cerradas y proyección ponderada del equipo.
          </p>
        </div>
        <span className="text-xs px-2 py-0.5 rounded badge-emerald font-semibold tabular-nums shrink-0">
          Proyección: {projectedPct}%
        </span>
      </div>

      {/* Main Dual-Track Gauge */}
      <div className="flex flex-col items-center justify-center py-2 flex-1">
        <div className="relative flex flex-col items-center justify-center w-full max-w-[280px]">
          <svg
            width="320"
            height="168"
            viewBox="0 0 320 168"
            role="img"
            aria-label={`Avance de objetivo mensual: ${wonPct}% cerrado y ${projectedPct}% proyectado`}
            className="overflow-visible w-full max-w-[260px] h-auto"
          >
            {/* Outer Precision Track (--line) */}
            <path
              d="M 26 150 A 134 134 0 0 1 294 150"
              fill="none"
              stroke="var(--line)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Outer Projected Cobalt Arc */}
            <path
              d="M 26 150 A 134 134 0 0 1 294 150"
              fill="none"
              stroke="var(--blue)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={outerCirc}
              strokeDashoffset={projectedOffset}
              style={{
                transition: 'stroke-dashoffset 560ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />

            {/* Inner Main Track (--subtle) */}
            <path
              d="M 42 150 A 118 118 0 0 1 278 150"
              fill="none"
              stroke="var(--subtle)"
              strokeWidth="16"
              strokeLinecap="round"
            />
            {/* Inner Won Revenue Arc (Emerald) */}
            <path
              d="M 42 150 A 118 118 0 0 1 278 150"
              fill="none"
              stroke="#059669"
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray={innerCirc}
              strokeDashoffset={wonOffset}
              style={{
                transition: 'stroke-dashoffset 520ms cubic-bezier(0.22, 1, 0.36, 1) 60ms',
              }}
            />
          </svg>

          <div className="-mt-16 text-center tabular-nums">
            <span className="font-display text-4xl sm:text-[42px] font-bold text-[var(--ink)] block leading-none">
              {animatedWonPct}%
            </span>
            <span className="text-xs text-[var(--muted)] font-medium mt-1 block">
              Cerrado real ({formatCurrency(animatedWonRev)})
            </span>
          </div>

          <div className="flex items-center justify-between w-full px-3 mt-1.5 text-[11px] text-[var(--muted)] font-medium tabular-nums">
            <span>0%</span>
            <span>50%</span>
            <span className="text-[var(--blue)] font-semibold">Meta 100%</span>
          </div>
        </div>

        {/* 3-Column KPI Breakdown Row */}
        <div className="grid grid-cols-3 gap-2 w-full mt-3 text-xs tabular-nums">
          <div className="p-2.5 rounded-md bg-[var(--paper)] border border-[var(--line)]">
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--muted)] font-medium">
              <span className="w-2 h-2 rounded-full bg-[#059669] shrink-0" aria-hidden="true" />
              <span className="truncate">Ganadas</span>
            </span>
            <strong className="font-display text-base text-[var(--ink)] mt-0.5 block">
              {formatCurrency(animatedWonRev)}
            </strong>
          </div>

          <div className="p-2.5 rounded-md bg-[var(--paper)] border border-[var(--line)]">
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--muted)] font-medium">
              <span className="w-2 h-2 rounded-full bg-[var(--blue)] shrink-0" aria-hidden="true" />
              <span className="truncate">Casi cerrado</span>
            </span>
            <strong className="font-display text-base text-[var(--blue)] mt-0.5 block">
              {formatCurrency(animatedCommit)}
            </strong>
          </div>

          <div className="p-2.5 rounded-md bg-[var(--paper)] border border-[var(--line)]">
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--muted)] font-medium">
              <Sparkles size={11} className="text-[var(--blue)] shrink-0" aria-hidden="true" />
              <span className="truncate">Objetivo</span>
            </span>
            <strong className="font-display text-base text-[var(--ink)] mt-0.5 block">
              {formatCurrency(animatedQuota)}
            </strong>
          </div>
        </div>
      </div>

      {/* Compact Bottom Thermometer Bar */}
      <div className="pt-2.5 border-t border-[var(--line)] space-y-1.5 tabular-nums">
        <div className="flex items-center justify-between text-xs gap-2">
          <span className="text-[var(--muted)] font-medium truncate">
            Cerrado + embudo ponderado
          </span>
          <span className="font-semibold text-[var(--ink)] shrink-0">
            {remainingAmount > 0
              ? `Faltan ${formatCurrency(remainingAmount)}`
              : '¡Objetivo superado!'}
          </span>
        </div>

        <div className="w-full h-2 bg-[var(--subtle)] rounded-xs overflow-hidden flex relative">
          <div
            className="h-full bg-[#059669] animate-chart-bar-x"
            style={{ width: `${wonPct}%` }}
            title={`Cerrado: ${wonPct}%`}
          />
          <div
            className="h-full bg-[var(--blue)] border-l border-[var(--card)] animate-chart-bar-x"
            style={{
              width: `${Math.max(0, projectedPct - wonPct)}%`,
              animationDelay: '140ms',
            }}
            title={`Ponderado adicional: ${Math.max(0, projectedPct - wonPct)}%`}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
          <span>Cerrado: {wonPct}%</span>
          <span>Casi cerrado: {commitPct}%</span>
          <span className="text-[var(--blue)] font-semibold">Proyectado: {projectedPct}%</span>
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
  { key: 'timing', label: 'Postergado / Sin urgencia', match: ['posterg', 'tiempo', 'después', 'año que viene', 'frenado'], color: '#1D2CE0' },
  { key: 'otro', label: 'Alcance técnico / Otro', match: [], color: '#64748B' },
];

export const LossReasonAnalyticsChart: React.FC<LossReasonAnalyticsProps> = ({
  deals,
  exchangeRate,
}) => {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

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
  const animatedWinRate = useAnimatedNumber(winRatePct, { duration: 380 });

  return (
    <div className="bg-[var(--card)] border border-[var(--line)] rounded-md p-4 space-y-4 h-full flex flex-col justify-between">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
        <div>
          <div className="flex items-center gap-2">
            <PieChart size={15} className="text-[#991B1B] dark:text-[#FCA5A5] shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--ink)]">
              Negocios perdidos y tasa de cierre
            </h3>
          </div>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Motivos de pérdida para ajustar precios o propuestas.
          </p>
        </div>

        <div className="flex items-center gap-2 tabular-nums shrink-0">
          <span className="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded badge-emerald font-semibold">
            <CheckCircle2 size={12} aria-hidden="true" />
            Cierre: {animatedWinRate}% ({wonDeals.length}G / {lostDeals.length}P)
          </span>
        </div>
      </div>

      {lostDeals.length === 0 ? (
        <div className="p-6 text-center text-xs text-[var(--muted)] border border-dashed border-[var(--line)] rounded-md">
          No hay negocios marcados como perdidos todavía en esta empresa.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1 items-center flex-1">
          {/* Category Breakdown Bars */}
          <div className="space-y-2.5">
            {categorized.map((item, idx) => {
              const pct = Math.round((item.count / totalLostCount) * 100);
              const isHovered = hoveredKey === item.key;
              const isDimmed = hoveredKey !== null && !isHovered;
              return (
                <div
                  key={item.key}
                  onMouseEnter={() => setHoveredKey(item.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  className={`space-y-1 tabular-nums p-1.5 -mx-1.5 rounded-md transition-[background-color,opacity] duration-150 ${
                    isHovered ? 'bg-[var(--subtle)]/70' : ''
                  } ${isDimmed ? 'opacity-65' : 'opacity-100'}`}
                >
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-medium text-[var(--ink)] flex items-center gap-2 truncate">
                      <span
                        className="w-2 h-2 rounded-xs inline-block shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="text-[var(--muted)] shrink-0">
                      <strong className="text-[var(--ink)]">{item.count}</strong> ({pct}%) ·{' '}
                      {formatCurrency(Math.round(item.lostUsd), 'USD')}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[var(--subtle)] rounded-xs overflow-hidden">
                    <div
                      className="h-full rounded-xs animate-chart-bar-x"
                      style={{
                        width: `${Math.max(pct, item.count > 0 ? 8 : 0)}%`,
                        backgroundColor: item.color,
                        animationDelay: `${idx * 65}ms`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recent Lost Deals Detail List */}
          <div className="bg-[var(--paper)] border border-[var(--line)] rounded-md p-3 space-y-2">
            <span className="text-xs font-semibold text-[var(--ink)] block">
              Últimos negocios perdidos:
            </span>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {lostDeals.map((d) => (
                <div
                  key={d.id}
                  className="p-2 rounded bg-[var(--card)] border border-[var(--line)] text-xs flex items-start justify-between gap-2 tabular-nums"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--ink)] truncate">{d.title}</div>
                    <div className="text-[11px] text-[#991B1B] dark:text-[#FCA5A5] mt-0.5 truncate">
                      {d.lossReason || 'Sin especificar'}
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
