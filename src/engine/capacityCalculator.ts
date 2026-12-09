import { AreaUnit, VenueCapacityInfo } from '../types/planner';

const SQM_TO_SQFT = 10.7639;
const SQFT_PER_SEATED_GUEST = 13; // ~12-15 sq. ft. per seated guest
const SQFT_PER_STANDING_GUEST = 9; // ~8-10 sq. ft. per standing guest

export function toSqFt(area: number, unit: AreaUnit): number {
  const safe = Math.max(50, Number(area) || 0);
  return unit === 'sqm' ? Math.round(safe * SQM_TO_SQFT) : Math.round(safe);
}

export function calculateVenueCapacity(
  venueArea: number,
  areaUnit: AreaUnit,
  guests: number
): VenueCapacityInfo {
  const areaSqFt = toSqFt(venueArea, areaUnit);
  const seatedCapacity = Math.max(1, Math.floor(areaSqFt / SQFT_PER_SEATED_GUEST));
  const standingCapacity = Math.max(1, Math.floor(areaSqFt / SQFT_PER_STANDING_GUEST));
  const safeGuests = Math.max(1, Math.round(guests));

  return {
    areaSqFt,
    seatedCapacity,
    standingCapacity,
    isOverSeated: safeGuests > seatedCapacity,
    isOverStanding: safeGuests > standingCapacity,
    excessOverStanding: Math.max(0, safeGuests - standingCapacity),
  };
}
