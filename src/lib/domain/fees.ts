import { DOMAIN_CONFIG } from "@/lib/config/domain";

export interface OptionPricingInput {
  /** Option price in integer cents (must be positive). */
  priceCents: number;
  /** Buyer-paid Stripe processing fee in integer cents (non-negative). */
  processingFeeCents: number;
}

export interface OptionPricingBreakdown {
  priceCents: number;
  platformFeeCents: number;
  processingFeeCents: number;
  buyerTotalCents: number;
  writerPayoutCents: number;
}

/**
 * Calculates the 5% uncapped platform fee in integer cents from the option price.
 */
export function calculatePlatformFeeCents(priceCents: number): number {
  if (!Number.isInteger(priceCents) || priceCents <= 0) {
    throw new RangeError("priceCents must be a positive integer.");
  }

  return Math.round(priceCents * DOMAIN_CONFIG.platformFeeRate);
}

/**
 * Computes the complete option pricing breakdown.
 * Platform takes 5% of option price; buyer pays Stripe processing fees as a separate line item.
 */
export function calculateOptionPricing(
  input: OptionPricingInput,
): OptionPricingBreakdown {
  const { priceCents, processingFeeCents } = input;

  if (!Number.isInteger(processingFeeCents) || processingFeeCents < 0) {
    throw new RangeError("processingFeeCents must be a non-negative integer.");
  }

  const platformFeeCents = calculatePlatformFeeCents(priceCents);

  return {
    priceCents,
    platformFeeCents,
    processingFeeCents,
    buyerTotalCents: priceCents + processingFeeCents,
    writerPayoutCents: priceCents - platformFeeCents,
  };
}
