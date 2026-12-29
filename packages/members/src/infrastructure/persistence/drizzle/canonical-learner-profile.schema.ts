import { sql } from 'drizzle-orm'
import { check, index, pgSchema, timestamp, unique, uuid, varchar } from 'drizzle-orm/pg-core'

/**
 * Fica num arquivo próprio (e não em `schema.ts`) para os esquemas das chaves que apontam para ele
 * (`creation-subject-generation`, `subject-domain-origin`, `creation-profile-origin`) não
 * importarem o `schema.ts` inteiro: esse ciclo deixava `schema.ts` ler `lessonCreationIntents`
 * antes da inicialização quando um arquivo começava por `lesson-creation-intent.schema.ts`.
 */
const members = pgSchema('members')

/** Canonical child classification and terminal identity fence; this projection grants no access. */
export const canonicalLearnerProfiles = members.table(
  'canonical_learner_profiles',
  {
    profileId: uuid('profile_id').primaryKey(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    originInstitutionId: uuid('origin_institution_id'),
    originRegistrationId: uuid('origin_registration_id'),
    originAuthCreatedAt: timestamp('origin_auth_created_at', {
      withTimezone: true,
      precision: 6,
      mode: 'string',
    }),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (t) => [
    index('canonical_learner_profiles_creator_idx').on(t.creatorAccountSnapshotId),
    unique('canonical_learner_profiles_institution_origin_uq').on(
      t.profileId,
      t.institutionOriginSha256,
    ),
    unique('canonical_learner_profiles_institution_generation_uq').on(
      t.profileId,
      t.institutionOriginSha256,
      t.originAuthCreatedAt,
    ),
    check(
      'canonical_learner_profiles_provenance_ck',
      sql`(
      (${t.creatorAccountSnapshotId} is not null and ${t.originInstitutionId} is null and
        ${t.originRegistrationId} is null and ${t.originAuthCreatedAt} is null and ${t.institutionOriginSha256} is null)
      or (${t.creatorAccountSnapshotId} is null and ${t.originInstitutionId} is not null and
        ${t.originRegistrationId} is not null and ${t.originAuthCreatedAt} is not null and
        isfinite(${t.originAuthCreatedAt}) and ${t.originAuthCreatedAt}<=${t.createdAt} and
        ${t.institutionOriginSha256}=encode(sha256(convert_to(concat_ws(chr(10),'institution-learning-origin-v1',
          ${t.originInstitutionId}::text,${t.originRegistrationId}::text,
          to_char(${t.originAuthCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),'UTF8')),'hex'))
    ) is true`,
    ),
    check(
      'canonical_learner_profiles_dates_ck',
      sql`${t.deletedAt} is null or ${t.deletedAt} >= ${t.createdAt}`,
    ),
  ],
)
