import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { type SQL, sql } from 'drizzle-orm'
import type { CreationTool } from '../../../domain/creations/creation'
import {
  CreationHistoryConflictError,
  type CreationHistoryKey,
} from '../../../domain/creations/creation-history'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type { Database } from './db'
import type { LearningStorageSqlBudget } from './learning-storage-context'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { creationSubjectBindings } from './schema'

type Reader = Pick<Database, 'execute'>

/** Projeção estável: a chave física e a decisão histórica não dependem do estado mutável da obra. */
export function creationSubjectBindingHashSql(alias: SQL) {
  return sql`encode(sha256(convert_to(jsonb_build_array(
    'creation-subject-binding-v1', ${alias}.user_id, ${alias}.physical_audience,
    ${alias}.scope, ${alias}.tool, ${alias}.scope_ref, ${alias}.subject_kind,
    ${alias}.creator_account_snapshot_id, ${alias}.source, ${alias}.decision_id,
    ${alias}.source_hash, to_char(${alias}.bound_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
  )::text,'UTF8')),'hex')`
}

/** Todas as chaves físicas; um piso ou ticket órfão também exige classificação explícita. */
const physicalFacts = sql`(
  select user_id, account_id, audience, 'item'::text as scope, tool::text, item_id as scope_ref from members.creations
  union all select user_id, account_id, audience, 'inventory', tool::text, '' from members.creation_inventory_floors
  union all select user_id, account_id, audience, 'item', 'studio', item_id from members.studio_sealed_heads
  union all select user_id, account_id, audience, 'item', 'studio', item_id from members.studio_sealed_objects
  union all select user_id, account_id, audience, 'causal_unit', 'pinta', op_id::text from members.pinta_causal_units
  union all select user_id, account_id, audience, 'item', 'pinta', item_id from members.pinta_causal_objects
)`

/** Proveniência já persistida; não materializa nem classifica registros antigos em GET. */
export async function assertLearningCreationProvenance(
  store: Reader,
  identity: LearningStorageIdentity,
) {
  const owner = learningSubjectCoordinates(identity),
    audience = learningAudience(identity.kind)
  const rows = await store.execute(sql`select 1 from ${physicalFacts} as facts
    left join ${creationSubjectBindings} b on b.user_id=facts.user_id
      and b.physical_audience=facts.audience and b.scope=facts.scope
      and b.tool::text=facts.tool and b.scope_ref=facts.scope_ref
    where facts.user_id=${owner.userId}::uuid and facts.audience=${audience}
      and (facts.account_id is distinct from ${owner.accountId}::uuid
        or b.user_id is null or b.subject_kind is distinct from ${identity.kind}
        or b.creator_account_snapshot_id is distinct from ${owner.accountId}::uuid
        or b.binding_hash is distinct from ${creationSubjectBindingHashSql(sql.raw('b'))}) limit 1`)
  if (rows.length) throw new LearningSubjectClassificationRequiredError()
}

/** Store canônico tem identidade explícita; nunca consulta a fonte legada como fallback. */
export async function assertCanonicalCreationProvenance(
  store: Reader,
  identity: LearningStorageIdentity,
) {
  const owner = learningSubjectCoordinates(identity)
  const invalid = await store.execute(sql`select 1 from (
    select subject_kind,subject_id,creator_account_snapshot_id from members.learning_creations
    union all select subject_kind,subject_id,creator_account_snapshot_id from members.learning_creation_inventory_floors
    union all select subject_kind,subject_id,creator_account_snapshot_id from members.learning_studio_sealed_heads
    union all select subject_kind,subject_id,creator_account_snapshot_id from members.learning_studio_sealed_objects
    union all select subject_kind,subject_id,creator_account_snapshot_id from members.learning_pinta_causal_units
    union all select subject_kind,subject_id,creator_account_snapshot_id from members.learning_pinta_causal_objects
  ) facts where subject_kind=${identity.kind} and subject_id=${owner.userId}::uuid
    and creator_account_snapshot_id is distinct from ${owner.accountId}::uuid limit 1`)
  if (invalid.length) throw new LearningSubjectClassificationRequiredError()
}

/**
 * Só a reserva aceita, sob conta/perfil/quota, registra chaves novas. A conferência anterior
 * recusa qualquer fato sem vínculo; este INSERT nunca adota um item histórico.
 */
export async function bindNewLearningCreation(
  store: Reader,
  identity: LearningStorageIdentity,
  input: { tool: CreationTool; itemId: string },
  at: Date,
  budget: LearningStorageSqlBudget = async () => {},
) {
  const owner = learningSubjectCoordinates(identity),
    audience = learningAudience(identity.kind)
  await budget()
  await store.execute(sql`with proposed as (
    select ${owner.userId}::uuid as user_id, ${audience}::text as physical_audience,
      k.scope, ${input.tool}::members.creation_tool as tool, k.scope_ref,
      ${identity.kind}::text as subject_kind, ${owner.accountId}::uuid as creator_account_snapshot_id,
      'native_reservation'::text as source, null::uuid as decision_id, null::text as source_hash,
      ${at.toISOString()}::timestamptz as bound_at
    from (values ('item'::text, ${input.itemId}::text), ('inventory'::text, ''::text)) k(scope,scope_ref)
  ) insert into ${creationSubjectBindings}
    (user_id,physical_audience,scope,tool,scope_ref,subject_kind,creator_account_snapshot_id,source,decision_id,source_hash,bound_at,binding_hash)
    select p.*, ${creationSubjectBindingHashSql(sql.raw('p'))} from proposed p
    on conflict (user_id,physical_audience,scope,tool,scope_ref) do nothing`)
  // Um vínculo de lápide compactada continua reservando a identidade mesmo sem qualquer fato vivo.
  await budget()
  const invalid = await store.execute(sql`select 1 from ${creationSubjectBindings} b
    where b.user_id=${owner.userId}::uuid and b.physical_audience=${audience}
      and b.tool=${input.tool}::members.creation_tool
      and ((b.scope='item' and b.scope_ref=${input.itemId}) or (b.scope='inventory' and b.scope_ref=''))
      and (b.subject_kind is distinct from ${identity.kind}
        or b.creator_account_snapshot_id is distinct from ${owner.accountId}::uuid
        or b.binding_hash is distinct from ${creationSubjectBindingHashSql(sql.raw('b'))}) limit 1`)
  if (invalid.length) throw new LearningSubjectClassificationRequiredError()
}

/**
 * Só uma decisão histórica explícita e já gravada pode ocupar esta chave; nunca substituir vínculo.
 * Virada, lote V4: um vínculo de reserva nativa do MESMO sujeito e criador já ocupa a chave com um
 * fato exato e é aceito como está (nada é reescrito).
 */
export async function bindReviewedLearningCreation(
  store: Reader,
  input: {
    key: CreationHistoryKey
    identity: LearningStorageIdentity
    decisionId: string
    sourceHash: string
    at: Date
    beforeSql: () => Promise<void>
  },
) {
  const { key, identity, decisionId, sourceHash, at } = input,
    owner = learningSubjectCoordinates(identity)
  if (owner.userId !== key.userId) throw new CreationHistoryConflictError()
  await input.beforeSql()
  await store.execute(sql`with proposed as (
    select ${key.userId}::uuid as user_id,${key.physicalAudience}::text as physical_audience,
      ${key.scope}::text as scope,${key.tool}::members.creation_tool as tool,${key.scopeRef}::text as scope_ref,
      ${identity.kind}::text as subject_kind,${owner.accountId}::uuid as creator_account_snapshot_id,
      'reviewed_history'::text as source,${decisionId}::uuid as decision_id,${sourceHash}::text as source_hash,
      ${at.toISOString()}::timestamptz as bound_at
  ) insert into ${creationSubjectBindings}
    (user_id,physical_audience,scope,tool,scope_ref,subject_kind,creator_account_snapshot_id,source,decision_id,source_hash,bound_at,binding_hash)
    select p.*,${creationSubjectBindingHashSql(sql.raw('p'))} from proposed p
    on conflict (user_id,physical_audience,scope,tool,scope_ref) do nothing`)
  await input.beforeSql()
  const [accepted] = await store.execute<{ valid: boolean }>(sql`select (
      b.subject_kind=${identity.kind} and b.creator_account_snapshot_id=${owner.accountId}::uuid
      and ((b.source='reviewed_history' and b.decision_id=${decisionId}::uuid and b.source_hash=${sourceHash})
        or (b.source='native_reservation' and b.decision_id is null and b.source_hash is null))
      and b.binding_hash=${creationSubjectBindingHashSql(sql.raw('b'))}) is true as valid
    from ${creationSubjectBindings} b where b.user_id=${key.userId}::uuid
      and b.physical_audience=${key.physicalAudience} and b.scope=${key.scope}
      and b.tool=${key.tool}::members.creation_tool and b.scope_ref=${key.scopeRef}`)
  if (accepted?.valid !== true) throw new CreationHistoryConflictError()
}

/** Sem janela adulta não houve fonte própria atual; não iniciar uma janela nova dentro do SQL. */
export function assertLearningCreationWindow(context: LearningStorageContext) {
  if (context.kind === 'adult_account' && !context.executionWindow)
    throw new LearningIdentityUnavailableError()
}
