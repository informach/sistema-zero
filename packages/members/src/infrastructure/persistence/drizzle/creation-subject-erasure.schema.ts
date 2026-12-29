import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

const members = pgSchema('members')

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const BIRTH = '[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{6}Z'
/** A cópia exata de uma entrega da galeria (`gallery_copy_attempts`): dono, bloco, pedido, geração. */
const GALLERY_COPY = `creations/@/lesson-submissions/${UUID}/${UUID}/${UUID}/`

/**
 * As formas aceitas de prefixo, com `@` no lugar do id do sujeito. A mesma régua vale no CHECK
 * (em cima do texto do jsonb, depois de trocar o id por `@`) e no código que monta a lista.
 */
export const CREATION_SUBJECT_ERASURE_PREFIX_SHAPES = {
  learner_profile: [
    'creations/@/',
    'creations/@/(studio|pinta|molda|sonora|lesson-studio|lesson-pinta|lesson-molda|lesson-pensa)/',
    GALLERY_COPY,
    'subject-creations/v1/learner_profile/creations/@/',
    `subject-lesson-creations/v1/learner_profile/${BIRTH}/creations/@/`,
  ],
  adult_account: [
    'creations/adult/@/',
    GALLERY_COPY,
    'subject-creations/v1/adult_account/creations/adult/@/',
    `subject-lesson-creations/v1/adult_account/${BIRTH}/creations/adult/@/`,
  ],
} as const

/**
 * Expressão regular do texto de um jsonb com a lista de prefixos (`["a", "b"]`), cada um numa das
 * formas do sujeito. Sem barra invertida nem colchete literal, para valer igual no Postgres e no
 * JavaScript: os colchetes das pontas ficam com `.` (o CHECK já exige `jsonb_typeof = 'array'`).
 */
export function creationSubjectErasurePrefixListPattern(
  kind: keyof typeof CREATION_SUBJECT_ERASURE_PREFIX_SHAPES,
): string {
  const one = `(${CREATION_SUBJECT_ERASURE_PREFIX_SHAPES[kind].join('|')})`
  return `^."${one}"(, "${one}")*.$`
}

/**
 * Virada, peça 1 (06/12/2026): autorização e registro durável do apagamento das criações de UM
 * sujeito. O par que apaga grava esta linha antes dos DELETEs; as cinco funções de cerca (0290)
 * aceitam o DELETE das linhas desse sujeito só na MESMA transação (`transaction_id`). Depois, a
 * linha é a fila da retirada dos prefixos no R2 (escopo `subject-erasure` do trabalhador do
 * member-shell, que nunca finaliza a conta). Uma por sujeito: repetir reaproveita a linha.
 * Sem FK para o perfil: é o registro mínimo que fica (prefixos e contagens, sem conteúdo).
 */
export const creationSubjectErasures = members.table(
  'creation_subject_erasures',
  {
    id: uuid('id').primaryKey(),
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    /** A transação que gravou ou repetiu o apagamento: só ela passa pelas cercas. */
    transactionId: text('transaction_id').notNull().default(sql`pg_current_xact_id()::text`),
    prefixes: jsonb('prefixes').$type<string[]>().notNull(),
    receipt: jsonb('receipt')
      .$type<
        | import('../../../domain/creations/creation-subject-erasure').CreationSubjectErasureReceipt
        | Record<string, never>
      >()
      .notNull(),
    notBefore: timestamp('not_before', { withTimezone: true, precision: 6 }).notNull(),
    lockedAt: timestamp('locked_at', { withTimezone: true, precision: 6 }),
    /**
     * A versão da lista de prefixos: sobe só quando uma repetição do apagamento muda a lista. O
     * claim devolve a versão e só ela confirma; um novo claim depois do prazo NÃO muda a versão
     * (apagar é idempotente: dois trabalhadores podem fechar a mesma versão).
     */
    revision: integer('revision').notNull().default(1),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    completedAt: timestamp('completed_at', { withTimezone: true, precision: 6 }),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 6 }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    uniqueIndex('creation_subject_erasures_subject_uq').on(t.subjectKind, t.subjectId),
    index('creation_subject_erasures_due_idx').on(t.notBefore).where(sql`${t.completedAt} is null`),
    check(
      'creation_subject_erasures_subject_ck',
      sql`((${t.subjectKind}='adult_account' and ${t.creatorAccountSnapshotId}=${t.subjectId}) or ${t.subjectKind}='learner_profile') is true`,
    ),
    check(
      'creation_subject_erasures_prefixes_ck',
      sql`(jsonb_typeof(${t.prefixes})='array' and octet_length(${t.prefixes}::text)<=1048576 and strpos(${t.prefixes}::text,'@')=0 and ((${t.subjectKind}='learner_profile' and replace(${t.prefixes}::text,${t.subjectId}::text,'@') ~ ${sql.raw(`'${creationSubjectErasurePrefixListPattern('learner_profile')}'`)}) or (${t.subjectKind}='adult_account' and replace(${t.prefixes}::text,${t.subjectId}::text,'@') ~ ${sql.raw(`'${creationSubjectErasurePrefixListPattern('adult_account')}'`)}))) is true`,
    ),
    check(
      'creation_subject_erasures_state_ck',
      sql`(jsonb_typeof(${t.receipt})='object' and ${t.transactionId} ~ '^[0-9]+$' and ${t.attempts}>=0 and (${t.lastError} is null or char_length(${t.lastError})<=1000) and (${t.completedAt} is null or ${t.lockedAt} is null) and ${t.revision}>=1) is true`,
    ),
  ],
)

/**
 * Virada, lote V2 (07/12/2026): a intenção de apagamento das linhas do armazenamento antigo (V1)
 * pela purga da conta (`account_purge`). Fora do `legacy`, o gatilho 0219 só deixa passar um
 * DELETE V1 quando a transação atual tem uma intenção, e o gatilho por linha da custom
 * `legacy_creation_erasure_guard` só aceita a linha que a intenção cobre: `account_id` igual ao da
 * conta ou `user_id` entre os `user_ids` (o mesmo filtro dos DELETEs da purga). O apagamento de UM
 * sujeito (peça 1, inclusive o da remoção adulta) não grava aqui: a linha de
 * `creation_subject_erasures` da mesma transação já é a intenção dele. Uma linha por operação de
 * purga (a segunda purga, depois do prazo, repete a mesma operação e grava a transação nova).
 */
export const legacyCreationErasureIntents = members.table(
  'legacy_creation_erasure_intents',
  {
    operationId: uuid('operation_id').primaryKey(),
    scope: text('scope').$type<'account_purge'>().notNull(),
    accountId: uuid('account_id').notNull(),
    userIds: uuid('user_ids').array().notNull(),
    /** A transação que gravou ou repetiu a intenção: só ela apaga no V1 fora do `legacy`. */
    transactionId: text('transaction_id').notNull().default(sql`pg_current_xact_id()::text`),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 6 }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    index('legacy_creation_erasure_intents_transaction_idx').on(t.transactionId),
    check(
      'legacy_creation_erasure_intents_scope_ck',
      sql`(${t.scope}='account_purge' and ${t.accountId}=any(${t.userIds}) and cardinality(${t.userIds}) between 1 and 64 and array_position(${t.userIds},null) is null and ${t.transactionId} ~ '^[0-9]+$') is true`,
    ),
  ],
)

/**
 * Virada, peça 1 (combinado com a Família, 06/12/2026): a cerca durável da exclusão de um perfil
 * SEM linha canônica (perfil só legado, que a 0273 não deixa registrar sem criador nem origem da
 * escola). O par da exclusão da criança grava esta linha na mesma transação, sob `learner-profile` →
 * `creation-quota`, ANTES de apagar as criações, e só quando não há linha canônica (com ela, a cerca
 * é `canonical_learner_profiles.deleted_at`). Uma por perfil; fica (registro mínimo, sem conteúdo).
 */
export const learnerProfileErasureFences = members.table('learner_profile_erasure_fences', {
  profileId: uuid('profile_id').primaryKey(),
  operationId: uuid('operation_id').notNull(),
  fencedAt: timestamp('fenced_at', { withTimezone: true }).notNull(),
})
