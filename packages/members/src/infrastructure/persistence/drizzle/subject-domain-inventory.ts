import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import {
  type SubjectDomain,
  SubjectDomainMetadataSnapshotSchema,
} from '@sistemazero/core/subject-domain-origin'
import { type SQL, sql } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from './db'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import {
  SubjectDomainInventoryLimitError,
  SubjectDomainOriginIntegrityError,
} from './subject-domain-origin-records'

type Scope =
  | 'audience'
  | 'profile'
  | 'adult'
  | 'native'
  | 'lesson'
  | 'certificate'
  | 'project'
  | 'native_project'
  | 'thread'
  | 'conversation'
  | 'mastery_review'
  | 'block'
type Source = Readonly<{ table: string; scope: Scope; parent?: string }>
const sources = (scope: Scope, names: readonly string[], parent?: string): Source[] =>
  names.map((table) => ({ table, scope, parent }))
/** Registro fechado de fontes realmente consumidas. Nenhum nome vindo do pedido entra no SQL. */
export const SUBJECT_DOMAIN_INVENTORY: Readonly<Record<SubjectDomain, readonly Source[]>> = {
  gamification: sources('audience', [
    'gamification_profiles',
    'xp_events',
    'coin_events',
    'user_badges',
    'mission_claims',
    'league_membership',
  ]),
  persona: [
    ...sources('audience', [
      'avatar_configs',
      'avatar_inventory',
      'room_state',
      'room_inventory',
      'morada_houses',
    ]),
    ...sources('adult', ['adult_profiles']),
  ],
  curriculum: [
    ...sources('audience', [
      'creator_journey_course_grants',
      'mastery_submissions',
      'mastery_awards',
      'studio_block_grants',
    ]),
    ...sources('mastery_review', ['mastery_reviews']),
    ...sources('profile', ['kids_journey_earned']),
    ...sources('adult', ['adult_journey_grants', 'adult_journey_reached']),
  ],
  learning: [
    ...sources('native', ['learning_lesson_subjects']),
    ...sources('lesson', [
      'lesson_navigation',
      'lesson_section_progress',
      'lesson_block_progress',
      'learning_attempts',
      'lesson_completions',
      'lesson_progress',
      'quiz_attempts',
      'studio_submissions',
      'lesson_evidence',
    ]),
    ...sources('block', ['studio_lesson_bindings']),
    ...sources('project', ['course_ratings'], 'courses'),
  ],
  certificates: sources('certificate', ['certificates_issued']),
  parent_controls: sources('profile', ['parent_controls']),
  usage_time: sources('profile', ['usage_time_days', 'usage_time_clocks']),
  creations: [
    ...sources('audience', [
      'creations',
      'creation_inventory_floors',
      'studio_sealed_heads',
      'studio_sealed_objects',
      'pinta_causal_units',
      'pinta_causal_objects',
    ]),
    ...sources('native', [
      'learning_creations',
      'learning_creation_inventory_floors',
      'learning_studio_sealed_heads',
      'learning_studio_sealed_objects',
      'learning_pinta_causal_units',
      'learning_pinta_causal_objects',
      'learning_molda_objects',
      'learning_sonora_objects',
      'numbered_creation_intents',
      'lesson_creation_intents',
      'learning_lesson_creation_objects',
      'learning_preferences',
    ]),
    ...sources('profile', ['profile_preferences']),
  ],
  pensa: [
    ...sources('audience', ['pensa_projects']),
    ...sources('project', [
      'pensa_project_revisions',
      'pensa_plan_drafts',
      'pensa_mission_progress',
      'pensa_project_messages',
      'pensa_execution_events',
      'pensa_operations',
      'pensa_checkpoints',
    ]),
    ...sources('native', [
      'learning_pensa_bindings',
      'learning_pensa_projects',
      'learning_pensa_participants',
      'learning_pensa_revisions',
      'learning_pensa_commands',
      'learning_pensa_effects',
      'learning_pensa_operations',
      'learning_pensa_checkpoints',
      'learning_pensa_messages',
      'learning_pensa_narrations',
      'learning_pensa_objects',
      'learning_pensa_cleanup_jobs',
    ]),
    ...sources('native_project', [
      'learning_pensa_drafts',
      'learning_pensa_progress',
      'learning_pensa_manifests',
      'learning_pensa_manifest_objects',
    ]),
    ...sources('profile', ['zappy_conversations']),
  ],
  conversations: [
    ...sources('audience', ['teacher_threads']),
    ...sources('thread', ['teacher_messages', 'teacher_thread_staff_reads']),
    ...sources('native', ['learning_conversations']),
    ...sources('conversation', [
      'learning_conversation_messages',
      'learning_conversation_staff_reads',
    ]),
  ],
}
function relation(name: string) {
  return sql`${sql.identifier('members')}.${sql.identifier(name)}`
}
function predicate(source: Source, identity: LearningStorageIdentity, alias = 's'): SQL {
  const owner = learningSubjectCoordinates(identity),
    audience = learningAudience(identity.kind),
    ref = (column: string) => sql`${sql.identifier(alias)}.${sql.identifier(column)}`,
    user = sql`${ref('user_id')}=${owner.userId}::uuid`
  switch (source.scope) {
    case 'audience':
      return sql`${user} and ${ref('audience')}=${audience}`
    case 'adult':
      return identity.kind === 'adult_account' ? user : sql`false`
    case 'profile':
      return source.table === 'profile_preferences' || source.table === 'zappy_conversations'
        ? user
        : identity.kind === 'learner_profile'
          ? user
          : sql`false`
    case 'native':
      return sql`${ref('subject_id')}=${owner.userId}::uuid and ${ref('subject_kind')}=${identity.kind}`
    case 'certificate':
      return sql`${user} and (${ref('subject_kind')}=${identity.kind} or ${ref('subject_kind')} is null)`
    case 'lesson':
      return sql`${user} and not exists(select 1 from members.learning_lesson_subjects binding where binding.subject_id=${owner.userId}::uuid and binding.lesson_id=${ref('lesson_id')} and binding.subject_kind<>${identity.kind})`
    case 'block':
      return sql`${user} and not exists(select 1 from members.learning_lesson_subjects binding join members.lesson_blocks b on b.lesson_id=binding.lesson_id where b.id=${ref('block_id')} and binding.subject_id=${owner.userId}::uuid and binding.subject_kind<>${identity.kind})`
    case 'project':
      if (source.parent === 'courses') return user
      return sql`exists(select 1 from members.pensa_projects p where p.id=${ref('project_id')} and ${predicate({ table: 'pensa_projects', scope: 'audience' }, identity, 'p')})`
    case 'native_project':
      return sql`exists(select 1 from members.learning_pensa_projects p where p.id=${ref('project_id')} and ${predicate({ table: 'learning_pensa_projects', scope: 'native' }, identity, 'p')})`
    case 'thread':
      return sql`exists(select 1 from members.teacher_threads p where p.id=${ref('thread_id')} and ${predicate({ table: 'teacher_threads', scope: 'audience' }, identity, 'p')})`
    case 'conversation':
      return sql`exists(select 1 from members.learning_conversations p where p.id=${ref('conversation_id')} and ${predicate({ table: 'learning_conversations', scope: 'native' }, identity, 'p')})`
    case 'mastery_review':
      return sql`exists(select 1 from members.mastery_submissions p where p.id=${ref('submission_id')} and ${predicate({ table: 'mastery_submissions', scope: 'audience' }, identity, 'p')})`
  }
}

/** Metadados completos limitados a 10k linhas por fonte; exceder nunca vira snapshot parcial/ausência. */
export async function readSubjectDomainInventoryOn(
  tx: Pick<Database, 'execute'>,
  keyInput: {
    identity: LearningStorageIdentity
    authCreatedAtUTC6: string
    domain: SubjectDomain
  },
  beforeSql: () => Promise<void>,
) {
  const identity = LearningStorageIdentitySchema.parse(keyInput.identity),
    birth = z.iso.datetime({ precision: 6 }).parse(keyInput.authCreatedAtUTC6),
    sourceList = SUBJECT_DOMAIN_INVENTORY[keyInput.domain]
  if (!sourceList) throw new SubjectDomainOriginIntegrityError()
  const queries = sourceList.map(
    (source) => sql`(
    with bounded as(select to_jsonb(s) as record from ${relation(source.table)} s where ${predicate(source, identity)} limit 10001),
    grouped as(select coalesce(record->>'subject_kind','unclassified') as namespace,
      coalesce(record->>'subject_id',record->>'user_id') as subject,
      coalesce(record->>'creator_account_snapshot_id',record->>'account_id') as origin,
      case when record ? 'auth_created_at' then to_char((record->>'auth_created_at')::timestamptz at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') else null end as birth,
      count(*)::integer as count,encode(sha256(convert_to(string_agg(record::text,chr(10) order by record::text),'UTF8')),'hex') as digest
      from bounded group by 1,2,3,4)
    select jsonb_build_object('table',${`members.${source.table}`}::text,'rowCount',(select count(*)::integer from bounded),
      'rowsDigest',encode(sha256(convert_to(coalesce((select string_agg(record::text,chr(10) order by record::text) from bounded),''),'UTF8')),'hex'),
      'origins',coalesce((select jsonb_agg(jsonb_build_object('namespace',namespace,'subjectId',subject,'creatorAccountSnapshotId',origin,
        'authCreatedAtUTC6',birth,'rowCount',count,'rowsDigest',digest) order by namespace,subject,origin,birth) from grouped),'[]'::jsonb)) as metadata)`,
  )
  await beforeSql()
  const rows = await tx.execute<{ metadata: unknown }>(sql.join(queries, sql` union all `))
  const result = SubjectDomainMetadataSnapshotSchema.parse({
    inventoryVersion: 'subject-domain-inventory-v1',
    key: { identity, authCreatedAtUTC6: birth, domain: keyInput.domain },
    tables: rows.map((row) => row.metadata),
  })
  if (result.tables.length !== sourceList.length) throw new SubjectDomainOriginIntegrityError()
  if (result.tables.some((table) => table.rowCount > 10000))
    throw new SubjectDomainInventoryLimitError()
  return result
}
