import { Sha256Schema } from '@sistemazero/core/contracts'
import { sha256Hex } from '@sistemazero/core/security'
import {
  type SubjectFinancialFactsTarget,
  SubjectFinancialFactsTargetSchema,
} from '@sistemazero/core/subject-financial-facts'
import { and, eq, gt, isNull, or, sql } from 'drizzle-orm'
import { licenseCoverage } from '../../../domain/access-rights/access-decision'
import {
  type CohortCapture,
  CohortCaptureSchema,
  type CohortScope,
  type CurrentCohortEvidence,
  type CurrentCohortWindow,
  cohortCaptureHash,
  cohortRecordHasCurrentLifecycle,
} from '../../../domain/gamification/current-cohort'
import { localDateSaoPaulo } from '../../../domain/gamification/gamification'
import { monthBoundsUtc, weeklyPeriodKey } from '../../../domain/gamification/missions'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type { QualifiedCohortRead } from '../../../domain/ports/gamification-cohort.port'
import { canonicalJson } from '../../../domain/shared/stable-json'
import { readProfileGrantEvidenceBatchOn } from './access-rights.repository'
import { adultNamespaceClosed } from './adult-namespace-lifecycle'
import type { Database } from './db'
import { readCohortLicenseSupportOn } from './gamification-cohort-license.sql'
import { rankingXpSourceOn } from './gamification-ranking-xp.sql'
import { institutionalProfileProvenance } from './institutional-profile-provenance'
import { gamificationProfiles, leagueMembership, parentControls } from './schema'

export type CohortReadTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export type CohortPhysicalKey = Readonly<{
  physicalAudience: 'kids' | 'adult'
  userId: string
  accountId: string | null
}>
export type CohortDomainOrigin = Readonly<{
  key: CohortPhysicalKey
  target: SubjectFinancialFactsTarget
  originHash: string
}>
/** Adapter local obrigatório: prova persistida gamification, nunca inferida de222/audiência/data. */
export interface CohortDomainOriginsReader {
  readOn(
    tx: CohortReadTransaction,
    keys: readonly CohortPhysicalKey[],
    beforeSql: () => Promise<void>,
  ): Promise<readonly CohortDomainOrigin[]>
}
const keyText = (key: CohortPhysicalKey) => `${key.physicalAudience}:${key.userId}:${key.accountId}`
type PhysicalRow = {
  userId: string
  accountId: string | null
  id: string
  profileAccountId: string | null
  profileId: string | null
}

const COHORT_PAGE_SIZE = 200

/** Captura completa no snapshot do chamador. O tamanho da página não limita a população. */
export async function captureGamificationCohortOn(
  tx: CohortReadTransaction,
  scope: CohortScope,
  window: CurrentCohortWindow,
  origins: CohortDomainOriginsReader,
  beforeSql: () => Promise<void>,
  snapshot?: string | null,
): Promise<CohortCapture> {
  let xpSnapshot =
    snapshot ??
    (scope.kind === 'ranking' && scope.xpSnapshot.kind === 'replay' ? scope.xpSnapshot.value : null)
  if (scope.kind === 'ranking' && xpSnapshot === null) {
    await beforeSql()
    const [row] = await tx.execute<{ value: string }>(
      sql`select pg_current_snapshot()::text as value`,
    )
    if (!row) return window.fail()
    xpSnapshot = row.value
  }
  const candidates: CohortCapture['candidates'][number][] = []
  let after: string | null = null
  while (true) {
    await beforeSql()
    let rows: PhysicalRow[]
    if (scope.kind === 'ranking') {
      const { xpAfterSnapshot, snapshotXp } = rankingXpSourceOn(tx, scope.audience, xpSnapshot)
      const month = monthBoundsUtc(scope.monthKey)
      const viewer = window.viewer.identity
      // A população é a do mês e do snapshot do cursor. Nenhum XP de outro mês
      // entra na seleção, mesmo quando o saldo vitalício do perfil é positivo.
      const scored = sql`exists (
        select 1 from members.xp_events e
        where e.user_id=${gamificationProfiles.userId} and e.audience=${scope.audience}
          and e.created_at>=${month.from.toISOString()}::timestamptz
          and e.created_at<${month.to.toISOString()}::timestamptz
          and pg_visible_in_snapshot(e.transaction_id,${xpSnapshot}::pg_snapshot)
        having sum(e.amount)>0)`
      // Uma linha histórica de outro perfil ainda sem classificação não é
      // participante. A origem, a geração e o vínculo canônico são requisitos
      // de entrada. Abaixo, os recibos e a integridade das três provas continuam
      // obrigatórios. O próprio perfil nunca pode escapar da conferência.
      const classifiedPeer =
        viewer.kind === 'learner_profile'
          ? sql`(
        ${gamificationProfiles.userId}=${viewer.profileId}::uuid or (
          exists (select 1 from members.subject_domain_origins d where d.subject_kind='learner_profile'
            and d.subject_id=${gamificationProfiles.userId} and d.domain='gamification')
          and exists (select 1 from members.creation_subject_generations g
            where g.subject_kind='learner_profile' and g.subject_id=${gamificationProfiles.userId})
          and exists (select 1 from members.canonical_learner_profiles p
            where p.profile_id=${gamificationProfiles.userId} and p.deleted_at is null)
        ))`
          : undefined
      const query = tx
        .select({
          userId: gamificationProfiles.userId,
          accountId: gamificationProfiles.accountId,
          id: gamificationProfiles.id,
          profileAccountId: gamificationProfiles.accountId,
          profileId: gamificationProfiles.id,
        })
        .from(gamificationProfiles)
      const statement = xpAfterSnapshot
        ? query.leftJoin(xpAfterSnapshot, eq(xpAfterSnapshot.userId, gamificationProfiles.userId))
        : query
      rows = await statement
        .where(
          and(
            eq(gamificationProfiles.audience, scope.audience),
            eq(gamificationProfiles.privileged, false),
            gt(snapshotXp, 0),
            scored,
            classifiedPeer,
            scope.audience === 'kids'
              ? sql`${gamificationProfiles.userId} not in (select ${parentControls.userId} from ${parentControls} where ${parentControls.ranking}=false)`
              : undefined,
            after ? gt(gamificationProfiles.userId, after) : undefined,
          ),
        )
        .orderBy(gamificationProfiles.userId)
        .limit(COHORT_PAGE_SIZE)
    } else {
      const currentWeek = weeklyPeriodKey(localDateSaoPaulo(new Date(window.assertCurrent())))
      rows = await tx
        .select({
          userId: leagueMembership.userId,
          accountId: leagueMembership.accountId,
          id: leagueMembership.id,
          profileAccountId: gamificationProfiles.accountId,
          profileId: gamificationProfiles.id,
        })
        .from(leagueMembership)
        .leftJoin(
          gamificationProfiles,
          and(
            eq(gamificationProfiles.userId, leagueMembership.userId),
            eq(gamificationProfiles.audience, scope.audience),
          ),
        )
        .where(
          and(
            eq(leagueMembership.audience, scope.audience),
            eq(leagueMembership.weekKey, scope.weekKey),
            eq(leagueMembership.tier, scope.tier),
            scope.weekKey === currentWeek
              ? scope.audience === 'kids'
                ? sql`${leagueMembership.userId} not in (select ${parentControls.userId} from ${parentControls} where ${parentControls.ranking}=false)`
                : undefined
              : undefined,
            or(isNull(gamificationProfiles.userId), eq(gamificationProfiles.privileged, false)),
            after ? gt(leagueMembership.userId, after) : undefined,
          ),
        )
        .orderBy(leagueMembership.userId)
        .limit(COHORT_PAGE_SIZE)
    }
    window.assertCurrent()
    if (rows.length === 0) break
    const keys = rows.map((row) => ({
        physicalAudience: scope.audience,
        userId: row.userId,
        accountId: row.accountId,
      })),
      proofs = await origins.readOn(tx, keys, beforeSql)
    window.assertCurrent()
    const byKey = new Map(proofs.map((proof) => [keyText(proof.key), proof]))
    if (proofs.length !== rows.length || byKey.size !== proofs.length)
      throw new LearningSubjectClassificationRequiredError()
    for (const row of rows) {
      const key = {
          physicalAudience: scope.audience,
          userId: row.userId,
          accountId: row.accountId,
        },
        proof = byKey.get(keyText(key))
      if (!proof) throw new LearningSubjectClassificationRequiredError()
      const target = SubjectFinancialFactsTargetSchema.parse(proof.target),
        identity = target.identity,
        id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
        origin =
          identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId
      if (
        id !== row.userId ||
        origin !== row.accountId ||
        (identity.kind === 'adult_account' ? 'adult' : 'kids') !== scope.audience ||
        (row.profileAccountId !== null && row.profileAccountId !== origin)
      )
        throw new LearningSubjectClassificationRequiredError()
      const originHash = Sha256Schema.parse(proof.originHash)
      candidates.push({
        target,
        factsHash: sha256Hex(canonicalJson({ physical: row, originHash })),
      })
    }
    const selected = candidates.slice(-rows.length)
    await beforeSql()
    const invalid =
      await tx.execute(sql`with wanted(kind,id,origin,birth,institution_hash) as (values ${sql.join(
        selected.map(({ target }) => {
          const identity = target.identity
          return sql`(${identity.kind}::text,${identity.kind === 'adult_account' ? identity.accountId : identity.profileId}::uuid,${identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId}::uuid,${target.generationCreatedAt}::text,${identity.kind === 'learner_profile' && identity.creatorAccountSnapshotId === null ? institutionalProfileProvenance(identity, target.generationCreatedAt).institutionOriginSha256 : null}::text)`
        }),
        sql`, `,
      )}) select 1 from wanted w left join members.creation_subject_generations g on g.subject_kind=w.kind and g.subject_id=w.id
      left join members.canonical_learner_profiles p on w.kind='learner_profile' and p.profile_id=w.id
      where g.subject_id is null or g.creator_account_snapshot_id is distinct from w.origin
      or (w.kind='learner_profile' and (p.profile_id is null or p.creator_account_snapshot_id is distinct from w.origin))
      or to_char(g.auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') is distinct from w.birth
      or (w.origin is null and (w.kind<>'learner_profile' or g.institution_origin_sha256 is distinct from w.institution_hash or p.institution_origin_sha256 is distinct from w.institution_hash))
      or g.generation_hash is distinct from encode(sha256(convert_to(case when g.creator_account_snapshot_id is null then
        jsonb_build_array('creation-subject-generation-institution-v1',g.subject_kind,g.subject_id,g.institution_origin_sha256,to_char(g.auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))
        else jsonb_build_array('creation-subject-generation-v1',g.subject_kind,g.subject_id,g.creator_account_snapshot_id,to_char(g.auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')) end::text,'UTF8')),'hex') limit 1`)
    if (invalid.length) throw new LearningSubjectClassificationRequiredError()
    const last = rows.at(-1)
    if (!last || (after !== null && last.userId <= after)) return window.fail()
    // As duas consultas já aplicam todos os filtros antes do LIMIT. Na mesma
    // leitura repetível, uma página curta encerra a captura. Evitar refazer a
    // soma de XP e as provas só para descobrir que a próxima página está vazia.
    if (rows.length < COHORT_PAGE_SIZE) break
    after = last.userId
  }
  const body = { scope, xpSnapshot, candidates }
  window.assertCurrent()
  return CohortCaptureSchema.parse({ ...body, fingerprint: cohortCaptureHash(body) })
}

/** Único ponto de revalidação final; cálculos futuros precisam permanecer NESTA mesma RR. */
export async function withQualifiedGamificationCohortOn<T>(
  tx: CohortReadTransaction,
  evidence: CurrentCohortEvidence,
  origins: CohortDomainOriginsReader,
  beforeSql: () => Promise<void>,
  work: (facts: QualifiedCohortRead) => Promise<T>,
): Promise<T> {
  evidence.assertCurrent()
  const window = evidence.window,
    original = evidence.capture,
    current = await captureGamificationCohortOn(
      tx,
      original.scope,
      window,
      origins,
      beforeSql,
      original.xpSnapshot,
    )
  if (current.fingerprint !== original.fingerprint) return window.fail()
  const viewer = window.viewer,
    identities = current.candidates.map((row) => row.target.identity),
    closed = new Set<string>()
  // Somente namespace adulto próprio; A de criança nunca passa por esta cerca.
  const adults = [
    ...new Set(
      [...identities, viewer.identity].flatMap((identity) =>
        identity.kind === 'adult_account' ? [identity.accountId] : [],
      ),
    ),
  ]
  for (let start = 0; start < adults.length; start += 200) {
    const ids = adults.slice(start, start + 200)
    await beforeSql()
    const rows = await tx.execute<{ id: string; closed: boolean }>(
      sql`select k.id,${adultNamespaceClosed(sql`k.id`)} as closed from unnest(array[${sql.join(
        ids.map((id) => sql`${id}::uuid`),
        sql`, `,
      )}]::uuid[]) k(id)`,
    )
    for (const row of rows) if (row.closed) closed.add(`adult_account:${row.id}`)
  }
  const children = [
    ...new Set(
      [...identities, viewer.identity].flatMap((identity) =>
        identity.kind === 'learner_profile' ? [identity.profileId] : [],
      ),
    ),
  ]
  for (let start = 0; start < children.length; start += 200) {
    const ids = children.slice(start, start + 200)
    await beforeSql()
    const rows = await tx.execute<{ id: string }>(
      sql`select profile_id as id from members.canonical_learner_profiles where profile_id in (${sql.join(
        ids.map((id) => sql`${id}::uuid`),
        sql`, `,
      )}) and deleted_at is not null`,
    )
    for (const row of rows) closed.add(`learner_profile:${row.id}`)
  }
  const viewerKey =
    viewer.identity.kind === 'adult_account'
      ? `adult_account:${viewer.identity.accountId}`
      : `learner_profile:${viewer.identity.profileId}`
  if (closed.has(viewerKey)) return window.fail()
  const recordIsCurrent = (record: CurrentCohortEvidence['records'][number]) => {
    const identity = record.target.identity,
      key =
        identity.kind === 'adult_account'
          ? `adult_account:${identity.accountId}`
          : `learner_profile:${identity.profileId}`
    return (
      !closed.has(key) &&
      cohortRecordHasCurrentLifecycle(record) &&
      !(
        record.result.state === 'observed' &&
        record.result.financialOrigin.state === 'known' &&
        record.result.financialOrigin.kind === 'family_legacy' &&
        record.result.financialOrigin.familyState === 'closed'
      )
    )
  }
  const accounts = new Set<string>()
  if (viewer.financialOrigin.accountId !== null) accounts.add(viewer.financialOrigin.accountId)
  for (const record of evidence.records)
    if (
      recordIsCurrent(record) &&
      record.result.state === 'observed' &&
      record.result.financialOrigin.state === 'known' &&
      record.result.financialOrigin.accountId !== null
    )
      accounts.add(record.result.financialOrigin.accountId)
  const eligible = new Set<string>()
  for (let start = 0, all = [...accounts]; start < all.length; start += 200) {
    const ids = all.slice(start, start + 200)
    await beforeSql()
    const rows = await readCohortLicenseSupportOn(
      tx,
      ids,
      original.scope.audience,
      new Date(window.assertCurrent()),
    )
    for (const row of rows) {
      if (row.audienceUntil !== null) window.narrow(row.audienceUntil)
      if (row.fullPlanUntil !== null) window.narrow(row.fullPlanUntil)
      eligible.add(row.accountId)
    }
  }
  const allocated = new Set<string>()
  if (original.scope.audience === 'kids') {
    // Uma conta antiga pode coexistir com uma vaga do pacote novo. Para esses
    // perfis a compra precisa pertencer à família atual e estar alocada ao perfil.
    const targetsByFamily = new Map<string, string | null>()
    for (const record of evidence.records) {
      if (
        !recordIsCurrent(record) ||
        record.result.state !== 'observed' ||
        record.target.identity.kind !== 'learner_profile'
      )
        continue
      const origin = record.result.financialOrigin
      if (origin.state !== 'known') continue
      const id = record.target.identity.profileId
      if (origin.accountId === null) targetsByFamily.set(id, null)
      else if (origin.kind === 'family_legacy' && !eligible.has(origin.accountId))
        targetsByFamily.set(id, origin.familyId)
    }
    if (viewer.identity.kind === 'learner_profile') {
      const { accountId, familyId } = viewer.financialOrigin
      if (accountId === null) targetsByFamily.set(viewer.identity.profileId, null)
      else if (familyId && !eligible.has(accountId))
        targetsByFamily.set(viewer.identity.profileId, familyId)
    }
    const targets = [...targetsByFamily.keys()]
    for (let start = 0; start < targets.length; start += 200) {
      const grants = await readProfileGrantEvidenceBatchOn(
        tx,
        targets.slice(start, start + 200),
        beforeSql,
      )
      for (const [id, inventory] of grants) {
        // Plano geral positivo, não uma matrícula institucional, um trabalho em continuidade ou o pagador do responsável.
        const selection = {
          profileId: id,
          resource: { kind: 'digital_catalog' as const, audience: 'family' as const },
          action: 'read' as const,
        }
        const familyId = targetsByFamily.get(id)
        if (familyId === undefined) return window.fail()
        const coverage = licenseCoverage(
          selection,
          inventory.filter((item) =>
            familyId === null
              ? ['purchase', 'scholarship', 'manual'].includes(item.grant.source.kind) &&
                item.grant.beneficiary.kind !== 'institution'
              : item.grant.source.kind === 'purchase' &&
                item.grant.beneficiary.kind === 'family' &&
                item.grant.beneficiary.familyId === familyId,
          ),
          new Date(window.assertCurrent()),
        )
        if (coverage.state === 'unavailable') return window.fail()
        if (coverage.state === 'covered') {
          if (coverage.validUntil !== null)
            window.narrow(new Date(coverage.validUntil).toISOString())
          allocated.add(id)
        }
      }
    }
  }
  const participants = evidence.records.map((record) => {
    const result = record.result
    if (!recordIsCurrent(record) || result.state !== 'observed')
      return { target: record.target, financialAccountId: null, state: 'not_current' as const }
    if (result.financialOrigin.state !== 'known') return window.fail()
    const payer = result.financialOrigin.accountId
    return {
      target: record.target,
      financialAccountId: payer,
      state:
        (payer !== null && eligible.has(payer)) ||
        (record.target.identity.kind === 'learner_profile' &&
          allocated.has(record.target.identity.profileId))
          ? ('eligible' as const)
          : ('not_eligible' as const),
    }
  })
  const facts = {
    capture: current,
    participants,
    viewer: {
      financialAccountId: viewer.financialOrigin.accountId,
      eligible:
        (viewer.financialOrigin.accountId !== null &&
          eligible.has(viewer.financialOrigin.accountId)) ||
        (viewer.identity.kind === 'learner_profile' && allocated.has(viewer.identity.profileId)),
    },
  }
  evidence.assertCurrent()
  const result = await work(facts)
  evidence.assertCurrent()
  return result
}
