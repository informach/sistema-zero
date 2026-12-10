import { sql } from 'drizzle-orm'
import { check, foreignKey, pgSchema, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'
import { canonicalLearnerProfiles } from './canonical-learner-profile.schema'

/** Persistent exclusion marker, never a financial source or an account identity. */
export const creationProfileOrigins = pgSchema('members').table(
  'creation_profile_origins',
  {
    profileId: uuid('profile_id').primaryKey(),
    origin: text('origin').$type<'legacy_file_write' | 'institutional'>().notNull(),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when origin='institutional' then profile_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    recordedAt: timestamp('recorded_at', { withTimezone: true, precision: 6 })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'creation_profile_origins_institution_fk',
      columns: [t.institutionProfileId, t.institutionOriginSha256],
      foreignColumns: [
        canonicalLearnerProfiles.profileId,
        canonicalLearnerProfiles.institutionOriginSha256,
      ],
    }).onDelete('restrict'),
    check(
      'creation_profile_origins_kind_ck',
      sql`((${t.origin}='legacy_file_write' and ${t.institutionProfileId} is null and ${t.institutionOriginSha256} is null) or (${t.origin}='institutional' and ${t.institutionProfileId}=${t.profileId} and ${t.institutionOriginSha256} is not null and ${t.institutionOriginSha256} ~ '^[a-f0-9]{64}$')) is true`,
    ),
  ],
)
