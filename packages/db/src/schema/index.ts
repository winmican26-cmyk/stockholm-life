import { sql } from "drizzle-orm";
import {
  check,
  customType,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const citext = customType<{ data: string }>({
  dataType() {
    return "citext";
  },
});

export const JOB_RUN_STATUSES = ["running", "succeeded", "failed"] as const;
export type JobRunStatus = (typeof JOB_RUN_STATUSES)[number];

export const ACCOUNT_STATUSES = ["active", "suspended", "deleted"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const ONBOARDING_STEP_VALUES = [
  "age_gate",
  "account",
  "character",
  "birth",
  "home",
  "world",
] as const;
export type OnboardingStepValue = (typeof ONBOARDING_STEP_VALUES)[number];

/**
 * Durable record of scheduled job executions. The unique (job_name, run_key)
 * pair makes every job idempotent across retries and restarts.
 */
export const jobRuns = pgTable(
  "job_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobName: text("job_name").notNull(),
    runKey: text("run_key").notNull(),
    status: text("status").notNull().default("running"),
    startedAt: timestamp("started_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true, mode: "date" }),
  },
  (table) => [
    uniqueIndex("job_runs_job_name_run_key_uq").on(table.jobName, table.runKey),
    index("job_runs_started_at_idx").on(table.startedAt),
    check("job_runs_status_chk", sql`${table.status} IN ('running', 'succeeded', 'failed')`),
  ],
);

/**
 * Anonymous-first accounts: username + password are required; email is
 * optional and only used for recovery. No date of birth or real name is stored;
 * age_gate_passed_at records the 18+ confirmation with the accepted policy version.
 */
export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    username: citext("username").notNull(),
    passwordHash: text("password_hash").notNull(),
    email: citext("email"),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true, mode: "date" }),
    ageGatePassedAt: timestamp("age_gate_passed_at", {
      withTimezone: true,
      mode: "date",
    }).notNull(),
    policyVersion: text("policy_version").notNull(),
    status: text("status").notNull().default("active"),
    onboardingStep: text("onboarding_step").notNull().default("character"),
    locale: text("locale").notNull().default("sv"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true, mode: "date" }),
  },
  (table) => [
    uniqueIndex("accounts_username_uq").on(table.username),
    index("accounts_email_idx").on(table.email),
    check("accounts_status_chk", sql`${table.status} IN ('active', 'suspended', 'deleted')`),
    check(
      "accounts_onboarding_step_chk",
      sql`${table.onboardingStep} IN ('age_gate', 'account', 'character', 'birth', 'home', 'world')`,
    ),
    check("accounts_locale_chk", sql`${table.locale} IN ('sv', 'en')`),
  ],
);

/**
 * Opaque session tokens are stored only as SHA-256 hashes. Expiry is sliding
 * (30 days) with a 90-day absolute cap enforced by the auth service.
 */
export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true, mode: "date" }),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_uq").on(table.tokenHash),
    index("sessions_account_id_idx").on(table.accountId),
    index("sessions_expires_at_idx").on(table.expiresAt),
  ],
);

/** Append-only audit trail for security-relevant account actions. */
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorAccountId: uuid("actor_account_id").references(() => accounts.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    before: jsonb("before").$type<unknown>(),
    after: jsonb("after").$type<unknown>(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_log_actor_idx").on(table.actorAccountId),
    index("audit_log_created_at_idx").on(table.createdAt),
  ],
);
