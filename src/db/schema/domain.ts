import { relations } from "drizzle-orm";
import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const organizationMemberRoleEnum = pgEnum("organization_member_role", [
  "owner",
  "admin",
  "member",
]);

export const scriptStatusEnum = pgEnum("script_status", [
  "draft",
  "published",
  "optioned",
  "archived",
]);

export const optionStatusEnum = pgEnum("option_status", [
  "active",
  "expired",
  "relisted",
]);

export const inviteCodes = pgTable(
  "invite_codes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    /** SHA-256 hex digest of the normalized invite code (never plaintext). */
    code: text("code").notNull().unique(),
    testerName: text("tester_name").notNull(),
    testerEmail: text("tester_email").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    redeemedByUserId: text("redeemed_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    redeemedAt: timestamp("redeemed_at", { withTimezone: true }),
  },
  (table) => [
    index("invite_codes_tester_email_idx").on(table.testerEmail),
    index("invite_codes_redeemed_by_user_id_idx").on(table.redeemedByUserId),
  ],
);

export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const organizationMembers = pgTable(
  "organization_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: organizationMemberRoleEnum("role").default("owner").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("organization_members_org_user_uidx").on(
      table.organizationId,
      table.userId,
    ),
    index("organization_members_user_id_idx").on(table.userId),
  ],
);

export const scripts = pgTable(
  "scripts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerOrganizationId: uuid("owner_organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    logline: text("logline").notNull(),
    synopsis: text("synopsis").notNull(),
    pageCount: integer("page_count").notNull(),
    copyrightRegistrationNumber: text("copyright_registration_number"),
    status: scriptStatusEnum("status").default("draft").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("scripts_owner_organization_id_idx").on(table.ownerOrganizationId),
    index("scripts_status_idx").on(table.status),
  ],
);

export const options = pgTable(
  "options",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    scriptId: uuid("script_id")
      .notNull()
      .references(() => scripts.id, { onDelete: "restrict" }),
    buyerUserId: text("buyer_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    priceCents: integer("price_cents").notNull(),
    platformFeeCents: integer("platform_fee_cents").notNull(),
    processingFeeCents: integer("processing_fee_cents").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: optionStatusEnum("status").default("active").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("options_script_id_idx").on(table.scriptId),
    index("options_buyer_user_id_idx").on(table.buyerUserId),
    index("options_status_idx").on(table.status),
  ],
);

export const organizationsRelations = relations(organizations, ({ many }) => ({
  members: many(organizationMembers),
  scripts: many(scripts),
}));

export const organizationMembersRelations = relations(
  organizationMembers,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [organizationMembers.organizationId],
      references: [organizations.id],
    }),
    user: one(user, {
      fields: [organizationMembers.userId],
      references: [user.id],
    }),
  }),
);

export const scriptsRelations = relations(scripts, ({ one, many }) => ({
  ownerOrganization: one(organizations, {
    fields: [scripts.ownerOrganizationId],
    references: [organizations.id],
  }),
  options: many(options),
}));

export const optionsRelations = relations(options, ({ one }) => ({
  script: one(scripts, {
    fields: [options.scriptId],
    references: [scripts.id],
  }),
  buyer: one(user, {
    fields: [options.buyerUserId],
    references: [user.id],
  }),
}));

export const inviteCodesRelations = relations(inviteCodes, ({ one }) => ({
  redeemedByUser: one(user, {
    fields: [inviteCodes.redeemedByUserId],
    references: [user.id],
  }),
}));
