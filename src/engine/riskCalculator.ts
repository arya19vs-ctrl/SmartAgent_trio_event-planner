import {
  EventInput,
  EventPlan,
  VenueCapacityInfo,
  WeatherReport,
} from '../types/planner';

export interface FactorRiskBreakdown {
  baseComplexity: number;
  budgetPerGuestRisk: number;
  overcrowdingRisk: number;
  weatherRisk: number;
  tightScheduleRisk: number;
}

function parseMinutes(hhmm: string | undefined, fallback: number): number {
  if (!hhmm || !hhmm.includes(':')) return fallback;
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function isScheduleTooTight(input: EventInput): {
  isTight: boolean;
  durationMinutes: number;
  recommendedMinutes: number;
} {
  const startM = parseMinutes(input.startTime, 10 * 60);
  const endM = parseMinutes(input.endTime, 16 * 60);
  const durationMinutes = Math.max(15, endM - startM);
  const recommendedMinutes = input.guests >= 150 ? 180 : input.guests >= 60 ? 120 : 90;
  return {
    isTight: durationMinutes < recommendedMinutes,
    durationMinutes,
    recommendedMinutes,
  };
}

export function computeRawFactorRisks(
  input: EventInput,
  weather: WeatherReport,
  capacity: VenueCapacityInfo
): FactorRiskBreakdown {
  const guests = Math.max(1, input.guests);
  const baseComplexity = guests < 50 ? 5 : guests < 200 ? 10 : 15;

  const inrBudget = input.currency === 'USD' ? input.budget * 84 : input.budget;
  const perGuestInr = inrBudget / guests;
  const budgetPerGuestRisk = perGuestInr < 250 ? 25 : perGuestInr <= 500 ? 12 : 0;

  const overcrowdingRisk = capacity.isOverStanding
    ? 30
    : capacity.isOverSeated
    ? 15
    : 0;

  const isSevereWeather =
    weather.condition === 'rainy' ||
    weather.condition === 'hot' ||
    weather.temperatureC > 34;
  const weatherRisk = isSevereWeather ? 15 : 0;

  const { isTight } = isScheduleTooTight(input);
  const tightScheduleRisk = isTight ? 16 : 0;

  return {
    baseComplexity,
    budgetPerGuestRisk,
    overcrowdingRisk,
    weatherRisk,
    tightScheduleRisk,
  };
}

export function getAuditDeltaForIssue(
  issueId: string,
  factors: FactorRiskBreakdown
): { unfixedPenalty: number; fixedResidual: number; ignoreDelta: number } {
  switch (issueId) {
    case 'audit-budget': {
      const unfixedPenalty = 22 + factors.budgetPerGuestRisk;
      const fixedResidual = Math.round(factors.budgetPerGuestRisk * 0.5);
      return {
        unfixedPenalty,
        fixedResidual,
        ignoreDelta: unfixedPenalty - fixedResidual,
      };
    }
    case 'audit-schedule': {
      const unfixedPenalty = 16 + factors.tightScheduleRisk;
      const fixedResidual = Math.round(factors.tightScheduleRisk * 0.4);
      return {
        unfixedPenalty,
        fixedResidual,
        ignoreDelta: unfixedPenalty - fixedResidual,
      };
    }
    case 'audit-logistics':
      return {
        unfixedPenalty: 10,
        fixedResidual: 0,
        ignoreDelta: 10,
      };
    case 'audit-capacity': {
      const unfixedPenalty = factors.overcrowdingRisk;
      const fixedResidual = Math.round(factors.overcrowdingRisk * 0.4);
      return {
        unfixedPenalty,
        fixedResidual,
        ignoreDelta: unfixedPenalty - fixedResidual,
      };
    }
    case 'audit-weather': {
      const unfixedPenalty = factors.weatherRisk;
      const fixedResidual = Math.round(factors.weatherRisk * 0.4);
      return {
        unfixedPenalty,
        fixedResidual,
        ignoreDelta: unfixedPenalty - fixedResidual,
      };
    }
    default:
      return {
        unfixedPenalty: 12,
        fixedResidual: 0,
        ignoreDelta: 12,
      };
  }
}

export function computeDynamicRiskScore(
  plan: EventPlan,
  visibleStage: number,
  isChaosFlashing: boolean
): number {
  const factors = computeRawFactorRisks(plan.input, plan.weather, plan.capacity);

  if (visibleStage <= 1) {
    return Math.min(
      95,
      factors.baseComplexity +
        18 +
        Math.round(factors.overcrowdingRisk * 0.4) +
        Math.round(factors.weatherRisk * 0.4)
    );
  }

  if (visibleStage === 2 || visibleStage === 3) {
    const allUnfixed = plan.warRoom.auditIssues.reduce(
      (sum, issue) => sum + getAuditDeltaForIssue(issue.id, factors).unfixedPenalty,
      0
    );
    return Math.min(98, factors.baseComplexity + allUnfixed);
  }

  let total = factors.baseComplexity;
  for (const issue of plan.warRoom.auditIssues) {
    const weights = getAuditDeltaForIssue(issue.id, factors);
    total +=
      issue.decision === 'ignore'
        ? weights.unfixedPenalty
        : weights.fixedResidual;
  }

  if (isChaosFlashing) {
    total += 32;
  } else if (plan.warRoom.chaosEvent) {
    total += 22;
  }

  return Math.max(2, Math.min(99, Math.round(total)));
}
