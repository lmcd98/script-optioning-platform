import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import {
  inviteCodes,
  organizationMembers,
  organizations,
  user,
} from "@/db/schema";

export interface ValidInviteRecord {
  id: string;
  testerName: string;
  testerEmail: string;
}

export type InviteValidationResult =
  | { valid: true; invite: ValidInviteRecord }
  | { valid: false; reason: string };

/**
 * Normalizes an invite code before hashing so whitespace/casing differences
 * in user input resolve consistently.
 */
export function normalizeInviteCode(rawCode: string): string {
  return rawCode.trim().toUpperCase();
}

/**
 * Computes the SHA-256 hex digest stored in `invite_codes.code`.
 */
export function hashInviteCode(rawCode: string): string {
  return createHash("sha256")
    .update(normalizeInviteCode(rawCode))
    .digest("hex");
}

/**
 * Validates an invite code on the server prior to account creation.
 * Requires the invite to be unredeemed, unexpired, and bound to the submitted email.
 */
export async function validateInviteForEmail(
  rawCode: string,
  email: string,
): Promise<InviteValidationResult> {
  const codeHash = hashInviteCode(rawCode);
  const normalizedEmail = email.trim().toLowerCase();

  const [invite] = await db
    .select({
      id: inviteCodes.id,
      testerName: inviteCodes.testerName,
      testerEmail: inviteCodes.testerEmail,
      expiresAt: inviteCodes.expiresAt,
      redeemedByUserId: inviteCodes.redeemedByUserId,
    })
    .from(inviteCodes)
    .where(eq(inviteCodes.code, codeHash))
    .limit(1);

  if (!invite) {
    return { valid: false, reason: "Invalid or expired invite code." };
  }

  if (invite.redeemedByUserId !== null) {
    return { valid: false, reason: "This invite code has already been used." };
  }

  if (invite.expiresAt !== null && invite.expiresAt.getTime() <= Date.now()) {
    return { valid: false, reason: "Invalid or expired invite code." };
  }

  if (invite.testerEmail.trim().toLowerCase() !== normalizedEmail) {
    return {
      valid: false,
      reason: "This invite code does not match the provided email address.",
    };
  }

  return {
    valid: true,
    invite: {
      id: invite.id,
      testerName: invite.testerName,
      testerEmail: invite.testerEmail,
    },
  };
}

/**
 * Atomically marks an invite code as redeemed only if it is currently unredeemed
 * and unexpired. Returns true iff exactly one row was updated.
 */
export async function redeemInviteAtomically(
  inviteId: string,
  userId: string,
): Promise<boolean> {
  const now = new Date();
  const updated = await db
    .update(inviteCodes)
    .set({
      redeemedByUserId: userId,
      redeemedAt: now,
    })
    .where(
      and(
        eq(inviteCodes.id, inviteId),
        isNull(inviteCodes.redeemedByUserId),
        or(isNull(inviteCodes.expiresAt), gt(inviteCodes.expiresAt, now)),
      ),
    )
    .returning({ id: inviteCodes.id });

  return updated.length === 1;
}

/**
 * Rolls back invite redemption if a later signup step fails.
 */
export async function rollbackInviteRedemption(
  inviteId: string,
  userId: string,
): Promise<void> {
  await db
    .update(inviteCodes)
    .set({
      redeemedByUserId: null,
      redeemedAt: null,
    })
    .where(
      and(
        eq(inviteCodes.id, inviteId),
        eq(inviteCodes.redeemedByUserId, userId),
      ),
    );
}

function buildOrganizationSlug(displayName: string): string {
  const base = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = randomBytes(4).toString("hex");
  return `${base || "writer"}-${suffix}`;
}

/**
 * Creates a solo-member organization for a newly registered user so every user
 * belongs to an organization via `organization_members` from day one.
 */
export async function createPersonalOrganization(
  userId: string,
  displayName: string,
): Promise<string> {
  const orgName = displayName.trim() || "Personal Workspace";
  const slug = buildOrganizationSlug(orgName);

  const [createdOrg] = await db
    .insert(organizations)
    .values({
      name: orgName,
      slug,
    })
    .returning({ id: organizations.id });

  if (!createdOrg) {
    throw new Error("Failed to create personal organization.");
  }

  try {
    await db.insert(organizationMembers).values({
      organizationId: createdOrg.id,
      userId,
      role: "owner",
    });
  } catch (error) {
    await db.delete(organizations).where(eq(organizations.id, createdOrg.id));
    throw error;
  }

  return createdOrg.id;
}

/**
 * Removes a newly created user account during signup rollback.
 */
export async function deleteUserAccount(userId: string): Promise<void> {
  await db.delete(user).where(eq(user.id, userId));
}
