import { DOMAIN_CONFIG } from "@/lib/config/domain";

export interface PreviewSpecification {
  eligible: boolean;
  /** Number of preview pages to expose server-side, or null if ineligible or undecided. */
  previewPages: number | null;
  reason?: string;
}

/**
 * Scripts of 10 pages or fewer do not receive a public preview.
 */
export function isPreviewEligible(pageCount: number): boolean {
  if (!Number.isInteger(pageCount) || pageCount <= 0) {
    throw new RangeError("pageCount must be a positive integer.");
  }

  return pageCount > DOMAIN_CONFIG.previewMinPagesExclusive;
}

/**
 * Server-side helper describing how many pages may be included in a public preview.
 * Previews must always be computed server-side; never expose full script text without a purchase.
 */
export function getPreviewSpecification(
  pageCount: number,
): PreviewSpecification {
  if (!isPreviewEligible(pageCount)) {
    return {
      eligible: false,
      previewPages: null,
      reason: `Scripts of ${DOMAIN_CONFIG.previewMinPagesExclusive} pages or fewer do not include a preview.`,
    };
  }

  if (DOMAIN_CONFIG.previewPercentage === null) {
    return {
      eligible: true,
      previewPages: null,
      reason: "Preview percentage is not configured yet (open product decision).",
    };
  }

  return {
    eligible: true,
    previewPages: Math.max(
      1,
      Math.floor(pageCount * DOMAIN_CONFIG.previewPercentage),
    ),
  };
}
