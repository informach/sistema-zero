import { sql } from 'drizzle-orm'
import { check, index, integer, pgSchema, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core'

const members = pgSchema('members')
const at = (name: string) => timestamp(name, { withTimezone: true, precision: 6 })

/**
 * Licenças dos arquivos das tentativas (P1-11, F2): uma linha por endereço emitido no bucket
 * privado. Sem chave estrangeira para a tentativa: a linha sobrevive à remoção do SQL para que o
 * endereço seja retirado com a lápide. A fila de retirada é esta mesma tabela (`retire_reason`).
 */
export const activityAttemptObjects = members.table(
  'activity_attempt_objects',
  {
    id: uuid('id').primaryKey(),
    ownerKind: text('owner_kind').$type<'attempt' | 'shared'>().notNull(),
    ownerId: uuid('owner_id').notNull(),
    writerProfileId: uuid('writer_profile_id').notNull(),
    stepId: uuid('step_id').notNull(),
    sha256: text('sha256').notNull(),
    storageKey: text('storage_key').notNull(),
    issuedAt: at('issued_at').notNull(),
    committedAt: at('committed_at'),
    retireReason: text('retire_reason').$type<'abandoned' | 'removal'>(),
    intentHash: text('intent_hash'),
    attempts: integer('attempts').notNull().default(0),
    claimToken: uuid('claim_token'),
    claimedAt: at('claimed_at'),
    leaseUntil: at('lease_until'),
    notBefore: at('not_before').notNull(),
    completedAt: at('completed_at'),
    tombstoneSha256: text('tombstone_sha256'),
    tombstoneEtag: text('tombstone_etag'),
  },
  (t) => [
    unique('attempt_object_key_uq').on(t.storageKey),
    index('attempt_object_owner_idx').on(t.ownerKind, t.ownerId),
    index('attempt_object_abandon_idx')
      .on(t.issuedAt, t.id)
      .where(sql`${t.committedAt} is null and ${t.retireReason} is null`),
    index('attempt_object_queue_idx')
      .on(t.notBefore, t.id)
      .where(sql`${t.retireReason} is not null and ${t.completedAt} is null`),
    check(
      'attempt_object_key_ck',
      // v2 (com a licença na chave) ou, só para a retirada de uma revisão confirmada antes da F2
      // (F2c), o v1 do mesmo dono, etapa e conteúdo.
      sql`(${t.storageKey}=concat('activity-attempts/v2/',${t.ownerId}::text,'/',${t.id}::text,'/',${t.stepId}::text,'/',${t.sha256},'.json') or (${t.storageKey}=concat('activity-attempts/',${t.ownerId}::text,'/',${t.stepId}::text,'/',${t.sha256},'.json') and ${t.retireReason}='removal' and ${t.committedAt} is not null)) and ${t.sha256} ~ '^[0-9a-f]{64}$' and ${t.ownerKind} in ('attempt','shared')`,
    ),
    check(
      'attempt_object_state_ck',
      sql`${t.attempts}>=0 and (${t.retireReason} is null)=(${t.intentHash} is null) and (${t.retireReason} is null or ${t.retireReason} in ('abandoned','removal')) and (${t.claimToken} is null)=(${t.claimedAt} is null) and (${t.claimToken} is null)=(${t.leaseUntil} is null) and (${t.completedAt} is null)=(${t.tombstoneSha256} is null) and (${t.completedAt} is null)=(${t.tombstoneEtag} is null) and (${t.attempts}=0 or ${t.retireReason} is not null) and (${t.completedAt} is null or ${t.attempts}>0)`,
    ),
  ],
)
