/**
 * Stripe Connect integration placeholder.
 *
 * TODO: Implement Stripe Connect in a future milestone:
 * - Writer Connect account onboarding and verification status sync
 * - PaymentIntent / Checkout Session creation that:
 *   1. Collects the option price + buyer-paid Stripe processing fee line item
 *   2. Deducts the platform fee (`DOMAIN_CONFIG.platformFeeRate`, 5% uncapped)
 *   3. Transfers net proceeds to the writer's connected Stripe account
 * - Webhook verification (`STRIPE_WEBHOOK_SECRET`) to record completed option purchases
 */

export interface CreateOptionCheckoutInput {
  scriptId: string;
  buyerUserId: string;
  priceCents: number;
}

export interface CreateOptionCheckoutResult {
  checkoutUrl: string;
  sessionId: string;
}

export async function createOptionCheckoutSession(
  _input: CreateOptionCheckoutInput,
): Promise<CreateOptionCheckoutResult> {
  void _input;
  throw new Error(
    "Stripe Connect is not implemented yet. See TODOs in src/lib/payments/stripe-connect.ts.",
  );
}
