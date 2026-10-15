import type { Deal, Stage, User, EmployeeCapacityMetrics } from '../types/schemas';

export interface ForecastSummary {
  totalPipeline: number;
  weightedForecast: number;
  commitForecast: number;
  bestCaseForecast: number;
  totalTeamQuota: number;
  coverageRatio: number;
  activeDealsCount: number;
  wonRevenue: number;
  stalledDealsCount: number;
}

/**
 * Calcula el pronóstico comercial y métricas de pipeline según reglas de negocio Mefisto.
 */
export function calculateForecastSummary(
  deals: Deal[],
  stages: Stage[],
  users: User[]
): ForecastSummary {
  const totalTeamQuota = users.reduce((sum, u) => sum + (u.quotaMonthly || 0), 0);

  const activeDeals = deals.filter((d) => !d.isClosedWon && !d.isClosedLost);
  const wonDeals = deals.filter((d) => d.isClosedWon);

  const totalPipeline = activeDeals.reduce((sum, d) => sum + d.value, 0);
  const weightedForecast = activeDeals.reduce((sum, d) => {
    const stage = stages.find((s) => s.id === d.stageId);
    const prob = stage ? stage.winProbability : 0.2;
    return sum + d.value * prob;
  }, 0);

  // Commit: negocios en etapa de Negociación (orden 4) + Ganados
  const negotiationStage = stages.find((s) => s.order === 4 || s.id === 'stg_negociacion_legales');
  const proposalStage = stages.find((s) => s.order === 3 || s.id === 'stg_propuesta_roi');

  const commitDeals = activeDeals.filter(
    (d) => negotiationStage && d.stageId === negotiationStage.id
  );
  const commitForecast =
    commitDeals.reduce((sum, d) => sum + d.value, 0) + wonDeals.reduce((s, d) => s + d.value, 0);

  // Mejor caso: negocios en Propuesta + Negociación + Ganados
  const bestCaseDeals = activeDeals.filter(
    (d) =>
      (proposalStage && d.stageId === proposalStage.id) ||
      (negotiationStage && d.stageId === negotiationStage.id)
  );
  const bestCaseForecast =
    bestCaseDeals.reduce((sum, d) => sum + d.value, 0) + wonDeals.reduce((s, d) => s + d.value, 0);

  const coverageRatio = totalTeamQuota > 0 ? totalPipeline / totalTeamQuota : 0;

  const stalledDealsCount = activeDeals.filter((d) => {
    const stage = stages.find((s) => s.id === d.stageId);
    return stage && stage.slaDays > 0 && d.daysInStage > stage.slaDays;
  }).length;

  return {
    totalPipeline,
    weightedForecast: Math.round(weightedForecast),
    commitForecast,
    bestCaseForecast,
    totalTeamQuota,
    coverageRatio: Number(coverageRatio.toFixed(2)),
    activeDealsCount: activeDeals.length,
    wonRevenue: wonDeals.reduce((s, d) => s + d.value, 0),
    stalledDealsCount,
  };
}

/**
 * Calcula las métricas individuales de capacidad y cumplimiento por vendedor.
 */
export function calculateEmployeeCapacityMetrics(
  users: User[],
  deals: Deal[],
  stages: Stage[]
): EmployeeCapacityMetrics[] {
  const salesUsers = users.filter((u) => u.role !== 'admin');

  return salesUsers.map((user) => {
    const userDeals = deals.filter((d) => d.assignedToId === user.id && !d.isClosedLost);
    const activeDeals = userDeals.filter((d) => !d.isClosedWon);
    const wonDeals = deals.filter((d) => d.assignedToId === user.id && d.isClosedWon);

    const totalPipelineValue = activeDeals.reduce((sum, d) => sum + d.value, 0);
    const weightedPipelineValue = activeDeals.reduce((sum, d) => {
      const stage = stages.find((s) => s.id === d.stageId);
      const prob = stage ? stage.winProbability : 0.2;
      return sum + d.value * prob;
    }, 0);

    const wonRevenue = wonDeals.reduce((sum, d) => sum + d.value, 0);
    const quotaAttainment = user.quotaMonthly > 0 ? (wonRevenue / user.quotaMonthly) * 100 : 0;
    const utilizationRate = user.maxActiveDeals > 0 ? (activeDeals.length / user.maxActiveDeals) * 100 : 0;

    let status: 'safe' | 'optimal' | 'warning' | 'overloaded' = 'safe';
    if (utilizationRate > 100) status = 'overloaded';
    else if (utilizationRate >= 80) status = 'warning';
    else if (utilizationRate >= 50) status = 'optimal';

    const stalledDealsCount = activeDeals.filter((d) => {
      const stage = stages.find((s) => s.id === d.stageId);
      return stage && stage.slaDays > 0 && d.daysInStage > stage.slaDays;
    }).length;

    const totalFinished = wonDeals.length + deals.filter((d) => d.assignedToId === user.id && d.isClosedLost).length;
    const winRate = totalFinished > 0 ? (wonDeals.length / totalFinished) * 100 : 55;

    return {
      user,
      activeDealsCount: activeDeals.length,
      totalPipelineValue,
      weightedPipelineValue,
      quotaAttainmentPercentage: Math.round(quotaAttainment),
      capacityUtilizationPercentage: Math.round(utilizationRate),
      status,
      averageWinRate: Math.round(winRate),
      stalledDealsCount,
    };
  });
}
