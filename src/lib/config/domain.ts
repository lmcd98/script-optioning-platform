/**
 * Neutral working brand configuration.
 * Keep references centralized here so renaming the product is trivial.
 *
 * TODO: Open decision — replace with the final brand name once decided.
 */
export const APP_CONFIG = {
  workingName: "script-optioning-platform",
  displayName: "Script Optioning Platform",
} as const;

/**
 * Core marketplace business rules.
 * All domain calculations MUST read from this config instead of hardcoding values.
 */
export const DOMAIN_CONFIG = {
  /** Platform fee rate: 5% of option price, percentage only, no cap. */
  platformFeeRate: 0.05,

  /** Exclusive option term length in months. Expired scripts are never auto-relisted. */
  optionTermMonths: 12,
  autoRelistOnExpiry: false,

  /** Scripts must strictly exceed 10 pages to be eligible for a public preview. */
  previewMinPagesExclusive: 10,

  /**
   * Percentage of pages shown in public previews for scripts > 10 pages (e.g. 0.15 for 15%).
   * TODO: Open decision — set preview percentage once finalized. Must stay null until decided.
   */
  previewPercentage: null as number | null,
} as const;
