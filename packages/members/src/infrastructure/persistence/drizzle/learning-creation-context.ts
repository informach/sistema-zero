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
import { creationSubjectBindingRenewals, creationSubjectBindings } from './schema'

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

/**
 * Virada, lote V7a: o hash da renovação de um vínculo revisado (a decisão e o hash novos de uma
 * chave cujo V1 mudou depois de uma volta ao legado). O vínculo antigo fica imutável.
 */
export function creationSubjectBindingRenewalHashSql(alias: SQL) {
  return sql`encode(sha256(convert_to(jsonb_build_array(
    'creation-subject-binding-renewal-v1', ${alias}.user_id, ${alias}.physical_audience,
    ${alias}.scope, ${alias}.tool, ${alias}.scope_ref, ${alias}.renewal_seq, ${alias}.subject_kind,
    ${alias}.creator_account_snapshot_id, ${alias}.decision_id, ${alias}.source_hash,
    ${alias}.previous_binding_hash, ${alias}.freeze_operation_id, ${alias}.unfreeze_id,
    to_char(${alias}.renewed_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
  )::text,'UTF8')),'hex')`
}

/**
 * O vínculo efetivo de cada chave `b` (lote V7a): a renovação mais nova, se houver, senão o vínculo
 * original. `valid` confere o hash de quem vale e o mesmo sujeito e criador do vínculo.
 */
export function effectiveCreationBindingSql(binding: SQL) {
  return sql`left join lateral (select r.* from ${creationSubjectBindingRenewals} r
    where (r.user_id,r.physical_audience,r.scope,r.tool,r.scope_ref)=(${binding}.user_id,${binding}.physical_audience,${binding}.scope,${binding}.tool,${binding}.scope_ref)
    order by r.renewal_seq desc limit 1) renewal on true`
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
    /**
     * Virada, lote V7a: a pausa do freeze atual. Num freeze novo depois de uma volta ao legado,
     * a chave cujo V1 mudou ganha uma renovação do vínculo revisado (o mesmo sujeito e criador,
     * a decisão e o hash novos); o vínculo antigo nunca muda. Sem ela, a régua de sempre.
     */
    freezeOperationId?: string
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
  const where = sql`b.user_id=${key.userId}::uuid
      and b.physical_audience=${key.physicalAudience} and b.scope=${key.scope}
      and b.tool=${key.tool}::members.creation_tool and b.scope_ref=${key.scopeRef}`
  if (input.freezeOperationId) {
    // A renovação: só do vínculo revisado do MESMO sujeito e criador, com outro hash, quando uma
    // volta ao legado veio depois do vínculo efetivo e o freeze atual veio depois dessa volta.
    await input.beforeSql()
    await store.execute(sql`with eff as (
        select b.*, coalesce(renewal.source_hash,b.source_hash) as eff_source_hash,
          coalesce(renewal.renewal_hash,b.binding_hash) as eff_hash,
          coalesce(renewal.renewed_at,b.bound_at) as eff_at, coalesce(renewal.renewal_seq,0) as eff_seq
        from ${creationSubjectBindings} b ${effectiveCreationBindingSql(sql.raw('b'))} where ${where}),
      f as (select s.created_at from members.creation_source_operations s
        where s.id=${input.freezeOperationId}::uuid and s.mode='frozen' and s.version=1),
      u as (select u.id from members.creation_source_unfreezes u, eff, f
        where u.created_at>eff.eff_at and u.created_at<f.created_at order by u.created_at desc limit 1),
      proposed as (select eff.user_id, eff.physical_audience, eff.scope, eff.tool, eff.scope_ref,
          eff.eff_seq+1 as renewal_seq, eff.subject_kind, eff.creator_account_snapshot_id,
          ${decisionId}::uuid as decision_id, ${sourceHash}::text as source_hash,
          eff.eff_hash as previous_binding_hash, ${input.freezeOperationId}::uuid as freeze_operation_id,
          'frozen'::text as freeze_mode, 1 as freeze_version, u.id as unfreeze_id,
          ${at.toISOString()}::timestamptz as renewed_at
        from eff, u where eff.source='reviewed_history' and eff.subject_kind=${identity.kind}
          and eff.creator_account_snapshot_id=${owner.accountId}::uuid
          and eff.eff_source_hash is distinct from ${sourceHash})
    insert into ${creationSubjectBindingRenewals}
      (user_id,physical_audience,scope,tool,scope_ref,renewal_seq,subject_kind,creator_account_snapshot_id,
       decision_id,source_hash,previous_binding_hash,freeze_operation_id,freeze_mode,freeze_version,unfreeze_id,
       renewed_at,renewal_hash)
    select p.*, ${creationSubjectBindingRenewalHashSql(sql.raw('p'))} from proposed p`)
  }
  await input.beforeSql()
  const [accepted] = await store.execute<{ valid: boolean }>(sql`select (
      b.subject_kind=${identity.kind} and b.creator_account_snapshot_id=${owner.accountId}::uuid
      and b.binding_hash=${creationSubjectBindingHashSql(sql.raw('b'))}
      and ((renewal.user_id is null
          and ((b.source='reviewed_history' and b.decision_id=${decisionId}::uuid and b.source_hash=${sourceHash})
            or (b.source='native_reservation' and b.decision_id is null and b.source_hash is null)))
        or (renewal.user_id is not null and b.source='reviewed_history'
          and renewal.subject_kind=b.subject_kind and renewal.creator_account_snapshot_id=b.creator_account_snapshot_id
          and renewal.decision_id=${decisionId}::uuid and renewal.source_hash=${sourceHash}
          and renewal.renewal_hash=${creationSubjectBindingRenewalHashSql(sql.raw('renewal'))}))) is true as valid
    from ${creationSubjectBindings} b ${effectiveCreationBindingSql(sql.raw('b'))} where ${where}`)
  if (accepted?.valid !== true) throw new CreationHistoryConflictError()
}

/** Sem janela adulta não houve fonte própria atual; não iniciar uma janela nova dentro do SQL. */
export function assertLearningCreationWindow(context: LearningStorageContext) {
  if (context.kind === 'adult_account' && !context.executionWindow)
    throw new LearningIdentityUnavailableError()
}
