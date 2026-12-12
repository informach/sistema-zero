import {
  type AccessAction,
  AccessGrantSchema,
  type ResourceRef,
  ResourceRefSchema,
} from '@sistemazero/core/access-rights'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { ValidationError } from '@sistemazero/core/errors'
import { FAMILY_DEPENDENCY_FACTS_MAX } from '@sistemazero/core/family-continuity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, desc, eq, inArray, lt, or, sql } from 'drizzle-orm'
import { FamilyDependencyUnavailableError } from '../../../domain/access-rights/family-dependency.errors'
import type { FamilyDependencySnapshot } from '../../../domain/access-rights/family-dependency-snapshot'
import { stableAccessId } from '../../../domain/access-rights/stable-id'
import { projectWorkContinuity } from '../../../domain/access-rights/work-continuity'
import { WorkContinuityAuthorization } from '../../../domain/access-rights/work-continuity-authorization'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import { EntitlementConflictError } from '../../../domain/entitlement/entitlement.errors'
import type {
  AccessRightsOperations,
  ContinuityCandidate,
  ContinuityIssue,
  FamilyAccessSources,
  ManualGrantCommand,
  ManualRevokeCommand,
  ProfileAccessState,
  WorkStartRow,
} from '../../../domain/ports/access-rights-operations.port'
import type { CurrentFamilyDependencyReader } from '../../../domain/ports/current-family-dependency.port'
import { accessResourceCoverageSql } from './access-resource-coverage'
import { applyAccessSourceInTransaction } from './access-rights.repository'
import { withAccessRightsAdminContext } from './access-rights-admin-context'
import { finish, lockAccessOperations, lockSource, replay } from './access-source-ledger'
import { accessSqlBudget } from './access-sql-budget'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import type { Database } from './db'
import {
  familyDependencyRevisionFloorSql,
  familyDependentSourcePredicate,
} from './family-dependency-state'
import { legacySourceCurrentPredicate, lockCurrentLegacySource } from './legacy-access-source-state'
import {
  accessDecisionAudit,
  accessGrantSources,
  accessGrants,
  accessManualSources,
  accessShadowObservations,
  accessSourceEndings,
  accessWorkContinuity,
  accessWorkStarts,
  activityGuardianDemos,
  entitlements,
  profileAllocations,
} from './schema'
import { workGrantRevocationSql } from './work-continuity-context'

export const MANUAL_ACCESS_POLICY = 'manual-access-v1'

const ms = (column: unknown) => sql<number>`(extract(epoch from ${column}) * 1000)::float8`
const iso = (value: Date | null | undefined) => value?.toISOString() ?? null

/** Operação da equipe, continuidade, sombra e inventário. Sem leitura de outro schema. */
/** Teto de direitos lidos na ficha da família (o mesmo do estado do perfil). */
const FAMILY_GRANTS_LIMIT = 500

export class DrizzleAccessRightsOperationsRepository implements AccessRightsOperations {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
    private readonly currentDependency?: CurrentFamilyDependencyReader,
  ) {}

  async grantManual(command: ManualGrantCommand, now: Date) {
    const sourceId = stableAccessId('manual-source', command.operationId)
    const grantId = stableAccessId('manual-grant', command.operationId)
    const conflict = () =>
      new EntitlementConflictError('Esta operação já foi usada com outro comando.')
    return withAccessRightsAdminContext(
      this.db,
      command.authorization,
      command.actorUserId,
      'grant_manual',
      this.clock,
      async (tx) => {
        await lockAccessOperations(tx, [command.operationId])
        await lockSource(tx, { kind: 'manual', id: sourceId })
        // Retry da mesma operação (resposta perdida): o início gravado vale, não o relógio de agora.
        const [existing] = await tx
          .select()
          .from(accessManualSources)
          .where(eq(accessManualSources.sourceId, sourceId))
        if (existing) {
          const [stored] = await tx.select().from(accessGrants).where(eq(accessGrants.id, grantId))
          if (
            !stored ||
            existing.profileId !== command.profileId ||
            existing.createdBy !== command.actorUserId ||
            existing.reason !== command.reason ||
            JSON.stringify(stored.resource) !== JSON.stringify(command.resource) ||
            JSON.stringify(stored.actions) !== JSON.stringify(command.actions) ||
            (stored.endsAt?.getTime() ?? null) !== (command.endsAt?.getTime() ?? null)
          )
            throw conflict()
          return { operationId: command.operationId, version: 1, sourceId, grantId }
        }
        // Historical ACK is independent of the current clock. A new command still
        // requires a future, bounded period, under the same source lock as INSERT.
        const oneYear = new Date(now)
        oneYear.setUTCFullYear(oneYear.getUTCFullYear() + 1)
        if (
          !command.endsAt ||
          command.endsAt.getTime() <= now.getTime() ||
          command.endsAt.getTime() > oneYear.getTime()
        )
          throw new ValidationError('O prazo da concessão manual deve terminar em até um ano.')
        const receipt = await applyAccessSourceInTransaction(
          tx,
          {
            operationId: command.operationId,
            expectedVersion: 0,
            source: { kind: 'manual', id: sourceId, version: 1 },
            beneficiary: { kind: 'profile', profileId: command.profileId },
            profileCapacity: null,
            state: 'confirmed',
            grants: [
              AccessGrantSchema.parse({
                id: grantId,
                beneficiary: { kind: 'profile', profileId: command.profileId },
                source: { kind: 'manual', id: sourceId, version: 1 },
                resource: command.resource,
                actions: [...command.actions],
                startsAt: command.startsAt.toISOString(),
                endsAt: iso(command.endsAt),
                policyVersion: MANUAL_ACCESS_POLICY,
                status: 'active',
              }),
            ],
          },
          now,
        )
        await tx
          .insert(accessManualSources)
          .values({
            sourceId,
            profileId: command.profileId,
            reason: command.reason,
            createdBy: command.actorUserId,
            createdAt: now,
          })
          .onConflictDoNothing()
        const [row] = await tx
          .select()
          .from(accessManualSources)
          .where(eq(accessManualSources.sourceId, sourceId))
        if (
          !row ||
          row.profileId !== command.profileId ||
          row.createdBy !== command.actorUserId ||
          row.reason !== command.reason
        )
          throw conflict()
        return { ...receipt, sourceId, grantId }
      },
    )
  }

  async revokeManual(command: ManualRevokeCommand, now: Date) {
    const sourceOperationId = stableAccessId('manual-revoke-source-operation', command.operationId),
      hash = sha256Hex(
        JSON.stringify({
          kind: 'manual-revoke',
          operationId: command.operationId,
          sourceId: command.sourceId,
          actorUserId: command.actorUserId,
          reason: command.reason,
          cause: command.cause,
        }),
      )
    return withAccessRightsAdminContext(
      this.db,
      command.authorization,
      command.actorUserId,
      'revoke_manual',
      this.clock,
      async (tx) => {
        await lockAccessOperations(tx, [command.operationId, sourceOperationId])
        const prior = await replay(tx, command.operationId, hash)
        if (prior) return prior
        await lockSource(tx, { kind: 'manual', id: command.sourceId })
        const [manual] = await tx
          .select()
          .from(accessManualSources)
          .where(eq(accessManualSources.sourceId, command.sourceId))
          .for('update')
        if (!manual) throw new ContentNotFoundError('Concessão manual não encontrada.')
        const [source] = await tx
          .select()
          .from(accessGrantSources)
          .where(
            and(eq(accessGrantSources.kind, 'manual'), eq(accessGrantSources.id, command.sourceId)),
          )
        if (!source) throw new ContentNotFoundError('Concessão manual não encontrada.')
        if (manual.revokedAt) {
          const [ending] = await tx
            .select({ cause: accessSourceEndings.cause })
            .from(accessSourceEndings)
            .where(
              and(
                eq(accessSourceEndings.sourceKind, 'manual'),
                eq(accessSourceEndings.sourceId, command.sourceId),
              ),
            )
          if (
            manual.revokedBy === command.actorUserId &&
            manual.revokeReason === command.reason &&
            ending?.cause === command.cause
          )
            return finish(tx, command.operationId, hash, source.version, now)
          if (!(ending?.cause === 'commercial_end' && command.cause === 'security_revoked'))
            throw new EntitlementConflictError('Esta concessão já foi revogada.')
        }
        const receipt = await applyAccessSourceInTransaction(
          tx,
          {
            operationId: sourceOperationId,
            expectedVersion: source.version,
            source: { kind: 'manual', id: command.sourceId, version: source.version + 1 },
            beneficiary: { kind: 'profile', profileId: manual.profileId },
            profileCapacity: null,
            state: 'revoked',
            endCause: command.cause,
            grants: [],
          },
          now,
        )
        await tx
          .update(accessManualSources)
          .set({ revokedAt: now, revokedBy: command.actorUserId, revokeReason: command.reason })
          .where(eq(accessManualSources.sourceId, command.sourceId))
        return finish(tx, command.operationId, hash, receipt.version, now)
      },
    )
  }

  /** Fontes com a família como beneficiária, os direitos delas e a vaga de cada criança. */
  async familySources(familyId: string): Promise<FamilyAccessSources> {
    const sources = await this.db
      .select()
      .from(accessGrantSources)
      .where(
        and(
          eq(accessGrantSources.beneficiaryKind, 'family'),
          eq(accessGrantSources.beneficiaryId, familyId),
        ),
      )
      .orderBy(desc(accessGrantSources.updatedAt))
      .limit(200)
    const keys = sources.map((row) =>
      and(eq(accessGrants.sourceKind, row.kind), eq(accessGrants.sourceId, row.id)),
    )
    const [grants, endings, allocations] = sources.length
      ? await Promise.all([
          this.db
            .select()
            .from(accessGrants)
            .where(or(...keys))
            .orderBy(desc(accessGrants.startsAt))
            .limit(FAMILY_GRANTS_LIMIT + 1),
          this.db
            .select()
            .from(accessSourceEndings)
            .where(
              or(
                ...sources.map((row) =>
                  and(
                    eq(accessSourceEndings.sourceKind, row.kind),
                    eq(accessSourceEndings.sourceId, row.id),
                  ),
                ),
              ),
            ),
          this.db
            .select()
            .from(profileAllocations)
            .where(
              and(
                eq(profileAllocations.beneficiaryKind, 'family'),
                eq(profileAllocations.beneficiaryId, familyId),
              ),
            )
            .orderBy(desc(profileAllocations.startsAt))
            .limit(200),
        ])
      : [[], [], []]
    return {
      familyId,
      truncated: grants.length > FAMILY_GRANTS_LIMIT || sources.length >= 200,
      sources: sources.map((row) => {
        const ending = endings.find(
          (item) => item.sourceKind === row.kind && item.sourceId === row.id,
        )
        return {
          kind: row.kind,
          id: row.id,
          version: row.version,
          state: row.state,
          profileCapacity: row.profileCapacity,
          updatedAt: row.updatedAt.toISOString(),
          ending: ending ? { cause: ending.cause, endedAt: ending.endedAt.toISOString() } : null,
        }
      }),
      grants: grants.slice(0, FAMILY_GRANTS_LIMIT).map((row) => ({
        id: row.id,
        source: { kind: row.sourceKind, id: row.sourceId, version: row.sourceVersion },
        resource: row.resource,
        actions: row.actions,
        startsAt: row.startsAt.toISOString(),
        endsAt: iso(row.endsAt),
        status: row.status,
      })),
      allocations: allocations.map((row) => ({
        profileId: row.profileId,
        source: { kind: row.sourceKind, id: row.sourceId },
        state: row.state,
        startsAt: row.startsAt.toISOString(),
        endsAt: iso(row.endsAt),
      })),
    }
  }

  /** Estado do perfil para a equipe: fontes, concessões, alocações, continuidade e decisões. */
  async profileState(profileId: string): Promise<ProfileAccessState> {
    const allocations = await this.db
      .select()
      .from(profileAllocations)
      .where(eq(profileAllocations.profileId, profileId))
      .orderBy(desc(profileAllocations.startsAt))
      .limit(200)
    const sources = await this.db
      .select()
      .from(accessGrantSources)
      .where(
        or(
          and(
            eq(accessGrantSources.beneficiaryKind, 'profile'),
            eq(accessGrantSources.beneficiaryId, profileId),
          ),
          allocations.length
            ? or(
                ...allocations.map((row) =>
                  and(
                    eq(accessGrantSources.kind, row.sourceKind),
                    eq(accessGrantSources.id, row.sourceId),
                  ),
                ),
              )
            : sql`false`,
        ),
      )
      .orderBy(desc(accessGrantSources.updatedAt))
      .limit(200)
    const grants = sources.length
      ? await this.db
          .select()
          .from(accessGrants)
          .where(
            or(
              ...sources.map((row) =>
                and(eq(accessGrants.sourceKind, row.kind), eq(accessGrants.sourceId, row.id)),
              ),
            ),
          )
          .orderBy(desc(accessGrants.startsAt))
          .limit(500)
      : []
    const endings = sources.length
      ? await this.db
          .select()
          .from(accessSourceEndings)
          .where(
            or(
              ...sources.map((row) =>
                and(
                  eq(accessSourceEndings.sourceKind, row.kind),
                  eq(accessSourceEndings.sourceId, row.id),
                ),
              ),
            ),
          )
      : []
    const manual = await this.db
      .select()
      .from(accessManualSources)
      .where(eq(accessManualSources.profileId, profileId))
      .orderBy(desc(accessManualSources.createdAt))
      .limit(100)
    const works = await this.db
      .select()
      .from(accessWorkStarts)
      .where(eq(accessWorkStarts.profileId, profileId))
      .orderBy(desc(accessWorkStarts.startedAt))
      .limit(100)
    const continuity = works.length
      ? await this.db
          .select()
          .from(accessWorkContinuity)
          .where(
            inArray(
              accessWorkContinuity.workStartId,
              works.map((row) => row.id),
            ),
          )
      : []
    const decisions = await this.db
      .select()
      .from(accessDecisionAudit)
      .where(eq(accessDecisionAudit.profileId, profileId))
      .orderBy(desc(accessDecisionAudit.decidedAt))
      .limit(20)
    return {
      profileId,
      sources: sources.map((row) => {
        const ending = endings.find(
          (item) => item.sourceKind === row.kind && item.sourceId === row.id,
        )
        const manualRow = manual.find((item) => item.sourceId === row.id && row.kind === 'manual')
        return {
          kind: row.kind,
          id: row.id,
          version: row.version,
          state: row.state,
          beneficiary: { kind: row.beneficiaryKind, id: row.beneficiaryId },
          profileCapacity: row.profileCapacity,
          updatedAt: row.updatedAt.toISOString(),
          ending: ending ? { cause: ending.cause, endedAt: ending.endedAt.toISOString() } : null,
          manual: manualRow
            ? {
                reason: manualRow.reason,
                createdBy: manualRow.createdBy,
                createdAt: manualRow.createdAt.toISOString(),
                revokedBy: manualRow.revokedBy,
                revokeReason: manualRow.revokeReason,
                revokedAt: iso(manualRow.revokedAt),
              }
            : null,
        }
      }),
      grants: grants.map((row) => ({
        id: row.id,
        source: { kind: row.sourceKind, id: row.sourceId, version: row.sourceVersion },
        resource: row.resource,
        actions: row.actions,
        startsAt: row.startsAt.toISOString(),
        endsAt: iso(row.endsAt),
        status: row.status,
        policyVersion: row.policyVersion,
      })),
      allocations: allocations.map((row) => ({
        id: row.id,
        source: { kind: row.sourceKind, id: row.sourceId },
        state: row.state,
        version: row.version,
        startsAt: row.startsAt.toISOString(),
        endsAt: iso(row.endsAt),
      })),
      works: works.map((row) => ({
        id: row.id,
        work: row.work,
        licensedResource: row.licensedResource,
        source: { kind: row.sourceKind, id: row.sourceId },
        startedAt: row.startedAt.toISOString(),
        continuity: continuity
          .filter((item) => item.workStartId === row.id)
          .map((item) => ({
            receiptId: item.receiptId,
            cause: item.cause,
            coveredUntil: item.coveredUntil.toISOString(),
            issuedGrantIds: item.issuedGrantIds,
          })),
      })),
      decisions: decisions.map((row) => ({
        id: row.id,
        resource: row.resource,
        action: row.action,
        decision: row.decision,
        decidedAt: row.decidedAt.toISOString(),
      })),
    }
  }

  /** Idempotente pela chave (perfil, trabalho, fonte): o primeiro início coberto vale. */
  async insertWorkStarts(rows: readonly WorkStartRow[], now: Date) {
    return insertWorkStartsInTransaction(this.db, rows, now)
  }

  /**
   * Trechos de cobertura encerrados de cada trabalho iniciado: concessão da fonte para o recurso
   * licenciado (todas as versões) × alocação do perfil (licença familiar). O fim real é o menor
   * entre o fim da concessão, a revogação/substituição dela e o fim efetivo da alocação (inclusive
   * o corte civil da dependência). Fica de fora o
   * trecho que tem sucessor contínuo da mesma fonte (renovação sem lacuna) e o que já tem recibo.
   */
  async continuityCandidates(now: Date, limit: number): Promise<ContinuityCandidate[]> {
    const window = createAuthorityWindow({
      clock: this.clock,
      unavailable: () => new FamilyDependencyUnavailableError(),
    })
    const authority = {
      assertCurrent: () => window.current(),
      remainingMs: () => window.remainingMs(),
    }
    let dependency: FamilyDependencySnapshot | undefined
    if (this.currentDependency) {
      // Cached dates nominate bounded profiles only. No right is derived from this discovery.
      const profiles = await this.db.transaction(
        async (tx) => {
          const budget = accessSqlBudget(tx, authority)
          await budget()
          const rows = await tx.execute<{ profileId: string }>(sql`
          select distinct ws.profile_id as "profileId"
          from ${accessWorkStarts} ws
          join ${profileAllocations} a on a.profile_id = ws.profile_id
            and a.source_kind = ws.source_kind and a.source_id = ws.source_id
            and a.state = 'active' and a.source_kind = 'purchase' and a.beneficiary_kind = 'family'
          join ${accessGrantSources} s on s.kind = a.source_kind and s.id = a.source_id
          join ${accessGrants} g on g.source_kind = s.kind and g.source_id = s.id
            and ${accessResourceCoverageSql(sql`g.resource`, sql`ws.licensed_resource`)}
          left join ${accessSourceEndings} e on e.source_kind=g.source_kind and e.source_id=g.source_id
          where ${familyDependentSourcePredicate({
            kind: sql`s.kind`,
            id: sql`s.id`,
            version: sql`g.source_version`,
            beneficiaryKind: sql`g.beneficiary_kind`,
          })}
            and least(g.ends_at, ${workGrantRevocationSql()}, a.ends_at, a.family_dependent_until) <= ${now.toISOString()}::timestamptz
            and not exists (select 1 from ${accessWorkContinuity} c
              where c.work_start_id = ws.id and c.grant_id = g.id and c.allocation_id = a.id
                and c.covered_until=least(g.ends_at,${workGrantRevocationSql()},a.ends_at,a.family_dependent_until))
          order by ws.profile_id
          limit ${Math.min(limit, FAMILY_DEPENDENCY_FACTS_MAX)}
        `)
          window.current()
          return [...rows].map((row) => row.profileId)
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      window.current()
      if (profiles.length) {
        try {
          dependency = await this.currentDependency.prepare(profiles, window)
        } catch (cause) {
          if (!(cause instanceof FamilyDependencyUnavailableError)) throw cause
          window.current()
        }
      }
    }
    const candidates = await this.db.transaction(
      async (tx) =>
        DrizzleAccessRightsOperationsRepository.workCoverageSegments(
          tx,
          { now, limit },
          accessSqlBudget(tx, authority),
          dependency,
        ),
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    window.current()
    return candidates.map((candidate) => ({
      ...candidate,
      authorization: new WorkContinuityAuthorization(window, dependency, candidate),
    }))
  }

  /** Same source/renewal/allocation projection for work reads and retention, inside their RR. */
  static async workCoverageSegments(
    executor: Pick<Database, 'execute'>,
    query: {
      now?: Date
      limit: number
      work?: ResourceRef
      profileId?: string
      candidate?: Pick<ContinuityIssue, 'workStartId' | 'grantId' | 'allocationId'>
    },
    beforeSql: () => Promise<void> = async () => {},
    dependency?: FamilyDependencySnapshot,
  ): Promise<ContinuityCandidate[]> {
    const at = query.now?.toISOString()
    const demo = query.work?.kind === 'activity_demo'
    const financial = familyDependentSourcePredicate({
      kind: sql`s.kind`,
      id: sql`s.id`,
      version: sql`g.source_version`,
      beneficiaryKind: sql`g.beneficiary_kind`,
    })
    const facts =
      dependency?.knownFacts().map((fact) => ({
        profile_id: fact.profileId,
        family_id: fact.familyId,
        age_version: fact.profileAgeVersion,
        dependent_until: fact.dependentUntil,
      })) ?? []
    await beforeSql()
    dependency?.assertCurrent()
    const rows = await executor.execute<Record<string, unknown>>(sql`
      with dependency_facts as (
        select * from jsonb_to_recordset(${JSON.stringify(facts)}::jsonb)
          as f(profile_id uuid, family_id uuid, age_version bigint, dependent_until timestamptz)
      ), base as (
        select ws.id as ws_id, ws.profile_id, ws.work, ws.licensed_resource, ws.started_at,
          ws.allowed_actions, g.source_kind, g.source_id, s.state as s_state,
          g.id as g_id, g.resource as g_resource, g.source_version, g.beneficiary_kind, g.beneficiary_id, g.actions as g_actions,
          g.starts_at as g_starts, g.ends_at as g_ends, g.policy_version, g.status as g_status,
          ${workGrantRevocationSql()} as g_revoked,
          a.id as a_id, a.version as a_version, a.state as a_state, a.beneficiary_kind as a_kind,
          a.beneficiary_id as a_owner, a.starts_at as a_starts,
          case when ${financial} then
            case when a.state = 'active' then least(a.ends_at, f.dependent_until)
              else least(a.ends_at, a.family_dependent_until) end
            else a.ends_at end as a_ends,
          e.cause as e_cause, e.ended_at as e_ended
        from ${accessWorkStarts} ws
        join ${accessGrants} g on ${demo ? sql`g.source_kind <> 'work_continuity'` : sql`g.source_kind = ws.source_kind and g.source_id = ws.source_id`}
          and ${accessResourceCoverageSql(sql`g.resource`, sql`ws.licensed_resource`)}
          and (g.beneficiary_kind <> 'profile' or g.beneficiary_id = ws.profile_id)
        join ${accessGrantSources} s on s.kind = g.source_kind and s.id = g.source_id
        left join ${profileAllocations} a on g.beneficiary_kind <> 'profile'
          and a.source_kind = g.source_kind and a.source_id = g.source_id and a.profile_id = ws.profile_id
        left join dependency_facts f on f.profile_id = ws.profile_id
          and f.family_id = a.beneficiary_id
          and f.age_version >= ${familyDependencyRevisionFloorSql(sql`ws.profile_id`)}
        left join ${accessSourceEndings} e on e.source_kind = g.source_kind and e.source_id = g.source_id
        where (g.beneficiary_kind = 'profile' or a.id is not null)
          and (not ${financial} or a.id is null or
            (a.state = 'active' and f.dependent_until is not null) or
            (a.state <> 'active' and a.ends_at is not null
              and a.family_dependent_until is not null and a.family_dependency_age_version > 0))
          and ${query.work ? sql`ws.work = ${JSON.stringify(query.work)}::jsonb` : sql`true`}
          and ${query.profileId ? sql`ws.profile_id = ${query.profileId}::uuid` : sql`true`}
          and ${legacySourceCurrentPredicate({ kind: sql`s.kind`, id: sql`s.id`, legacyVersion: sql`s.legacy_entitlement_version` })}
      ), seg as (
        select b.*,
          greatest(b.g_starts, coalesce(b.a_starts, b.g_starts)) as seg_start,
          least(
            coalesce(b.g_ends, 'infinity'::timestamptz),
            coalesce(b.g_revoked, 'infinity'::timestamptz),
            coalesce(b.a_ends, 'infinity'::timestamptz)
          ) as seg_end
        from base b
      )
      select x.ws_id as "workStartId", x.profile_id as "profileId", x.work,
        x.licensed_resource as "licensedResource", ${ms(sql`x.started_at`)} as "startedAtMs",
        x.allowed_actions as "allowedActions", x.source_kind as "sourceKind", x.source_id as "sourceId",
        x.s_state as "sourceState",
        x.g_id as "grantId", x.g_resource as "grantResource", x.source_version as "grantSourceVersion",
        x.beneficiary_kind as "grantBeneficiaryKind", x.beneficiary_id as "grantBeneficiaryId",
        x.g_actions as "grantActions", ${ms(sql`x.g_starts`)} as "grantStartsAtMs",
        case when x.g_ends is null then null else ${ms(sql`x.g_ends`)} end as "grantEndsAtMs",
        case when x.g_revoked is null then null else ${ms(sql`x.g_revoked`)} end as "grantRevokedAtMs",
        x.policy_version as "grantPolicyVersion", x.g_status as "grantStatus",
        x.a_id as "allocationId", x.a_version as "allocationVersion", x.a_state as "allocationState",
        x.a_kind as "allocationOwnerKind", x.a_owner as "allocationOwnerId",
        case when x.a_id is null then null else ${ms(sql`x.a_starts`)} end as "allocationStartsAtMs",
        case when x.a_ends is null then null else ${ms(sql`x.a_ends`)} end as "allocationEndsAtMs",
        x.e_cause as "endingCause", case when x.e_ended is null then null else ${ms(sql`x.e_ended`)} end as "endingAtMs",
        ${ms(sql`x.seg_start`)} as "segmentStartMs", ${ms(sql`x.seg_end`)} as "segmentEndMs"
      from seg x
      where ${at ? sql`x.seg_end <= ${at}::timestamptz` : sql`true`}
        and ${
          query.candidate
            ? sql`x.ws_id = ${query.candidate.workStartId}::uuid
          and x.g_id = ${query.candidate.grantId}::uuid
          and x.a_id is not distinct from ${query.candidate.allocationId}::uuid`
            : sql`true`
        }
        and x.seg_end > x.started_at
        and x.seg_start < x.seg_end
        and (${at ? sql`true` : sql`false`} is false or not exists (
          select 1 from ${accessWorkContinuity} c
          where c.work_start_id = x.ws_id and c.grant_id = x.g_id
            and c.allocation_id is not distinct from x.a_id
            and c.covered_until=x.seg_end and c.covered_from=x.seg_start
        ))
        and (${at ? sql`true` : sql`false`} is false or not exists (
          select 1 from seg y
          where y.ws_id = x.ws_id and (y.g_id <> x.g_id or y.a_id is distinct from x.a_id)
            and y.seg_start <= x.seg_end and y.seg_end > x.seg_end
        ))
      order by x.seg_end, x.ws_id, x.g_id
      limit ${query.limit}
    `)
    dependency?.assertCurrent()
    return [...rows].map((row) => ({
      workStartId: String(row.workStartId),
      profileId: String(row.profileId),
      work: row.work as ResourceRef,
      licensedResource: row.licensedResource as ResourceRef,
      startedAtMs: Number(row.startedAtMs),
      allowedActions: row.allowedActions as AccessAction[],
      sourceKind: String(row.sourceKind),
      sourceId: String(row.sourceId),
      sourceState: String(row.sourceState),
      grant: {
        id: String(row.grantId),
        resource: ResourceRefSchema.parse(row.grantResource),
        sourceVersion: Number(row.grantSourceVersion),
        beneficiaryKind: String(row.grantBeneficiaryKind),
        beneficiaryId: String(row.grantBeneficiaryId),
        actions: row.grantActions as AccessAction[],
        startsAtMs: Number(row.grantStartsAtMs),
        endsAtMs: row.grantEndsAtMs === null ? null : Number(row.grantEndsAtMs),
        revokedAtMs: row.grantRevokedAtMs === null ? null : Number(row.grantRevokedAtMs),
        policyVersion: String(row.grantPolicyVersion),
        status: String(row.grantStatus),
      },
      allocation:
        row.allocationId === null
          ? null
          : {
              id: String(row.allocationId),
              version: Number(row.allocationVersion),
              state: String(row.allocationState),
              ownerKind: String(row.allocationOwnerKind),
              ownerId: String(row.allocationOwnerId),
              startsAtMs: Number(row.allocationStartsAtMs),
              endsAtMs: row.allocationEndsAtMs === null ? null : Number(row.allocationEndsAtMs),
            },
      ending:
        row.endingCause === null
          ? null
          : { cause: String(row.endingCause), endedAtMs: Number(row.endingAtMs) },
      segmentStartMs: Number(row.segmentStartMs),
      segmentEndMs: Number(row.segmentEndMs),
    }))
  }

  /** Emite a continuidade e o recibo na mesma transação; o retry reencontra os mesmos ids. */
  async issueContinuity(input: ContinuityIssue, now: Date) {
    const authorization = input.authorization
    if (authorization) {
      if (!(authorization instanceof WorkContinuityAuthorization))
        throw new FamilyDependencyUnavailableError()
      authorization.assertIssue(input)
    }
    const window = createAuthorityWindow({
      clock: this.clock,
      unavailable: () => new FamilyDependencyUnavailableError(),
    })
    const authority = authorization ?? {
      assertCurrent: () => window.current(),
      remainingMs: () => window.remainingMs(),
    }
    await this.db.transaction(async (tx) => {
      const budget = accessSqlBudget(tx, authority)
      await budget()
      const [work] = await tx
        .select()
        .from(accessWorkStarts)
        .where(eq(accessWorkStarts.id, input.workStartId))
      if (!work || work.profileId !== input.profileId)
        throw new EntitlementConflictError('Início de trabalho não corresponde à continuidade.')
      if (work.work.kind === 'activity_demo') {
        const resource = work.work
        if (work.owner?.kind !== 'adult_account' || work.owner.accountId !== resource.accountId)
          throw new EntitlementConflictError('Dono da demonstração não corresponde ao início.')
        // Same order as native demo writes, V2 purge, legacy purge, and retention.
        for (const key of [
          `members-account:${resource.accountId}`,
          `creation-quota:${resource.accountId}`,
        ]) {
          await budget()
          await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key},0))`)
        }
        await budget()
        await assertAdultNamespaceOpen(tx, resource.accountId)
        await budget()
        const [current] = await tx
          .select()
          .from(accessWorkStarts)
          .where(eq(accessWorkStarts.id, work.id))
        await budget()
        const [demo] = await tx
          .select()
          .from(activityGuardianDemos)
          .where(
            and(
              eq(activityGuardianDemos.id, resource.demoId),
              eq(activityGuardianDemos.accountId, resource.accountId),
            ),
          )
        if (
          !current ||
          !demo ||
          current.owner?.accountId !== resource.accountId ||
          JSON.stringify(current.work) !== JSON.stringify(work.work)
        )
          return
      }
      // The candidate is a read snapshot, not permission to outrun a security revocation.
      // Both revocation and issuance serialize original source before derived source.
      await lockSource(tx, { kind: work.sourceKind, id: work.sourceId }, budget)
      if (work.sourceKind === 'legacy') {
        await budget()
        const [original] = await tx
          .select()
          .from(accessGrantSources)
          .where(
            and(
              eq(accessGrantSources.kind, work.sourceKind),
              eq(accessGrantSources.id, work.sourceId),
            ),
          )
        await budget()
        if (!original || !(await lockCurrentLegacySource(tx, original)))
          throw new EntitlementConflictError(
            'A origem legada da continuidade precisa de qualificação atual.',
          )
      }
      const [currentSegment] = await DrizzleAccessRightsOperationsRepository.workCoverageSegments(
        tx,
        { now, limit: 1, work: work.work, profileId: input.profileId, candidate: input },
        budget,
        authorization?.dependency,
      )
      if (!currentSegment) return
      if (
        currentSegment.segmentStartMs !== input.coveredFrom.getTime() ||
        currentSegment.segmentEndMs !== input.coveredUntil.getTime()
      )
        throw new FamilyDependencyUnavailableError()
      await budget()
      const [ending] = await tx
        .select()
        .from(accessSourceEndings)
        .where(
          and(
            eq(accessSourceEndings.sourceKind, work.sourceKind),
            eq(accessSourceEndings.sourceId, work.sourceId),
          ),
        )
      const projected = projectWorkContinuity(currentSegment, now)
      const security = ending?.cause === 'security_revoked'
      const canonical = (rows: ContinuityIssue['grants']) =>
        JSON.stringify(
          rows
            .map((row) => ({ ...AccessGrantSchema.parse(row), actions: [...row.actions].sort() }))
            .sort((a, b) => a.id.localeCompare(b.id)),
        )
      if (
        projected.receiptId !== input.receiptId ||
        (!security && canonical(projected.grants) !== canonical(input.grants))
      )
        throw new EntitlementConflictError(
          'A concessão não corresponde ao recibo nativo de continuidade.',
        )
      const grants = security ? [] : projected.grants
      const cause = security ? 'security_revoked' : projected.cause
      if (grants.length)
        await applyAccessSourceInTransaction(
          tx,
          {
            operationId: stableAccessId('continuity-operation', input.receiptId),
            expectedVersion: 0,
            source: { kind: 'work_continuity', id: input.receiptId, version: 1 },
            beneficiary: { kind: 'profile', profileId: input.profileId },
            profileCapacity: null,
            state: 'confirmed',
            grants: [...grants],
          },
          now,
          budget,
        )
      await budget()
      await tx
        .insert(accessWorkContinuity)
        .values({
          receiptId: input.receiptId,
          workStartId: input.workStartId,
          grantId: input.grantId,
          allocationId: input.allocationId,
          cause,
          coveredFrom: input.coveredFrom,
          coveredUntil: input.coveredUntil,
          issuedGrantIds: grants.map((grant) => grant.id),
          issuedAt: now,
        })
        .onConflictDoNothing()
      authority.assertCurrent()
    })
    authority.assertCurrent()
  }

  async recordShadow(
    input: Readonly<{
      id: string
      surface: string
      profileId: string
      resource: ResourceRef
      action: AccessAction
      legacyAllowed: boolean
      licenseState: string
      outcome: string
      observedAt: Date
    }>,
  ) {
    await this.db.insert(accessShadowObservations).values({ ...input })
  }

  async shadowSummary(since: Date) {
    const counts = await this.db
      .select({
        surface: accessShadowObservations.surface,
        outcome: accessShadowObservations.outcome,
        total: sql<number>`count(*)::int`,
      })
      .from(accessShadowObservations)
      .where(sql`${accessShadowObservations.observedAt} >= ${since.toISOString()}::timestamptz`)
      .groupBy(accessShadowObservations.surface, accessShadowObservations.outcome)
    const samples = await this.db
      .select()
      .from(accessShadowObservations)
      .where(
        and(
          inArray(accessShadowObservations.outcome, ['license_only', 'legacy_only']),
          sql`${accessShadowObservations.observedAt} >= ${since.toISOString()}::timestamptz`,
        ),
      )
      .orderBy(desc(accessShadowObservations.observedAt))
      .limit(20)
    return {
      since: since.toISOString(),
      counts: counts.map((row) => ({ ...row, total: Number(row.total) })),
      samples: samples.map((row) => ({
        surface: row.surface,
        profileId: row.profileId,
        resource: row.resource,
        action: row.action,
        legacyAllowed: row.legacyAllowed,
        licenseState: row.licenseState,
        outcome: row.outcome,
        observedAt: row.observedAt.toISOString(),
      })),
    }
  }

  async prune(cutoffs: Readonly<{ shadow: Date; decisions: Date }>, limit: number) {
    const shadow = await this.db
      .delete(accessShadowObservations)
      .where(
        inArray(
          accessShadowObservations.id,
          this.db
            .select({ id: accessShadowObservations.id })
            .from(accessShadowObservations)
            .where(lt(accessShadowObservations.observedAt, cutoffs.shadow))
            .limit(limit),
        ),
      )
      .returning({ id: accessShadowObservations.id })
    const decisions = await this.db
      .delete(accessDecisionAudit)
      .where(
        inArray(
          accessDecisionAudit.id,
          this.db
            .select({ id: accessDecisionAudit.id })
            .from(accessDecisionAudit)
            .where(lt(accessDecisionAudit.decidedAt, cutoffs.decisions))
            .limit(limit),
        ),
      )
      .returning({ id: accessDecisionAudit.id })
    return { shadow: shadow.length, decisions: decisions.length }
  }

  /** Matrículas ativas agrupadas para o inventário semântico (somente leitura). */
  async legacyRightGroups(now: Date) {
    const rows = await this.db.execute<{
      accessType: string
      courseRef: string | null
      institution: boolean
      rights: number
      accounts: number
    }>(sql`
      select access_type as "accessType", course_ref as "courseRef",
        (source_id like 'institution:%') as institution,
        count(*)::int as rights, count(distinct user_id)::int as accounts
      from ${entitlements}
      where status = 'active' and (expires_at is null or expires_at > ${now.toISOString()}::timestamptz)
      group by 1, 2, 3
      order by rights desc
      limit 500
    `)
    return [...rows].map((row) => ({
      accessType: String(row.accessType),
      courseRef: row.courseRef === null ? null : String(row.courseRef),
      institution: Boolean(row.institution),
      rights: Number(row.rights),
      accounts: Number(row.accounts),
    }))
  }
}

/** Same insert/replay projection, optionally in the content writer's original transaction. */
export async function insertWorkStartsInTransaction(
  executor: Database | Parameters<Parameters<Database['transaction']>[0]>[0],
  rows: readonly WorkStartRow[],
  now: Date,
  beforeSql: () => Promise<void> = async () => {},
) {
  if (!rows.length) return []
  await beforeSql()
  await executor
    .insert(accessWorkStarts)
    .values(
      rows.map((row) => ({ ...row, allowedActions: [...row.allowedActions], createdAt: now })),
    )
    .onConflictDoNothing()
  await beforeSql()
  const stored = await executor
    .select({
      id: accessWorkStarts.id,
      sourceKind: accessWorkStarts.sourceKind,
      sourceId: accessWorkStarts.sourceId,
    })
    .from(accessWorkStarts)
    .where(
      and(
        eq(accessWorkStarts.profileId, rows[0]?.profileId ?? ''),
        sql`${accessWorkStarts.work} = ${JSON.stringify(rows[0]?.work)}::jsonb`,
      ),
    )
  return stored
}
