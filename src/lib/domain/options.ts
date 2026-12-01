import { DOMAIN_CONFIG } from "@/lib/config/domain";

/**
 * Computes the exclusive 12-month option end timestamp from a given start date.
 * Note: When an option expires, scripts are NEVER automatically relisted;
 * the writer must manually relist the script.
 */
export function calculateOptionTermEnd(startsAt: Date): Date {
  if (Number.isNaN(startsAt.getTime())) {
    throw new RangeError("startsAt must be a valid Date.");
  }

  const endsAt = new Date(startsAt.getTime());
  endsAt.setUTCMonth(endsAt.getUTCMonth() + DOMAIN_CONFIG.optionTermMonths);
  return endsAt;
}

/**
 * Returns true once the exclusive option term has reached or passed its end date.
 */
export function isOptionExpired(
  endsAt: Date,
  now: Date = new Date(),
): boolean {
  return now.getTime() >= endsAt.getTime();
}
