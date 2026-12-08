import type { LearningStorageIdentity, LearningSubject } from '@sistemazero/core/learning-identity'
import { type SQL, sql } from 'drizzle-orm'
import type { CreationHistoryImportSkip } from '../../../domain/creations/creation-history-import'
import { adultNamespaceClosed } from './adult-namespace-lifecycle'
import type { CreationHistoryTransaction as Tx } from './creation-history-context'
import {
  CREATION_HISTORY_CANONICAL_TABLES,
  CREATION_HISTORY_V1_TABLES,
} from './creation-history-import-conversion'

/**
 * Virada, lotes V4 e V7a: por que a importação pula um sujeito (só banco, na transação de quem
 * chama). A mesma régua vale na seleção, na pré-cópia, na admissão, no commit e no selo (os
 * pulados do manifesto, lote V7a).
 */
type Row = Record<string, unknown>
export const subjectIdOf = (identity: LearningStorageIdentity | LearningSubject) =>
  identity.kind === 'adult_account' ? identity.accountId : identity.profileId
const audienceOf = (kind: LearningSubject['kind']) => (kind === 'adult_account' ? 'adult' : 'kids')

/** Os pulos de UM sujeito, pela mesma régua da seleção do lote V3 (só banco, na transação). */
export async function subjectSkipOn(
  tx: Tx,
  subject: LearningSubject,
  beforeSql: () => Promise<void>,
): Promise<CreationHistoryImportSkip | null> {
  await beforeSql()
  const [row] = await tx.execute<Row>(subjectFlagsSql(subject))
  return skipOfFlags(row)
}

/** A primeira regra que vale, na ordem da seleção do lote V3, mais as do lote V4. */
export function skipOfFlags(row: Row | undefined): CreationHistoryImportSkip | null {
  if (row?.fenced === true || row?.creator_fenced === true) return 'fenced'
  if (row?.erased === true) return 'erased'
  if (row?.school_origin === true) return 'school_origin'
  if (row?.conflicting === true) return 'conflicting_origin'
  if (row?.same_uuid === true) return 'same_uuid'
  if (row?.native_canonical === true) return 'native_canonical'
  if (row?.creations_origin !== true) return 'not_anchored'
  return null
}

/**
 * Os fatos de pulo de UM sujeito (só banco): a cerca do perfil, da conta adulta e, no perfil, a da
 * conta criadora (exclusão da conta ou remoção adulta); o apagamento registrado; a origem escola;
 * a origem em conflito (outra conta nas linhas V1, na âncora, na linha canônica ou na Jornada); o
 * mesmo UUID nos dois públicos; e linha canônica nativa de família ou adulto (o sujeito já grava
 * no canônico, como o perfil ligado à escola).
 */
export function subjectFlagsSql(subject: LearningSubject) {
  const id = subjectIdOf(subject),
    kind = subject.kind,
    audience = audienceOf(kind),
    other = kind === 'adult_account' ? 'kids' : 'adult'
  const v1 = (aud: string) =>
    sql.join(
      Object.values(CREATION_HISTORY_V1_TABLES).map(
        (table) =>
          sql`select account_id from members.${sql.identifier(table)} v where v.user_id=${id}::uuid and v.audience=${aud}`,
      ),
      sql` union all `,
    )
  const native = sql.join(
    Object.values(CREATION_HISTORY_CANONICAL_TABLES).map(
      (table) =>
        sql`exists(select 1 from members.${sql.identifier(table)} c where c.subject_kind=${kind} and c.subject_id=${id}::uuid and c.provenance in ('native_intent','profile_merge') and c.creator_account_snapshot_id is not null)`,
    ),
    sql` or `,
  )
  return sql`with origins as (select distinct account_id from (${v1(audience)}) o),
    generation as (select creator_account_snapshot_id as creator from members.creation_subject_generations
      where subject_kind=${kind} and subject_id=${id}::uuid),
    creator as (select coalesce((select creator from generation),(select min(account_id::text)::uuid from origins)) as id)
    select
    ${kind === 'learner_profile' ? sql`(members.learner_profile_creations_closed(${id}::uuid))` : adultNamespaceClosed(sql`${id}::uuid`)} as fenced,
    ${kind === 'learner_profile' ? sql`coalesce((select ${accountPurgeFenced(sql`k.id`)} from creator k where k.id is not null),false)` : sql`false`} as creator_fenced,
    exists(select 1 from members.creation_subject_erasures e where e.subject_kind=${kind} and e.subject_id=${id}::uuid) as erased,
    (${kind}='learner_profile' and (exists(select 1 from members.creation_profile_origins po where po.profile_id=${id}::uuid and po.origin='institutional')
      or exists(select 1 from members.canonical_learner_profiles cp where cp.profile_id=${id}::uuid and cp.creator_account_snapshot_id is null)
      or exists(select 1 from generation g where g.creator is null))) as school_origin,
    ((select count(*) from origins)>1
      or (${kind}='adult_account' and exists(select 1 from origins o where o.account_id<>${id}::uuid))
      or exists(select 1 from generation g, origins o where g.creator is distinct from o.account_id)
      or exists(select 1 from members.canonical_learner_profiles cp, origins o where ${kind}='learner_profile'
        and cp.profile_id=${id}::uuid and cp.creator_account_snapshot_id is distinct from o.account_id)
      or exists(select 1 from members.kids_journey_earned kj, origins o where ${kind}='learner_profile'
        and kj.user_id=${id}::uuid and kj.account_id is distinct from o.account_id)) as conflicting,
    exists(${v1(other)}) as same_uuid,
    (${native}) as native_canonical,
    exists(select 1 from members.subject_domain_origins d where d.subject_kind=${kind} and d.subject_id=${id}::uuid and d.domain='creations') as creations_origin`
}

/**
 * A conta inteira purgada pelo caminho legado (`account_deletion_fences`): os perfis dela saem
 * junto. A remoção adulta (V2) do criador NÃO fecha o perfil: a criança segue com outro
 * responsável e leva a galeria.
 */
export function accountPurgeFenced(account: SQL) {
  return sql`exists(select 1 from members.account_deletion_fences f where f.account_id=${account})`
}

/**
 * O sujeito está cercado ou apagado: o perfil pela própria cerca (`deleted_at` canônico ou
 * `learner_profile_erasure_fences`) ou pela purga legada da conta criadora; o adulto pelo
 * namespace encerrado; os dois pelo registro de apagamento.
 */
export function subjectClosedSql(kind: SQL, id: SQL, creator: SQL) {
  return sql`(case when ${kind}='learner_profile'
      then members.learner_profile_creations_closed(${id}) or ${accountPurgeFenced(creator)}
      else ${adultNamespaceClosed(id)} end
    or exists(select 1 from members.creation_subject_erasures e where e.subject_kind=${kind} and e.subject_id=${id}))`
}
