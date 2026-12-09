import type { LearningSubject } from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import {
  type CreationAnchoringCandidate,
  type CreationAnchoringSelection,
  CreationAnchoringSelectionSchema,
  type CreationAnchoringSkip,
  CreationAnchoringSourceClosedError,
  CreationAnchoringSubjectRefusedError,
  creationAnchoringDomains,
  creationAnchoringModeRefusal,
  creationAnchoringSubjectId,
  creationAnchoringSubjectRefusal,
  splitByKind,
} from '../../../domain/creations/creation-subject-anchoring'
import type { CreationSubjectAnchoringStore } from '../../../domain/ports/creation-subject-anchoring.port'
import { adultNamespaceClosed } from './adult-namespace-lifecycle'
import type { ConversationHistoryTransaction } from './conversation-history-context'
import { historySchoolOriginSql, unanchoredHistoryWithoutV1Sql } from './creation-cut-inventory'
import type { Database } from './db'
import { SUBJECT_DOMAIN_INVENTORY } from './subject-domain-inventory'

type Row = Record<string, unknown>
const UTC6 = 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
/**
 * A impressão do banco que a prévia guarda: o identificador do cluster (`pg_control_system`, que o
 * Postgres libera a todos por padrão), o oid e o nome do banco. Todo banco do Railway se chama
 * `railway`; um banco restaurado em outro cluster também muda a impressão.
 */
const FINGERPRINT = sql`encode(sha256(convert_to(concat_ws(':',
  (select system_identifier::text from pg_control_system()),
  (select oid::text from pg_database where datname=current_database()),
  current_database()),'UTF8')),'hex')`

/**
 * Os donos V1 das criações: as fontes com público físico do domínio `creations` (as seis tabelas
 * V1, as mesmas de `hasLegacyInstitutionalCreationHistoryOn` e do inventário do lote V0).
 */
export const CREATION_ANCHORING_V1_TABLES = SUBJECT_DOMAIN_INVENTORY.creations
  .filter((source) => source.scope === 'audience')
  .map((source) => source.table)

/** Uma fotografia, como o inventário do lote V0: público `adult` é a conta, o resto é perfil. */
export function creationAnchoringSelectionSql() {
  const v1 = sql.join(
    CREATION_ANCHORING_V1_TABLES.map(
      (table) =>
        sql`select user_id, audience::text as audience, account_id from members.${sql.identifier(table)}`,
    ),
    sql` union all `,
  )
  return sql`with v1 as (${v1}), owners as (
      select user_id, audience,
        case when audience='adult' then 'adult_account' else 'learner_profile' end as subject_kind,
        count(distinct account_id)::bigint as origin_count,
        min(account_id::text) as origin
      from v1 group by user_id, audience
    )
    select o.user_id::text as subject_id, o.subject_kind as kind, o.origin_count,
      exists(select 1 from members.subject_domain_origins d
        where d.subject_kind=o.subject_kind and d.subject_id=o.user_id and d.domain='creations') as creations_origin,
      array(select distinct d.domain from members.subject_domain_origins d
        where d.subject_kind=o.subject_kind and d.subject_id=o.user_id
          and d.domain in ('gamification','curriculum','persona') order by 1) as journey_origins,
      (g.subject_id is not null) as anchored,
      g.creator_account_snapshot_id::text as anchor_creator,
      to_char(g.auth_created_at at time zone 'UTC',${UTC6}) as anchor_birth,
      case when o.subject_kind='learner_profile' then members.learner_profile_creations_closed(o.user_id)
        else ${adultNamespaceClosed(sql.raw('o.user_id'))} end as fenced,
      exists(select 1 from members.creation_subject_erasures e
        where e.subject_kind=o.subject_kind and e.subject_id=o.user_id) as erased,
      (o.subject_kind='learner_profile' and (po.origin='institutional'
        or (cp.profile_id is not null and cp.creator_account_snapshot_id is null)
        or (g.subject_id is not null and g.creator_account_snapshot_id is null))) as school_origin,
      case when o.subject_kind<>'learner_profile' then null when cp.profile_id is null then 'absent'
        else 'family' end as canonical_profile,
      (o.origin_count>1
        or (o.subject_kind='adult_account' and o.origin::uuid<>o.user_id)
        or (g.subject_id is not null and g.creator_account_snapshot_id is distinct from o.origin::uuid)
        or (cp.profile_id is not null and cp.creator_account_snapshot_id is distinct from o.origin::uuid)
        or (kj.user_id is not null and kj.account_id is distinct from o.origin::uuid)) as conflicting,
      exists(select 1 from owners other where other.user_id=o.user_id and other.audience<>o.audience) as same_uuid
    from owners o
    left join members.creation_subject_generations g on g.subject_kind=o.subject_kind and g.subject_id=o.user_id
    left join members.creation_profile_origins po on o.subject_kind='learner_profile' and po.profile_id=o.user_id
    left join members.canonical_learner_profiles cp on o.subject_kind='learner_profile' and cp.profile_id=o.user_id
    left join members.kids_journey_earned kj on o.subject_kind='learner_profile' and kj.user_id=o.user_id
    order by o.subject_kind, o.user_id`
}

/**
 * Depois da virada (09/12/2026): os sujeitos com histórico sem âncora e sem nenhuma linha V1
 * (`unanchoredHistoryWithoutV1Sql`, as fontes de `hasUnanchoredSubjectHistoryOn`), com as mesmas
 * colunas da seleção dos donos V1. Sem linha V1, a origem das contas sai do que o banco guarda com
 * conta: a Jornada Kids, o perfil de gamificação e a linha canônica (mais de uma conta é conflito;
 * a revisão ainda confere cada linha contra os fatos do Auth). O mesmo UUID: o outro tipo também sem
 * âncora com histórico, com âncora ou com linhas V1 no outro público.
 */
export function creationAnchoringHistoryOnlySql() {
  const otherV1 = sql.join(
    CREATION_ANCHORING_V1_TABLES.map(
      (table) => sql`exists(select 1 from members.${sql.identifier(table)} v
        where v.user_id=h.user_id and v.audience::text<>h.audience)`,
    ),
    sql` or `,
  )
  return sql`with h as (${unanchoredHistoryWithoutV1Sql()}), accounts as (
      select kj.user_id, h.subject_kind, kj.account_id from members.kids_journey_earned kj
        join h on h.subject_kind='learner_profile' and h.user_id=kj.user_id
      union select gp.user_id, h.subject_kind, gp.account_id from members.gamification_profiles gp
        join h on gp.user_id=h.user_id and gp.audience::text=h.audience
      union select cp.profile_id, h.subject_kind, cp.creator_account_snapshot_id from members.canonical_learner_profiles cp
        join h on h.subject_kind='learner_profile' and h.user_id=cp.profile_id
    )
    select h.user_id::text as subject_id, h.subject_kind as kind,
      exists(select 1 from members.subject_domain_origins d
        where d.subject_kind=h.subject_kind and d.subject_id=h.user_id and d.domain='creations') as creations_origin,
      array(select distinct d.domain from members.subject_domain_origins d
        where d.subject_kind=h.subject_kind and d.subject_id=h.user_id
          and d.domain in ('gamification','curriculum','persona') order by 1) as journey_origins,
      false as anchored, null::text as anchor_creator, null::text as anchor_birth,
      case when h.subject_kind='learner_profile' then members.learner_profile_creations_closed(h.user_id)
        else ${adultNamespaceClosed(sql.raw('h.user_id'))} end as fenced,
      exists(select 1 from members.creation_subject_erasures e
        where e.subject_kind=h.subject_kind and e.subject_id=h.user_id) as erased,
      ${historySchoolOriginSql('h')} as school_origin,
      case when h.subject_kind<>'learner_profile' then null
        when exists(select 1 from members.canonical_learner_profiles cp where cp.profile_id=h.user_id) then 'family'
        else 'absent' end as canonical_profile,
      ((select count(distinct a.account_id) from accounts a
          where a.user_id=h.user_id and a.subject_kind=h.subject_kind and a.account_id is not null)>1
        or (h.subject_kind='adult_account' and exists(select 1 from accounts a
          where a.user_id=h.user_id and a.subject_kind=h.subject_kind and a.account_id<>h.user_id))) as conflicting,
      (exists(select 1 from h other where other.user_id=h.user_id and other.subject_kind<>h.subject_kind)
        or exists(select 1 from members.creation_subject_generations g
          where g.subject_id=h.user_id and g.subject_kind<>h.subject_kind)
        or ${otherV1}) as same_uuid
    from h
    order by h.subject_kind, h.user_id`
}

/** Em `canonical`, o sujeito não pode ter nenhuma linha V1 das criações no próprio público. */
function v1RowsOfSql(subject: LearningSubject) {
  const id = creationAnchoringSubjectId(subject),
    audience = subject.kind === 'adult_account' ? 'adult' : 'kids'
  return sql.join(
    CREATION_ANCHORING_V1_TABLES.map(
      (table) => sql`exists(select 1 from members.${sql.identifier(table)} v
        where v.user_id=${id}::uuid and v.audience=${audience})`,
    ),
    sql` or `,
  )
}

function flag(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new Error('Estado ausente na seleção.')
  return value
}
function text(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Texto ausente na seleção.')
  return value
}
function domains(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(text)
  // postgres.js devolve text[] como array; um literal `{a,b}` cobre drivers sem o parser.
  if (typeof value === 'string')
    return value
      .replace(/^\{|\}$/g, '')
      .split(',')
      .filter(Boolean)
  throw new Error('Domínios ausentes na seleção.')
}

/** Primeira regra que vale, nesta ordem. Só banco: os fatos do Auth vêm depois, na prévia. */
function skipOf(row: Row): CreationAnchoringSkip | null {
  if (flag(row.fenced)) return 'fenced'
  if (flag(row.erased)) return 'erased'
  if (flag(row.school_origin)) return 'school_origin'
  if (flag(row.conflicting)) return 'conflicting_origin'
  if (flag(row.same_uuid)) return 'same_uuid'
  return null
}

export async function readCreationAnchoringSelection(
  db: Database,
): Promise<CreationAnchoringSelection> {
  return db.transaction(
    async (tx) => {
      await tx.execute(sql`set local time zone 'UTC'`)
      const [meta] = await tx.execute<Row>(sql`select current_database() as database,
        ${FINGERPRINT} as fingerprint,
        to_char(now() at time zone 'UTC',${UTC6}) as taken_at,
        (select mode from members.creation_source_controls where id='creations') as mode`)
      const mode = meta?.mode
      const rows = Array.from(await tx.execute<Row>(creationAnchoringSelectionSql()))
      const historyRows = Array.from(await tx.execute<Row>(creationAnchoringHistoryOnlySql()))
      const all: LearningSubject[] = [],
        historyOnly: LearningSubject[] = [],
        anchored: LearningSubject[] = [],
        candidates: CreationAnchoringCandidate[] = [],
        skipped: CreationAnchoringSelection['skipped'] = []
      for (const [row, v1] of [
        ...rows.map((entry) => [entry, true] as const),
        ...historyRows.map((entry) => [entry, false] as const),
      ]) {
        const id = text(row.subject_id)
        const subject: LearningSubject =
          row.kind === 'adult_account'
            ? { kind: 'adult_account', accountId: id }
            : { kind: 'learner_profile', profileId: id }
        if (v1) all.push(subject)
        else historyOnly.push(subject)
        if (flag(row.creations_origin)) {
          anchored.push(subject)
          continue
        }
        // Depois da ativação, o dono V1 sem a origem creations ficou fora da importação: a âncora
        // agora deixaria o V1 dele de fora para sempre. Só o sujeito sem nenhuma linha V1 segue.
        const skip = skipOf(row) ?? (v1 && mode === 'canonical' ? 'canonical_v1_history' : null)
        if (skip) {
          skipped.push({ subject, reason: skip })
          continue
        }
        const canonical = row.canonical_profile
        candidates.push({
          subject,
          domains: creationAnchoringDomains(domains(row.journey_origins)),
          anchor: flag(row.anchored)
            ? {
                creatorAccountSnapshotId:
                  typeof row.anchor_creator === 'string' ? row.anchor_creator : null,
                authCreatedAtUTC6: text(row.anchor_birth),
              }
            : null,
          canonicalProfile: canonical === 'family' || canonical === 'absent' ? canonical : null,
        })
      }
      return CreationAnchoringSelectionSchema.parse({
        database: text(meta?.database),
        databaseFingerprint: text(meta?.fingerprint),
        takenAt: text(meta?.taken_at),
        sourceMode: mode === 'legacy' || mode === 'frozen' || mode === 'canonical' ? mode : null,
        owners: splitByKind(all),
        historyOnly: splitByKind(historyOnly),
        alreadyAnchored: splitByKind(anchored),
        candidates,
        skipped,
      })
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
}

/**
 * Os cortes não abortados do freeze ATUAL (lote V7a: só os da pausa de agora contam). Numa virada
 * de verdade, a volta ao legado exige todo corte do freeze abortado, então nada muda; um corte de
 * outro freeze (ativado e desfeito por um atalho de banco descartável) não fecha a ancoragem.
 */
const CURRENT_FREEZE_CUTS = sql`select count(*)::int from members.creation_source_cuts c
  join members.creation_source_controls s on s.id='creations' and s.operation_id=c.freeze_operation_id
  where c.state<>'aborted'`

export class DrizzleCreationSubjectAnchoringStore implements CreationSubjectAnchoringStore {
  constructor(private readonly db: Database) {}
  select() {
    return readCreationAnchoringSelection(this.db)
  }
  async sourceState() {
    const [row] = await this.db.execute<Row>(sql`select current_database() as database,
      ${FINGERPRINT} as fingerprint,
      (select mode from members.creation_source_controls where id='creations') as mode,
      (${CURRENT_FREEZE_CUTS}) as started,
      (extract(epoch from current_setting('deadlock_timeout')::interval)*1000)::int as deadlock_ms`)
    return {
      database: text(row?.database),
      databaseFingerprint: text(row?.fingerprint),
      mode: typeof row?.mode === 'string' ? row.mode : null,
      startedCuts: Number(row?.started ?? 0),
      deadlockTimeoutMs: Number(row?.deadlock_ms ?? 0),
    }
  }
  /**
   * Depois de conta, perfil, cota e gamificação; a mesma trava compartilhada do gatilho 0219. Em
   * `canonical`, as linhas V1 do sujeito são lidas aqui, sob essas travas: a fonte não sai de
   * `canonical` sem a trava exclusiva (a desativação) e o gatilho 0219 recusa gravar no V1 fora do
   * legado, então nenhuma linha V1 aparece até o fim da transação. Depois vêm as tabelas em SHARE, e
   * o snapshot de `creations` (com as seis tabelas V1) ainda tem de ser o da prévia.
   */
  async assertSourceOn(
    tx: ConversationHistoryTransaction,
    before: () => Promise<void>,
    subject: LearningSubject,
  ) {
    await before()
    await tx.execute(
      sql`select pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations',0))`,
    )
    await before()
    const [control] = await tx.execute<Row>(
      sql`select mode from members.creation_source_controls where id='creations' for share`,
    )
    await before()
    const [cuts] = await tx.execute<Row>(sql`select (${CURRENT_FREEZE_CUTS}) as started`)
    const mode = typeof control?.mode === 'string' ? control.mode : null
    const refusal = creationAnchoringModeRefusal(mode, Number(cuts?.started ?? 0))
    if (refusal) throw new CreationAnchoringSourceClosedError(refusal)
    if (mode !== 'canonical') return
    await before()
    const [v1] = await tx.execute<Row>(sql`select (${v1RowsOfSql(subject)}) as present`)
    const subjectRefusal = creationAnchoringSubjectRefusal(mode, flag(v1?.present))
    if (subjectRefusal) throw new CreationAnchoringSubjectRefusedError(subjectRefusal)
  }
}
