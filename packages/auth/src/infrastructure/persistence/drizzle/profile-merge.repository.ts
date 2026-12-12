import { randomUUID } from 'node:crypto'
import { type AuthorityWindowClock, createAuthorityWindow } from '@sistemazero/core/contracts'
import {
  guardianActionConsentComplete,
  guardianActionConsentSummary,
  guardianActionRosterMatches,
} from '@sistemazero/core/family-identity/guardian-action-consent'
import {
  type ConfirmProfileMergeStaffCase,
  PROFILE_MERGE_LIVE_STATES,
  PROFILE_MERGE_PREVIEW_TTL_MS,
  PROFILE_MERGE_STEPS,
  type PrepareProfileMergeStaffCase,
  type ProfileMergeCandidate,
  type ProfileMergeChoices,
  type ProfileMergeConsentCommand,
  ProfileMergeConsentRecordSchema,
  type ProfileMergeOrigin,
  type ProfileMergePair,
  type ProfileMergePeerPreview,
  ProfileMergePeerPreviewSchema,
  type ProfileMergePurpose,
  type ProfileMergePurposeRequest,
  ProfileMergePurposeRequestSchema,
  ProfileMergePurposeSchema,
  type ProfileMergeReason,
  type ProfileMergeStaffCaseView,
  type ProfileMergeState,
  type ProfileMergeStep,
  type ProfileMergeView,
  ProfileMergeViewSchema,
  profileMergeChoicesCover,
  profileMergeChoicesHash,
  profileMergeChoicesOf,
  profileMergeConsentHash,
  profileMergeConsentScopeHash,
  profileMergePreviewHash,
} from '@sistemazero/core/profile-merge'
import { and, asc, eq, inArray, isNull, lte, ne, or, type SQL, sql } from 'drizzle-orm'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import { ProfileNotFoundError } from '../../../domain/profile/profile.errors'
import {
  ProfileMergeBirthDateMismatchError,
  ProfileMergeConflictError,
  ProfileMergeConsentMismatchError,
  ProfileMergeNotAllowedError,
  ProfileMergeNotFoundError,
} from '../../../domain/profile-merge/errors'
import { SchoolAccessUnavailableError } from '../../../domain/school-access/errors'
import { readAuthSnapshot } from './auth-read-snapshot'
import type { Database } from './db'
import { readGuardian, readGuardianAuthorities } from './family.repository'
import {
  guardianActionRosterForProfiles,
  readGuardianActionProfilesOn,
} from './guardian-action-state'
import {
  type GovernanceGuardian,
  type GuardianProfilesContext,
  writeGuardianProfileState,
  writeGuardianProfiles,
} from './guardian-governance-state'
import { readForOwnRegularSession } from './own-regular-read'
import { DrizzleProfileMergeStaffRepository } from './profile-merge-staff.repository'
import { readCurrentRegularSession } from './regular-session-state'
import {
  institutionBadges as badges,
  learnerRemovalOperations,
  institutionLearnerProfiles as learners,
  profileAdmissions,
  profiles,
  profileMergeRuns as runs,
  institutionSchoolSessions as sessions,
  institutionAccessTickets as tickets,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Reader = Database | Tx
type Row = typeof runs.$inferSelect
type ProfileRow = typeof profiles.$inferSelect
type LearnerRow = typeof learners.$inferSelect
type TicketRow = typeof tickets.$inferSelect
class ProfileMergeLeaseLost extends Error {}

export interface ProfileMergeActor {
  actorId: string
  sessionId: string
}
export type ProfileMergeConsentAuthority = { target: Date; source: Date | null } | { respond: true }

/** O arrendamento de uma junção pelo trabalhador: a junção e o token de quem a pegou. */
export interface ProfileMergeLease {
  runId: string
  token: string
}

/** O que o trabalhador do Auth precisa de uma junção para andar. */
export interface ProfileMergeWork {
  runId: string
  /** O token do arrendamento: cada passo, o fim e a volta só valem com ele. */
  leaseToken: string
  origin: ProfileMergeOrigin
  state: 'running' | 'reverting'
  pair: ProfileMergePair
  /** A conta dona de S (a coorte b): a volta da cerca confere o teto de perfis dela. */
  sourceAccountUserId: string | null
  consentHash: string
  choices: ProfileMergeChoices
  peers: ProfileMergePeerPreview[]
  steps: Record<string, StepRecord>
  attempts: number
}

export type StepRecord = {
  state: 'done' | 'reverted'
  at: string
  receipt?: unknown
  before?: unknown
}

export type ProfileMergeSteps = Record<string, StepRecord>

/**
 * Os estados que prendem o par: os vivos e `failed` (a volta que não terminou fica com a equipe e
 * segura os dois perfis até ela resolver; a equipe pode pedir a volta de novo).
 */
export const PROFILE_MERGE_HOLDING_STATES = [
  ...PROFILE_MERGE_LIVE_STATES,
  'failed',
] as const satisfies readonly ProfileMergeState[]
/** Os estados em que nada mais anda (a exclusão do perfil pode apagar a linha). */
export const PROFILE_MERGE_TERMINAL_STATES = [
  'unavailable',
  'expired',
  'done',
  'reverted',
] as const satisfies readonly ProfileMergeState[]
const HOLDING: ProfileMergeState[] = [...PROFILE_MERGE_HOLDING_STATES]
/** Mais que o maior prazo de um passo (o pedido a um par espera até 2 minutos); renovado a cada passo. */
const LEASE_MS = 5 * 60_000
/**
 * A prévia que ficou em `previewing` mais que isto (o processo caiu no meio): a junção fica
 * `unavailable` (`peer_unavailable`) e solta o par. Os pares respondem a prévia em até 20 s.
 */
export const PROFILE_MERGE_PREVIEWING_STALE_MS = 2 * 60_000
/** Tentativas de um passo antes de a junção voltar (ou, na volta, ir para a equipe). */
export const PROFILE_MERGE_MAX_ATTEMPTS = 5

function lockKey(profileId: string) {
  return sql`select pg_advisory_xact_lock(hashtextextended(${`profile-merge:${profileId}`}, 0))`
}

/** As travas do par, em ordem de id (a mesma ordem do gatilho `profile_merge_runs_one_live`). */
async function lockPair(
  tx: Tx,
  pair: ProfileMergePair,
  budget: () => Promise<void> = async () => {},
) {
  for (const id of [pair.sourceProfileId, pair.targetProfileId].sort()) {
    await budget()
    await tx.execute(lockKey(id))
  }
}

/** A mesma trava do resgate do bilhete (`school-learner:<escola>:<matrícula>`). */
async function lockLearner(tx: Tx, institutionId: string, registrationId: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`school-learner:${institutionId}:${registrationId}`}, 0))`,
  )
}

async function lockMergeSchoolOn(
  tx: Tx,
  row: Pick<Row, 'institutionId' | 'registrationId' | 'ticketId'>,
  budget: () => Promise<void>,
) {
  await budget()
  await lockLearner(tx, row.institutionId, row.registrationId)
  if (row.ticketId) {
    await budget()
    await tx
      .select({ id: tickets.id })
      .from(tickets)
      .where(eq(tickets.id, row.ticketId))
      .for('update')
  }
}

async function profileForUpdate(tx: Tx, id: string): Promise<ProfileRow | null> {
  const [row] = await tx.select().from(profiles).where(eq(profiles.id, id)).for('update').limit(1)
  return row ?? null
}

/** As junções em que um destes perfis aparece (como S ou como F). */
export function profileMergeRunsOf(profileIds: readonly string[]): SQL | undefined {
  return or(
    inArray(runs.sourceProfileId, [...profileIds]),
    inArray(runs.targetProfileId, [...profileIds]),
  )
}

/**
 * A prévia abandonada não prende o par nem o bilhete para sempre: a `preview` vencida vira
 * `expired`, e a `previewing` parada (o processo caiu no meio da prévia) vira `unavailable` com
 * `peer_unavailable`. `scope` limita às junções de alguns perfis ou de uma junção; sem ele, todas
 * (a varredura do trabalhador).
 */
export async function expireStaleProfileMergeRuns(tx: Tx, now: Date, scope?: SQL) {
  await tx
    .update(runs)
    .set({
      state: 'expired',
      reason: 'expired',
      leaseUntil: null,
      leaseToken: null,
      updatedAt: now,
      finishedAt: now,
    })
    .where(and(eq(runs.state, 'preview'), lte(runs.previewExpiresAt, now), scope))
  await tx
    .update(runs)
    .set({
      state: 'unavailable',
      reason: 'peer_unavailable',
      leaseUntil: null,
      leaseToken: null,
      updatedAt: now,
      finishedAt: now,
    })
    .where(
      and(
        eq(runs.state, 'previewing'),
        lte(runs.updatedAt, new Date(now.getTime() - PROFILE_MERGE_PREVIEWING_STALE_MS)),
        scope,
      ),
    )
}

/** F: ativo, pronto, filho de família (nunca o provisório da escola), sem exclusão viva. */
function assertTarget(target: ProfileRow | null): ProfileRow {
  if (
    target?.status !== 'active' ||
    target.accountUserId === null ||
    target.admissionState !== 'ready' ||
    target.custodyKind === 'institutional_provisional'
  )
    throw new ProfileMergeNotAllowedError()
  return target
}

async function assertNoRemoval(tx: Tx, profileIds: readonly string[]) {
  const [removal] = await tx
    .select({ id: learnerRemovalOperations.id })
    .from(learnerRemovalOperations)
    .where(
      and(
        inArray(learnerRemovalOperations.profileId, [...profileIds]),
        inArray(learnerRemovalOperations.state, [
          'awaiting_consents',
          'scheduled',
          'erasing',
          'review',
        ]),
      ),
    )
    .limit(1)
  if (removal) throw new ProfileMergeNotAllowedError()
}

function assertSameBirth(source: ProfileRow, target: ProfileRow) {
  if (source.birthDate && target.birthDate && source.birthDate !== target.birthDate)
    throw new ProfileMergeBirthDateMismatchError()
}

/** Na coorte b, S e F são da mesma conta (e da mesma família, quando os dois têm família). */
function sameAccount(source: ProfileRow, target: ProfileRow): boolean {
  return (
    source.accountUserId !== null &&
    source.accountUserId === target.accountUserId &&
    (source.familyId === null || target.familyId === null || source.familyId === target.familyId)
  )
}

/**
 * Origem compatível e permissão atual, sem hierarquia entre responsáveis. O consenso dos
 * afetados é conferido separadamente antes de qualquer movimentação da junção.
 */
async function canManageSource(
  db: Reader,
  actorId: string,
  source: ProfileRow,
  now: Date,
): Promise<boolean> {
  if (source.custodyKind === null) return source.accountUserId === actorId
  // A origem assumida pode aguardar admissão comercial; unir histórico não concede estudo.
  return (await readGuardian(db, actorId, source.id, 'organize_activities', now, false)) !== null
}

const SOURCE_AUTHORITY_MESSAGE =
  'Os perfis precisam ter uma origem compatível, e você precisa de permissão para organizá-los.'

async function assertSourceAuthority(
  db: Reader,
  actorId: string,
  source: ProfileRow,
  target: ProfileRow,
  now: Date,
) {
  if (!sameAccount(source, target) || !(await canManageSource(db, actorId, source, now)))
    throw new ProfileMergeNotAllowedError(SOURCE_AUTHORITY_MESSAGE)
}

/** F não pode já representar outro aluno na mesma escola. */
async function assertTargetFreeInSchool(tx: Tx, learner: LearnerRow, targetId: string) {
  const [taken] = await tx
    .select({ registrationId: learners.registrationId })
    .from(learners)
    .where(
      and(
        eq(learners.institutionId, learner.institutionId),
        eq(learners.profileId, targetId),
        ne(learners.registrationId, learner.registrationId),
      ),
    )
    .limit(1)
  if (taken) throw new ProfileMergeNotAllowedError()
}

/** S já foi juntado (e a junção não foi desfeita): não junta de novo. */
async function assertNotMerged(tx: Tx, sourceId: string) {
  const [done] = await tx
    .select({ id: runs.id })
    .from(runs)
    .where(and(eq(runs.sourceProfileId, sourceId), eq(runs.state, 'done')))
    .limit(1)
  if (done) throw new ProfileMergeNotAllowedError()
}

async function learnerOfProvisional(tx: Reader, sourceId: string): Promise<LearnerRow | null> {
  const [row] = await tx
    .select()
    .from(learners)
    .where(eq(learners.provisionalProfileId, sourceId))
    .limit(1)
  return row ?? null
}

/**
 * A coorte do par pelo vínculo, sob as travas: (a) `link_existing` com F e S arquivado; (b)
 * `take_provisional` com S filho da conta. A origem do bilhete (c) tem o seu caminho.
 */
function cohortOf(
  learner: LearnerRow | null,
  source: ProfileRow,
  targetId: string,
): 'linked_archived' | 'taken_provisional' | null {
  if (!learner) return null
  if (
    learner.linkMode === 'link_existing' &&
    learner.profileId === targetId &&
    source.status === 'archived'
  )
    return 'linked_archived'
  if (
    learner.linkMode === 'take_provisional' &&
    learner.profileId === source.id &&
    source.status === 'active' &&
    source.accountUserId !== null
  )
    return 'taken_provisional'
  return null
}

type SchoolCoordinates = Pick<LearnerRow, 'institutionId' | 'registrationId'>
const schoolCoordinatesKey = (value: SchoolCoordinates) =>
  `${value.institutionId}:${value.registrationId}`

/** Same latest-ticket precedence, including a NULL name; badge only when no ticket exists. */
async function institutionNamesOf(
  db: Reader,
  registrations: readonly SchoolCoordinates[],
  beforeSql: () => Promise<void> = async () => {},
): Promise<Map<string, string | null>> {
  const unique = [
    ...new Map(registrations.map((entry) => [schoolCoordinatesKey(entry), entry])).values(),
  ]
  if (!unique.length) return new Map()
  if (unique.length > 30) throw new ProfileMergeConflictError()
  const requested = sql.join(
    unique.map((entry) => sql`(${entry.institutionId}::uuid, ${entry.registrationId}::uuid)`),
    sql`, `,
  )
  await beforeSql()
  const rows = await db.execute<{
    institutionId: string
    registrationId: string
    institutionName: string | null
  }>(sql`
    select requested.institution_id as "institutionId", requested.registration_id as "registrationId",
      case when latest_ticket.id is null then fallback_badge.name else latest_ticket.name end as "institutionName"
    from (values ${requested}) as requested(institution_id, registration_id)
    left join lateral (
      select ${tickets.id} as id, ${tickets.institutionName} as name from ${tickets}
      where ${tickets.institutionId}=requested.institution_id and ${tickets.registrationId}=requested.registration_id
      order by ${tickets.createdAt} desc limit 1
    ) latest_ticket on true
    left join lateral (
      select ${badges.institutionName} as name from ${badges}
      where latest_ticket.id is null and ${badges.institutionId}=requested.institution_id
        and ${badges.registrationId}=requested.registration_id limit 1
    ) fallback_badge on true`)
  return new Map(rows.map((entry) => [schoolCoordinatesKey(entry), entry.institutionName]))
}

/** O nome da escola do vínculo: o do bilhete mais novo ou, sem bilhete, o do crachá. */
async function institutionNameOf(
  db: Reader,
  institutionId: string,
  registrationId: string,
  beforeSql: () => Promise<void> = async () => {},
): Promise<string | null> {
  const coordinate = { institutionId, registrationId }
  return (
    (await institutionNamesOf(db, [coordinate], beforeSql)).get(schoolCoordinatesKey(coordinate)) ??
    null
  )
}

function stepsOf(row: Pick<Row, 'steps'>): ProfileMergeSteps {
  return (row.steps ?? {}) as ProfileMergeSteps
}

function previewsOf(row: Row): ProfileMergePeerPreview[] {
  return (row.preview ?? []).map((peer) => ProfileMergePeerPreviewSchema.parse(peer))
}

function choicesOf(row: Row): ProfileMergeChoices {
  if (!row.consentRecord) return {}
  const record = ProfileMergeConsentRecordSchema.safeParse(row.consentRecord)
  if (!record.success) throw new ProfileMergeConsentMismatchError()
  return record.data.choices
}

function confirmedMergeConsentMatches(
  row: Row,
  current: Map<string, Map<string, GovernanceGuardian>>,
  now: Date,
) {
  const parsed = ProfileMergeConsentRecordSchema.safeParse(row.consentRecord)
  if (!parsed.success) return false
  const record = parsed.data,
    guardians = record.guardians
  if (
    !guardians ||
    !guardianActionConsentComplete(guardians) ||
    record.runId !== row.id ||
    record.actorId !== row.startedBy ||
    record.origin !== row.origin ||
    record.pair.sourceProfileId !== row.sourceProfileId ||
    record.pair.targetProfileId !== row.targetProfileId ||
    record.previewHash !== row.previewHash ||
    !row.consentedAt ||
    Date.parse(record.consentedAt) !== row.consentedAt.getTime() ||
    row.consentedAt > now ||
    !guardianActionRosterMatches(guardians, guardianActionRosterForProfiles(current))
  )
    return false
  const scopeHash = profileMergeConsentScopeHash(record)
  if (
    guardians.some((party) => party.approval?.scopeHash !== scopeHash) ||
    !guardians.some(
      (party) => party.userId === record.actorId && party.approval?.sessionId === record.sessionId,
    )
  )
    return false
  if (profileMergeConsentHash(record) !== row.consentHash) return false
  return (
    current
      .get(row.targetProfileId)
      ?.get(row.startedBy)
      ?.row.permissions.includes('organize_activities') === true &&
    (row.origin !== 'taken_provisional' ||
      current
        .get(row.sourceProfileId)
        ?.get(row.startedBy)
        ?.row.permissions.includes('organize_activities') === true)
  )
}

/** O passo seguinte: na aplicação, o primeiro não feito; na volta, o último feito. */
export function nextProfileMergeStep(
  state: 'running' | 'reverting',
  steps: Record<string, StepRecord>,
): ProfileMergeStep | null {
  if (state === 'running') return PROFILE_MERGE_STEPS.find((step) => !steps[step]) ?? null
  return [...PROFILE_MERGE_STEPS].reverse().find((step) => steps[step]?.state === 'done') ?? null
}

type LinkBefore = {
  learner?: {
    profileId: string
    linkMode: LearnerRow['linkMode']
    linkedBy: string | null
    linkedAt: string | null
  }
  badgeIds?: string[]
  ticket?: { id: string } | null
}

/**
 * Lote M (Sistema Zero Escola): a junção do perfil da escola no da família, lado Auth. Começar
 * (coortes a e b pela página do filho; c pelo bilhete), guardar a prévia, o consentimento, o
 * propósito para os pares e os passos do próprio Auth (a cerca e o vínculo), com a volta.
 *
 * O trabalhador anda com um arrendamento (`leaseToken`): cada passo, o fim e a volta só gravam com
 * o token e o estado de quem pegou a junção, e os passos do Auth gravam o passo na mesma transação
 * da mudança (uma queda entre os dois não deixa passo feito sem registro).
 */
export class DrizzleProfileMergeRepository {
  private readonly staffCases: DrizzleProfileMergeStaffRepository

  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {
    this.staffCases = new DrizzleProfileMergeStaffRepository({
      db,
      clock,
      lockScope: async (tx, row, budget) => {
        await lockMergeSchoolOn(tx, row, budget)
        await lockPair(tx, row, budget)
      },
      view: (tx, row, budget) => this.viewOf(tx, row, undefined, budget),
    })
  }

  // ── Começar ────────────────────────────────────────────────────────────────────────────────

  /**
   * As coortes a e b. `authorized` traz até quando vale a guarda de agora do adulto (2 s) sobre
   * cada perfil que ele organiza; F sempre, S só na coorte b (S da coorte a não tem guarda). Na
   * coorte b, S e F preservam sua origem e o adulto tem permissão atual em ambos.
   */
  async startFromProfiles(
    actor: ProfileMergeActor,
    runId: string,
    pair: ProfileMergePair,
    authorized: { target: Date; source: Date | null },
  ): Promise<{ run: ProfileMergeView; created: boolean }> {
    return this.db.transaction(async (tx) => {
      await lockPair(tx, pair)
      await expireStaleProfileMergeRuns(
        tx,
        this.clock(),
        profileMergeRunsOf([pair.sourceProfileId, pair.targetProfileId]),
      )
      const replay = await this.liveReplay(tx, actor, pair)
      if (replay) return { run: await this.viewOf(tx, replay), created: false }
      const source = await profileForUpdate(tx, pair.sourceProfileId)
      const target = assertTarget(await profileForUpdate(tx, pair.targetProfileId))
      if (!source) throw new ProfileMergeNotAllowedError()
      await assertNoRemoval(tx, [source.id, target.id])
      const learner = await learnerOfProvisional(tx, source.id)
      const origin = cohortOf(learner, source, target.id)
      if (!origin || !learner) throw new ProfileMergeNotAllowedError()
      await assertNotMerged(tx, source.id)
      if (origin === 'taken_provisional') {
        if (!authorized.source) throw new ProfileMergeNotAllowedError()
        await assertSourceAuthority(tx, actor.actorId, source, target, this.clock())
        await assertTargetFreeInSchool(tx, learner, target.id)
      }
      assertSameBirth(source, target)
      const now = this.clock()
      if (
        authorized.target.getTime() <= now.getTime() ||
        (origin === 'taken_provisional' && (authorized.source?.getTime() ?? 0) <= now.getTime())
      )
        throw new SchoolAccessUnavailableError()
      const row = await this.insert(tx, {
        id: runId,
        origin,
        pair,
        learner,
        ticketId: null,
        actor,
        now,
      })
      return { run: await this.viewOf(tx, row), created: true }
    })
  }

  /**
   * A coorte c, chamada pelo resgate do bilhete quando o perfil da escola já tem trabalho: o
   * bilhete aberto (o código e o nascimento conferidos pelo resgate) e F pela guarda de agora. O
   * bilhete não é resgatado aqui: isso fica para o passo `auth_link`.
   */
  async startFromTicket(
    actor: ProfileMergeActor,
    runId: string,
    input: { ticketId: string; targetProfileId: string; authorizedUntil: Date },
  ): Promise<{ run: ProfileMergeView; created: boolean }> {
    return this.db.transaction(async (tx) => {
      const [hint] = await tx
        .select({ profileId: tickets.profileId })
        .from(tickets)
        .where(eq(tickets.id, input.ticketId))
        .limit(1)
      if (!hint) throw new ProfileMergeNotAllowedError()
      const pair = { sourceProfileId: hint.profileId, targetProfileId: input.targetProfileId }
      await lockPair(tx, pair)
      await expireStaleProfileMergeRuns(
        tx,
        this.clock(),
        profileMergeRunsOf([pair.sourceProfileId, pair.targetProfileId]),
      )
      const replay = await this.liveReplay(tx, actor, pair)
      if (replay) return { run: await this.viewOf(tx, replay), created: false }
      const ticket = await this.openTicket(tx, input.ticketId)
      const source = await profileForUpdate(tx, ticket.profileId)
      const target = assertTarget(await profileForUpdate(tx, input.targetProfileId))
      await assertNoRemoval(tx, [ticket.profileId, target.id])
      const learner = await learnerOfProvisional(tx, ticket.profileId)
      if (
        source?.status !== 'active' ||
        source.accountUserId !== null ||
        !learner ||
        learner.linkMode !== null ||
        learner.profileId !== ticket.profileId
      )
        throw new ProfileMergeNotAllowedError()
      await assertTargetFreeInSchool(tx, learner, target.id)
      assertSameBirth(source, target)
      const now = this.clock()
      if (input.authorizedUntil.getTime() <= now.getTime()) throw new SchoolAccessUnavailableError()
      const row = await this.insert(tx, {
        id: runId,
        origin: 'school_ticket',
        pair,
        learner,
        ticketId: ticket.id,
        actor,
        now,
      })
      return { run: await this.viewOf(tx, row), created: true }
    })
  }

  /**
   * A junção viva do mesmo adulto e do mesmo par volta igual (ainda na prévia); qualquer outra que
   * prenda um dos perfis (viva ou `failed`) é conflito.
   */
  private async liveReplay(tx: Tx, actor: ProfileMergeActor, pair: ProfileMergePair) {
    const live = await tx
      .select()
      .from(runs)
      .where(
        and(
          inArray(runs.state, HOLDING),
          profileMergeRunsOf([pair.sourceProfileId, pair.targetProfileId]),
        ),
      )
      .for('update')
    if (!live.length) return null
    const [same] = live
    if (
      live.length === 1 &&
      same &&
      same.sourceProfileId === pair.sourceProfileId &&
      same.targetProfileId === pair.targetProfileId &&
      same.startedBy === actor.actorId &&
      (same.state === 'previewing' || same.state === 'preview')
    )
      return same
    throw new ProfileMergeConflictError()
  }

  private async openTicket(tx: Tx, ticketId: string): Promise<TicketRow> {
    const [ticket] = await tx
      .select()
      .from(tickets)
      .where(eq(tickets.id, ticketId))
      .for('update')
      .limit(1)
    const now = this.clock()
    if (
      ticket?.state !== 'pending' ||
      ticket.lockedAt !== null ||
      ticket.expiresAt.getTime() <= now.getTime()
    )
      throw new ProfileMergeNotAllowedError()
    return ticket
  }

  private async insert(
    tx: Tx,
    input: {
      id: string
      origin: ProfileMergeOrigin
      pair: ProfileMergePair
      learner: LearnerRow
      ticketId: string | null
      actor: ProfileMergeActor
      now: Date
    },
  ): Promise<Row> {
    const [row] = await tx
      .insert(runs)
      .values({
        id: input.id,
        origin: input.origin,
        sourceProfileId: input.pair.sourceProfileId,
        targetProfileId: input.pair.targetProfileId,
        institutionId: input.learner.institutionId,
        registrationId: input.learner.registrationId,
        ticketId: input.ticketId,
        startedBy: input.actor.actorId,
        startedSessionId: input.actor.sessionId,
        state: 'previewing',
        createdAt: input.now,
        updatedAt: input.now,
      })
      .returning()
    if (!row) throw new ProfileMergeConflictError()
    return row
  }

  // ── A prévia ───────────────────────────────────────────────────────────────────────────────

  /** As prévias de todos os pares, ou o motivo de não sair. Só de `previewing`. */
  async storePreview(
    runId: string,
    result: { peers: ProfileMergePeerPreview[] } | { reason: ProfileMergeReason },
  ): Promise<void> {
    const now = this.clock()
    await this.db.transaction(async (tx) => {
      const [row] = await tx.select().from(runs).where(eq(runs.id, runId)).for('update').limit(1)
      if (row?.state !== 'previewing') return
      if ('reason' in result) {
        await tx
          .update(runs)
          .set({ state: 'unavailable', reason: result.reason, updatedAt: now, finishedAt: now })
          .where(eq(runs.id, runId))
        return
      }
      const pair = { sourceProfileId: row.sourceProfileId, targetProfileId: row.targetProfileId }
      const peers = result.peers.map((peer) => ProfileMergePeerPreviewSchema.parse(peer))
      await tx
        .update(runs)
        .set({
          state: 'preview',
          preview: peers,
          previewHash: profileMergePreviewHash({ runId, pair, peers }),
          previewExpiresAt: new Date(now.getTime() + PROFILE_MERGE_PREVIEW_TTL_MS),
          updatedAt: now,
        })
        .where(eq(runs.id, runId))
    })
  }

  // ── Ler ────────────────────────────────────────────────────────────────────────────────────

  /** A junção, só para quem começou. A prévia vencida (ou parada) aparece como terminou. */
  async read(actor: ProfileMergeActor, runId: string): Promise<ProfileMergeView> {
    return readForOwnRegularSession(
      this.db,
      this.clock,
      { userId: actor.actorId, sessionId: actor.sessionId },
      async (tx, window) => {
        await window.budget()
        const [row] = await tx.select().from(runs).where(eq(runs.id, runId)).limit(1)
        if (!row) throw new ProfileMergeNotFoundError()
        const consent =
          row.pendingConsent ??
          (row.consentRecord ? ProfileMergeConsentRecordSchema.parse(row.consentRecord) : null)
        if (
          row.startedBy !== actor.actorId &&
          !consent?.guardians?.some((party) => party.userId === actor.actorId)
        )
          throw new ProfileMergeNotFoundError()
        const current = await readGuardianActionProfilesOn(
          tx,
          [row.sourceProfileId, row.targetProfileId],
          window.now,
          window.budget,
        )
        let owns = false
        for (const guardians of current.values()) {
          const own = guardians.get(actor.actorId)
          if (own) {
            owns = true
            window.narrow(own.until)
          }
        }
        if (!owns) throw new ProfileMergeNotFoundError()
        const expired =
          row.state === 'preview' && row.previewExpiresAt && row.previewExpiresAt <= window.now
        await window.budget()
        return this.viewOf(
          tx,
          expired ? { ...row, state: 'expired', reason: 'expired', finishedAt: window.now } : row,
          actor.actorId,
        )
      },
    )
  }

  /** A junção para a equipe (a volta pelo superadmin), sem conferir quem começou. */
  async readForStaff(runId: string): Promise<ProfileMergeView> {
    const [row] = await this.db.select().from(runs).where(eq(runs.id, runId)).limit(1)
    if (!row) throw new ProfileMergeNotFoundError()
    return this.viewOf(this.db, row)
  }

  private async viewOf(
    db: Reader,
    row: Row,
    actorId?: string,
    beforeSql: () => Promise<void> = async () => {},
  ): Promise<ProfileMergeView> {
    await beforeSql()
    const names = await db
      .select({ id: profiles.id, name: profiles.name })
      .from(profiles)
      .where(inArray(profiles.id, [row.sourceProfileId, row.targetProfileId]))
    const nameOf = (id: string) => names.find((entry) => entry.id === id)?.name ?? 'Perfil'
    const institutionName = await institutionNameOf(
      db,
      row.institutionId,
      row.registrationId,
      beforeSql,
    )
    const steps = stepsOf(row)
    const failedStep = row.state === 'failed' ? nextProfileMergeStep('reverting', steps) : null
    const consent =
      row.pendingConsent ??
      (row.consentRecord ? ProfileMergeConsentRecordSchema.parse(row.consentRecord) : null)
    return ProfileMergeViewSchema.parse({
      runId: row.id,
      origin: row.origin,
      state: row.state,
      source: { profileId: row.sourceProfileId, name: nameOf(row.sourceProfileId) },
      target: { profileId: row.targetProfileId, name: nameOf(row.targetProfileId) },
      institutionName,
      ...(consent?.guardians
        ? {
            consent: {
              ...guardianActionConsentSummary(
                consent.guardians,
                row.state === 'preview' ? actorId : undefined,
              ),
              choices: consent.choices,
            },
          }
        : {}),
      preview:
        row.preview && row.previewHash && row.previewExpiresAt
          ? {
              peers: previewsOf(row),
              previewHash: row.previewHash,
              expiresAt: row.previewExpiresAt.toISOString(),
            }
          : null,
      steps: PROFILE_MERGE_STEPS.map((step) => ({
        step,
        state:
          step === failedStep
            ? 'failed'
            : steps[step]?.state === 'done'
              ? 'done'
              : steps[step]?.state === 'reverted'
                ? 'reverted'
                : 'pending',
      })),
      reason: row.reason,
      createdAt: row.createdAt.toISOString(),
      consentedAt: row.consentedAt?.toISOString() ?? null,
      finishedAt: row.finishedAt?.toISOString() ?? null,
    })
  }

  /**
   * Os pares que o adulto pode juntar a partir de um perfil (a página do filho): o provisório
   * arquivado ligado a este perfil (coorte a) e o perfil assumido da escola com outro perfil da
   * conta (coorte b, só para o dono de S). `organizes` diz quais perfis o adulto organiza agora (a
   * guarda de agora). A coorte a só aparece quando S tem trabalho (a leitura em lote do
   * Members). A junção de outro adulto aparece com o estado e sem o id (só quem começou a lê).
   */
  async candidates(
    actor: ProfileMergeActor,
    profileId: string,
    deps: {
      organizes: (profileIds: string[]) => Promise<Set<string>>
      hasWorkBatch: (profileIds: readonly string[]) => Promise<ReadonlyMap<string, boolean>>
      authorityWindow?: AuthorityWindowClock
    },
  ): Promise<ProfileMergeCandidate[]> {
    const window =
      deps.authorityWindow ??
      createAuthorityWindow({
        clock: this.clock,
        unavailable: () => new FamilyAuthorityUnavailableError(),
      })
    const read = async <T>(operation: () => PromiseLike<T>): Promise<T> => {
      window.current()
      const result = await operation()
      window.current()
      return result
    }
    const waiting = await read(() => this.consentCandidates(actor, profileId))
    if (waiting.length) return waiting
    const [self] = await read(() =>
      this.db.select().from(profiles).where(eq(profiles.id, profileId)).limit(1),
    )
    if (!self) return []
    type Pair = {
      origin: ProfileMergeCandidate['origin']
      source: ProfileRow
      target: ProfileRow
      learner: LearnerRow
    }
    const pairs: Pair[] = []
    // (a) Este perfil é F: os provisórios arquivados ligados a ele.
    const linked = await read(() =>
      this.db
        .select({ learner: learners, source: profiles })
        .from(learners)
        .innerJoin(profiles, eq(profiles.id, learners.provisionalProfileId))
        .where(
          and(
            eq(learners.profileId, profileId),
            eq(learners.linkMode, 'link_existing'),
            eq(profiles.status, 'archived'),
          ),
        )
        .limit(10),
    )
    for (const entry of linked)
      pairs.push({
        origin: 'linked_archived',
        source: entry.source,
        target: self,
        learner: entry.learner,
      })
    // (b) Os perfis assumidos da escola na mesma conta, com o mesmo nascimento (ou sem ele).
    const accountUserId = self.accountUserId
    if (accountUserId && self.status === 'active') {
      const taken = await read(() =>
        this.db
          .select({ learner: learners, source: profiles })
          .from(learners)
          .innerJoin(profiles, eq(profiles.id, learners.provisionalProfileId))
          .where(
            and(
              eq(learners.linkMode, 'take_provisional'),
              eq(profiles.status, 'active'),
              eq(profiles.accountUserId, accountUserId),
            ),
          )
          .limit(10),
      )
      const sameChild = (a: ProfileRow, b: ProfileRow) =>
        !a.birthDate || !b.birthDate || a.birthDate === b.birthDate
      for (const entry of taken) {
        if (entry.source.id !== profileId) {
          if (sameChild(entry.source, self) && sameAccount(entry.source, self))
            pairs.push({
              origin: 'taken_provisional',
              source: entry.source,
              target: self,
              learner: entry.learner,
            })
          continue
        }
        // Este perfil é o assumido: os outros perfis ativos e prontos da conta.
        const others = await read(() =>
          this.db
            .select()
            .from(profiles)
            .where(
              and(
                eq(profiles.accountUserId, accountUserId),
                eq(profiles.status, 'active'),
                eq(profiles.admissionState, 'ready'),
                ne(profiles.id, profileId),
              ),
            )
            .orderBy(asc(profiles.sortOrder))
            .limit(10),
        )
        for (const other of others)
          if (sameChild(self, other) && sameAccount(self, other))
            pairs.push({
              origin: 'taken_provisional',
              source: self,
              target: other,
              learner: entry.learner,
            })
      }
    }
    if (!pairs.length) return []
    const organized = await read(() =>
      deps.organizes([...new Set(pairs.flatMap((pair) => [pair.source.id, pair.target.id]))]),
    )
    const sourceIds = [
      ...new Set(
        pairs
          .filter(
            (pair) =>
              pair.origin === 'taken_provisional' &&
              organized.has(pair.target.id) &&
              organized.has(pair.source.id) &&
              pair.source.custodyKind !== null,
          )
          .map((pair) => pair.source.id),
      ),
    ]
    const sources = await read(() =>
      readGuardianAuthorities(
        this.db,
        actor.actorId,
        sourceIds,
        'organize_activities',
        window.current(),
        false,
      ),
    )
    const eligible: Pair[] = []
    for (const pair of pairs) {
      if (!organized.has(pair.target.id)) continue
      if (
        pair.origin === 'taken_provisional' &&
        (!organized.has(pair.source.id) ||
          (pair.source.custodyKind === null
            ? pair.source.accountUserId !== actor.actorId
            : !sources.has(pair.source.id)))
      )
        continue
      if (pair.origin === 'taken_provisional')
        window.narrow(sources.get(pair.source.id)?.validUntil ?? null)
      eligible.push(pair)
    }
    if (!eligible.length) return []
    // Each bounded pair retains its exact latest-row lookup and index order. One statement
    // replaces the per-pair round-trips without scanning or ranking unrelated histories.
    const requestedPairs = sql.join(
      eligible.map(
        (pair, index) => sql`(${index}::integer, ${pair.source.id}::uuid, ${pair.target.id}::uuid)`,
      ),
      sql`, `,
    )
    const histories = await read(() =>
      this.db.execute<{
        pairIndex: number
        id: string | null
        state: ProfileMergeState | null
        startedBy: string | null
      }>(sql`select requested.position as "pairIndex", latest.id, latest.state,
      latest.started_by as "startedBy"
      from (values ${requestedPairs}) as requested(position, source_id, target_id)
      left join lateral (
        select ${runs.id}, ${runs.state}, ${runs.startedBy} from ${runs}
        where ${runs.sourceProfileId}=requested.source_id and ${runs.targetProfileId}=requested.target_id
        order by ${runs.createdAt} desc limit 1
      ) latest on true`),
    )
    const historyByPair = new Map(histories.map((history) => [history.pairIndex, history]))
    const workIds = [
      ...new Set(
        eligible.flatMap((pair, index) =>
          pair.origin === 'linked_archived' && historyByPair.get(index)?.state !== 'done'
            ? [pair.source.id]
            : [],
        ),
      ),
    ]
    const work = workIds.length
      ? await read(() => deps.hasWorkBatch(workIds))
      : new Map<string, boolean>()
    if (work.size !== workIds.length || workIds.some((id) => typeof work.get(id) !== 'boolean'))
      throw new FamilyAuthorityUnavailableError()
    const visible: { pair: Pair; last: (typeof histories)[number] | undefined }[] = []
    for (const [index, pair] of eligible.entries()) {
      const last = historyByPair.get(index)
      if (last?.state === 'done') continue
      if (pair.origin === 'linked_archived' && work.get(pair.source.id) !== true) continue
      visible.push({ pair, last })
    }
    const names = await read(() =>
      institutionNamesOf(
        this.db,
        visible.map((entry) => entry.pair.learner),
      ),
    )
    const result = visible.map(({ pair, last }) => ({
      origin: pair.origin,
      source: { profileId: pair.source.id, name: pair.source.name },
      target: { profileId: pair.target.id, name: pair.target.name },
      institutionName: names.get(schoolCoordinatesKey(pair.learner)) ?? null,
      runId: last?.startedBy === actor.actorId ? last.id : null,
      state: last?.state ?? null,
    }))
    window.current()
    return result
  }

  // ── O consentimento ───────────────────────────────────────────────────────────────────────

  /** Pedidos afetando este perfil são encontráveis por cada signatário na própria sessão. */
  private consentCandidates(
    actor: ProfileMergeActor,
    profileId: string,
  ): Promise<ProfileMergeCandidate[]> {
    return readForOwnRegularSession(
      this.db,
      this.clock,
      { userId: actor.actorId, sessionId: actor.sessionId },
      async (tx, window) => {
        const current = await readGuardianActionProfilesOn(
          tx,
          [profileId],
          window.now,
          window.budget,
        )
        const own = current.get(profileId)?.get(actor.actorId)
        if (!own) return []
        window.narrow(own.until)
        await window.budget()
        const rows = await tx
          .select()
          .from(runs)
          .where(
            and(
              profileMergeRunsOf([profileId]),
              inArray(runs.state, ['preview', 'consented', 'running', 'reverting', 'failed']),
            ),
          )
          .orderBy(asc(runs.id))
          .limit(3)
        if (rows.length > 2) throw new ProfileMergeConsentMismatchError()
        const result: ProfileMergeCandidate[] = []
        for (const row of rows) {
          const raw = row.pendingConsent ?? row.consentRecord
          if (!raw) continue
          const record = ProfileMergeConsentRecordSchema.parse(raw)
          if (!record.guardians?.some((party) => party.userId === actor.actorId)) continue
          if (
            row.state === 'preview' &&
            (!row.previewExpiresAt || row.previewExpiresAt <= window.now)
          )
            continue
          await window.budget()
          const view = await this.viewOf(tx, row, actor.actorId)
          result.push({
            origin: row.origin,
            source: view.source,
            target: view.target,
            institutionName: view.institutionName,
            runId: row.id,
            state: row.state,
          })
        }
        return result
      },
    )
  }

  /**
   * O consentimento do responsável que começou, com login recente: o hash da prévia que ele viu e
   * a escolha de cada item. Confere de novo o par sob as travas (na coorte b, também a conta e o
   * dono de S). A junção fica `consented` e o trabalhador a leva adiante.
   */
  async consent(
    actor: ProfileMergeActor,
    runId: string,
    command: ProfileMergeConsentCommand,
    authorized: ProfileMergeConsentAuthority,
  ): Promise<ProfileMergeView> {
    return writeGuardianProfiles(
      this.db,
      this.clock,
      { userId: actor.actorId, sessionId: actor.sessionId },
      async (tx, budget) => {
        await budget()
        const [hint] = await tx
          .select({
            source: runs.sourceProfileId,
            target: runs.targetProfileId,
            institutionId: runs.institutionId,
            registrationId: runs.registrationId,
            ticketId: runs.ticketId,
          })
          .from(runs)
          .where(eq(runs.id, runId))
          .limit(1)
        if (!hint) throw new ProfileMergeNotFoundError()
        return {
          profileIds: [hint.source, hint.target],
          parties: [],
          beforeProfiles: async (tx, budget) => lockMergeSchoolOn(tx, hint, budget),
        }
      },
      async (tx, context) => {
        await context.budget()
        const [row] = await tx.select().from(runs).where(eq(runs.id, runId)).for('update').limit(1)
        if (!row) throw new ProfileMergeNotFoundError()
        const current = guardianActionRosterForProfiles(context.guardiansByProfile)
        if (!current.some((party) => party.userId === actor.actorId))
          throw new ProfileMergeNotFoundError()
        for (const guardians of context.guardiansByProfile.values())
          for (const guardian of guardians.values()) context.narrow(guardian.until)
        const pair = { sourceProfileId: row.sourceProfileId, targetProfileId: row.targetProfileId }
        const pending = row.pendingConsent
          ? ProfileMergeConsentRecordSchema.parse(row.pendingConsent)
          : null
        const previous =
          pending ??
          (row.consentRecord ? ProfileMergeConsentRecordSchema.parse(row.consentRecord) : null)
        if (
          previous &&
          (previous.runId !== runId ||
            previous.pair.sourceProfileId !== pair.sourceProfileId ||
            previous.pair.targetProfileId !== pair.targetProfileId ||
            previous.previewHash !== command.previewHash ||
            profileMergeChoicesHash(previous.choices) !== profileMergeChoicesHash(command.choices))
        )
          throw new ProfileMergeConsentMismatchError(
            'Todos precisam conferir a mesma prévia e as mesmas escolhas.',
          )
        if (previous) profileMergeConsentHash(previous)
        if (row.state === 'consented' || row.state === 'running' || row.state === 'done') {
          if (!previous?.guardians || !guardianActionConsentComplete(previous.guardians))
            throw new ProfileMergeConsentMismatchError()
          return this.viewOf(tx, row, actor.actorId)
        }
        const now = context.now()
        if (
          row.state !== 'preview' ||
          row.previewHash !== command.previewHash ||
          !row.previewExpiresAt ||
          row.previewExpiresAt <= now
        )
          throw new ProfileMergeConsentMismatchError()
        const cover = profileMergeChoicesCover(previewsOf(row), command.choices)
        if (cover.missing.length || cover.extra.length)
          throw new ProfileMergeConsentMismatchError(
            'Escolha o que fica para cada item antes de confirmar.',
          )
        if (pending && !pending.guardians) throw new ProfileMergeConsentMismatchError()
        if (pending?.guardians && !guardianActionRosterMatches(pending.guardians, current)) {
          await context.budget()
          const [expired] = await tx
            .update(runs)
            .set({ state: 'expired', reason: 'changed', finishedAt: now, updatedAt: now })
            .where(and(eq(runs.id, row.id), eq(runs.state, 'preview')))
            .returning()
          if (!expired) throw new ProfileMergeConsentMismatchError()
          return this.viewOf(tx, expired, actor.actorId)
        }
        if (!pending) {
          if (row.startedBy !== actor.actorId || !('target' in authorized))
            throw new ProfileMergeNotFoundError()
          context.narrow(authorized.target)
          if (row.origin === 'taken_provisional') {
            if (!authorized.source) throw new ProfileMergeConsentMismatchError()
            context.narrow(authorized.source)
          }
        }
        const initiator = context.guardiansByProfile.get(row.targetProfileId)?.get(row.startedBy)
        const sourceInitiator = context.guardiansByProfile
          .get(row.sourceProfileId)
          ?.get(row.startedBy)
        if (
          !initiator?.row.permissions.includes('organize_activities') ||
          (row.origin === 'taken_provisional' &&
            !sourceInitiator?.row.permissions.includes('organize_activities'))
        )
          throw new ProfileMergeConsentMismatchError(
            'A autorização para organizar estes perfis mudou.',
          )
        await context.budget()
        await this.recheckPair(tx, row, row.startedBy)
        const scopeHash = profileMergeConsentScopeHash({
          runId,
          pair,
          previewHash: command.previewHash,
          choices: command.choices,
        })
        if (
          pending?.guardians
            ?.filter((party) => party.userId === actor.actorId)
            .every((party) => party.approval !== null)
        )
          return this.viewOf(tx, row, actor.actorId)
        const guardians = (pending?.guardians ?? current).map((party) =>
          party.userId === actor.actorId && party.approval === null
            ? {
                ...party,
                approval: { sessionId: actor.sessionId, consentedAt: now.toISOString(), scopeHash },
              }
            : party,
        )
        const complete = guardianActionConsentComplete(guardians)
        const record = ProfileMergeConsentRecordSchema.parse({
          runId,
          pair,
          origin: row.origin,
          actorId: row.startedBy,
          sessionId: pending?.sessionId ?? actor.sessionId,
          consentedAt: now.toISOString(),
          previewHash: command.previewHash,
          choices: command.choices,
          guardians,
        })
        await context.budget()
        const [saved] = await tx
          .update(runs)
          .set({
            state: complete ? 'consented' : 'preview',
            pendingConsent: complete ? null : record,
            consentRecord: complete ? record : null,
            consentHash: complete ? profileMergeConsentHash(record) : null,
            consentedAt: complete ? now : null,
            nextAttemptAt: complete ? now : null,
            updatedAt: now,
          })
          .where(
            and(
              eq(runs.id, runId),
              eq(runs.state, 'preview'),
              eq(runs.previewHash, command.previewHash),
            ),
          )
          .returning()
        if (!saved) throw new ProfileMergeConsentMismatchError()
        return this.viewOf(tx, saved, actor.actorId)
      },
      ['active', 'archived'],
    )
  }

  /** O par segue juntável como na prévia (o vínculo, os perfis, o bilhete e, na coorte b, o dono). */
  private async recheckPair(tx: Tx, row: Row, actorId: string) {
    const source = await profileForUpdate(tx, row.sourceProfileId)
    const target = assertTarget(await profileForUpdate(tx, row.targetProfileId))
    await assertNoRemoval(tx, [row.sourceProfileId, row.targetProfileId])
    const learner = await learnerOfProvisional(tx, row.sourceProfileId)
    if (
      !source ||
      !learner ||
      learner.institutionId !== row.institutionId ||
      learner.registrationId !== row.registrationId
    )
      throw new ProfileMergeConsentMismatchError()
    if (row.origin === 'school_ticket') {
      if (!row.ticketId) throw new ProfileMergeConsentMismatchError()
      await this.openTicket(tx, row.ticketId).catch(() => {
        throw new ProfileMergeConsentMismatchError()
      })
      if (learner.linkMode !== null || source.status !== 'active')
        throw new ProfileMergeConsentMismatchError()
    } else if (cohortOf(learner, source, target.id) !== row.origin) {
      throw new ProfileMergeConsentMismatchError()
    }
    if (row.origin === 'taken_provisional')
      await assertSourceAuthority(tx, actorId, source, target, this.clock())
    assertSameBirth(source, target)
  }

  // ── O propósito para os pares ─────────────────────────────────────────────────────────────

  /**
   * O que a junção autoriza agora para o par que pergunta: `preview` em `previewing`; `apply` em
   * `running` quando o passo do par é o seguinte; `revert` em `reverting` quando o passo do par é
   * o próximo a voltar. Janela de 2 s.
   */
  async purpose(input: ProfileMergePurposeRequest): Promise<ProfileMergePurpose> {
    const request = ProfileMergePurposeRequestSchema.parse(input)
    return readAuthSnapshot(this.db, this.clock, async (tx, window) => {
      const frame = (run: ProfileMergePurpose['run']) =>
        ProfileMergePurposeSchema.parse({
          source: 'auth-profile-merge-purpose-v1',
          request,
          run,
          checkedAt: window.now.toISOString(),
          validUntil: window.validUntil(),
        })
      await window.budget()
      const [row] = await tx.select().from(runs).where(eq(runs.id, request.runId)).limit(1)
      if (!row) return frame(null)
      await window.budget()
      const [target] = await tx
        .select({
          accountUserId: profiles.accountUserId,
          familyId: profiles.familyId,
          status: profiles.status,
          createdAt: sql<string>`to_char(${profiles.createdAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
        })
        .from(profiles)
        .where(eq(profiles.id, row.targetProfileId))
        .limit(1)
      if (!target?.accountUserId) return frame(null)
      const steps = stepsOf(row),
        peer = request.peer
      let allows: 'preview' | 'apply' | 'revert' | null =
        row.state === 'previewing'
          ? 'preview'
          : row.state === 'running' && nextProfileMergeStep('running', steps) === peer
            ? 'apply'
            : row.state === 'reverting' && nextProfileMergeStep('reverting', steps) === peer
              ? 'revert'
              : null
      if (allows === 'preview' || allows === 'apply') {
        const current = await readGuardianActionProfilesOn(
          tx,
          [row.sourceProfileId, row.targetProfileId],
          window.now,
          window.budget,
        )
        if (allows === 'apply') {
          if (target.status !== 'active' || !confirmedMergeConsentMatches(row, current, window.now))
            allows = null
        } else {
          await window.budget()
          const session = await readCurrentRegularSession(
            tx,
            { actor: { userId: row.startedBy, sessionId: row.startedSessionId } },
            window.now,
          )
          if (
            !session ||
            session.app === 'escola' ||
            !current
              .get(row.targetProfileId)
              ?.get(row.startedBy)
              ?.row.permissions.includes('organize_activities') ||
            (row.origin === 'taken_provisional' &&
              !current
                .get(row.sourceProfileId)
                ?.get(row.startedBy)
                ?.row.permissions.includes('organize_activities'))
          )
            allows = null
          else window.narrow(session.expiresAt)
        }
        if (allows)
          for (const guardians of current.values())
            for (const guardian of guardians.values()) window.narrow(guardian.until)
      }
      const preview = row.preview ? previewsOf(row).find((entry) => entry.peer === peer) : undefined
      return frame({
        pair: { sourceProfileId: row.sourceProfileId, targetProfileId: row.targetProfileId },
        state: row.state,
        allows,
        consentHash: row.consentHash,
        inventoryHash: preview?.inventoryHash ?? null,
        choicesHash: row.consentHash
          ? profileMergeChoicesHash(profileMergeChoicesOf(choicesOf(row), peer))
          : null,
        target: {
          creatorAccountId: target.accountUserId,
          familyId: target.familyId,
          createdAt: target.createdAt,
        },
      })
    })
  }

  // ── O trabalhador ─────────────────────────────────────────────────────────────────────────

  /** O trabalhador usa o recibo confirmado; não exige que os signatários continuem conectados. */
  private async writeConfirmedMerge<T>(
    lease: ProfileMergeLease,
    execute: (tx: Tx, row: Row, context: GuardianProfilesContext) => Promise<T>,
  ): Promise<T | null> {
    try {
      return await writeGuardianProfileState(
        this.db,
        this.clock,
        async (tx, budget) => {
          await budget()
          const [hint] = await tx
            .select({
              source: runs.sourceProfileId,
              target: runs.targetProfileId,
              institutionId: runs.institutionId,
              registrationId: runs.registrationId,
              ticketId: runs.ticketId,
              consentRecord: runs.consentRecord,
            })
            .from(runs)
            .where(eq(runs.id, lease.runId))
            .limit(1)
          if (!hint) throw new ProfileMergeLeaseLost()
          const record = ProfileMergeConsentRecordSchema.safeParse(hint.consentRecord)
          return {
            profileIds: [hint.source, hint.target],
            parties: record.success
              ? (record.data.guardians?.map((party) => party.userId) ?? [])
              : [],
            beforeProfiles: async (tx, budget) => lockMergeSchoolOn(tx, hint, budget),
          }
        },
        async (tx, context) => {
          await context.budget()
          const row = await this.leased(tx, lease, 'running')
          if (!row) return null
          if (
            context.profileStates.get(row.targetProfileId) !== 'active' ||
            !confirmedMergeConsentMatches(row, context.guardiansByProfile, context.now())
          )
            throw new ProfileMergeConsentMismatchError(
              'A concordância dos responsáveis mudou antes da movimentação.',
            )
          for (const guardians of context.guardiansByProfile.values())
            for (const guardian of guardians.values()) context.narrow(guardian.until)
          context.now()
          return execute(tx, row, context)
        },
        ['active', 'archived'],
      )
    } catch (cause) {
      if (cause instanceof ProfileMergeLeaseLost || cause instanceof ProfileNotFoundError)
        return null
      throw cause
    }
  }

  /** A varredura do trabalhador: as prévias abandonadas soltam o par (vencidas ou paradas). */
  async sweep(): Promise<void> {
    await this.db.transaction((tx) => expireStaleProfileMergeRuns(tx, this.clock()))
  }

  /**
   * Pega até `limit` junções que andam (`consented`, `running`, `reverting`) livres e vencidas, com
   * um arrendamento novo (token sorteado a cada pegada).
   */
  async claim(limit: number, onlyRunId?: string): Promise<ProfileMergeWork[]> {
    const now = this.clock()
    return this.db.transaction(async (tx) => {
      const rows = await tx
        .select()
        .from(runs)
        .where(
          and(
            inArray(runs.state, ['consented', 'running', 'reverting']),
            or(isNull(runs.leaseUntil), lte(runs.leaseUntil, now)),
            or(isNull(runs.nextAttemptAt), lte(runs.nextAttemptAt, now)),
            onlyRunId ? eq(runs.id, onlyRunId) : undefined,
          ),
        )
        .orderBy(asc(runs.nextAttemptAt), asc(runs.id))
        .limit(limit)
        .for('update', { skipLocked: true })
      const work: ProfileMergeWork[] = []
      for (const row of rows) {
        const state = row.state === 'reverting' ? 'reverting' : 'running'
        const leaseToken = randomUUID()
        await tx
          .update(runs)
          .set({
            state,
            leaseToken,
            leaseUntil: new Date(now.getTime() + LEASE_MS),
            updatedAt: now,
          })
          .where(eq(runs.id, row.id))
        const [source] = await tx
          .select({ accountUserId: profiles.accountUserId })
          .from(profiles)
          .where(eq(profiles.id, row.sourceProfileId))
          .limit(1)
        work.push({
          runId: row.id,
          leaseToken,
          origin: row.origin,
          state,
          pair: { sourceProfileId: row.sourceProfileId, targetProfileId: row.targetProfileId },
          sourceAccountUserId: source?.accountUserId ?? null,
          consentHash: row.consentHash ?? '',
          choices: choicesOf(row),
          peers: previewsOf(row),
          steps: stepsOf(row),
          attempts: row.attempts,
        })
      }
      return work
    })
  }

  /** A junção travada só se o arrendamento ainda é de quem pergunta e o estado é o esperado. */
  private async leased(
    tx: Tx,
    lease: ProfileMergeLease,
    state: 'running' | 'reverting',
  ): Promise<Row | null> {
    const [row] = await tx
      .select()
      .from(runs)
      .where(eq(runs.id, lease.runId))
      .for('update')
      .limit(1)
    return row && row.leaseToken === lease.token && row.state === state ? row : null
  }

  /** Grava o passo na junção travada e renova o arrendamento. Devolve os passos gravados. */
  private async writeStep(
    tx: Tx,
    row: Row,
    step: ProfileMergeStep,
    record: Omit<StepRecord, 'at'>,
  ): Promise<ProfileMergeSteps> {
    const now = this.clock()
    const current = stepsOf(row)
    const steps: ProfileMergeSteps = {
      ...current,
      [step]: { ...current[step], ...record, at: now.toISOString() },
    }
    await tx
      .update(runs)
      .set({
        steps: steps as Record<string, Record<string, unknown>>,
        attempts: 0,
        lastError: null,
        leaseUntil: new Date(now.getTime() + LEASE_MS),
        updatedAt: now,
      })
      .where(eq(runs.id, row.id))
    return steps
  }

  /** Renova o arrendamento antes de cada passo; `false` = outro trabalhador pegou a junção. */
  async renewLease(lease: ProfileMergeLease, state: 'running' | 'reverting'): Promise<boolean> {
    const now = this.clock()
    const [row] = await this.db
      .update(runs)
      .set({ leaseUntil: new Date(now.getTime() + LEASE_MS), updatedAt: now })
      .where(and(eq(runs.id, lease.runId), eq(runs.leaseToken, lease.token), eq(runs.state, state)))
      .returning({ id: runs.id })
    return Boolean(row)
  }

  /**
   * Guarda o passo de um par feito (ou desfeito) com o recibo, só com o arrendamento e o estado.
   * Devolve os passos gravados, ou `null` quando o arrendamento já não é de quem pergunta.
   */
  async recordStep(
    lease: ProfileMergeLease,
    state: 'running' | 'reverting',
    step: ProfileMergeStep,
    record: Omit<StepRecord, 'at'>,
  ): Promise<ProfileMergeSteps | null> {
    return this.db.transaction(async (tx) => {
      const row = await this.leased(tx, lease, state)
      return row ? this.writeStep(tx, row, step, record) : null
    })
  }

  /** O fim: `done` (aplicada) ou `reverted` (voltou), soltando o arrendamento. */
  async finish(
    lease: ProfileMergeLease,
    from: 'running' | 'reverting',
    state: 'done' | 'reverted',
  ): Promise<boolean> {
    const now = this.clock()
    const [row] = await this.db
      .update(runs)
      .set({
        state,
        leaseUntil: null,
        leaseToken: null,
        nextAttemptAt: null,
        updatedAt: now,
        finishedAt: now,
      })
      .where(and(eq(runs.id, lease.runId), eq(runs.leaseToken, lease.token), eq(runs.state, from)))
      .returning({ id: runs.id })
    return Boolean(row)
  }

  /**
   * Começa a volta (uma recusa definitiva de um passo): o arrendamento continua com quem pegou, e
   * os passos voltam relidos do banco. `null` = o arrendamento ou o estado já não conferem.
   */
  async startReverting(
    lease: ProfileMergeLease,
    reason: ProfileMergeReason,
  ): Promise<ProfileMergeSteps | null> {
    const now = this.clock()
    const [row] = await this.db
      .update(runs)
      .set({
        state: 'reverting',
        reason,
        attempts: 0,
        lastError: null,
        nextAttemptAt: now,
        leaseUntil: new Date(now.getTime() + LEASE_MS),
        updatedAt: now,
      })
      .where(
        and(eq(runs.id, lease.runId), eq(runs.leaseToken, lease.token), eq(runs.state, 'running')),
      )
      .returning({ steps: runs.steps })
    return row ? stepsOf(row) : null
  }

  /**
   * Uma falha do passo, numa transação só e com o arrendamento: espera crescente (1 minuto,
   * dobrando, até 1 hora) e solta o arrendamento. Na quinta seguida: na aplicação, o passo incerto
   * de um par entra no registro (a resposta pode ter se perdido depois de ele aplicar) e a junção
   * começa a volta; na volta, a junção fica `failed` para a equipe.
   */
  async failStep(
    lease: ProfileMergeLease,
    state: 'running' | 'reverting',
    step: ProfileMergeStep,
    error: string,
  ): Promise<'retry' | 'reverting' | 'failed' | 'lost'> {
    return this.db.transaction(async (tx) => {
      const row = await this.leased(tx, lease, state)
      if (!row) return 'lost'
      const now = this.clock()
      const attempts = row.attempts + 1
      const release = {
        leaseUntil: null,
        leaseToken: null,
        lastError: error.slice(0, 200),
        updatedAt: now,
      }
      if (attempts < PROFILE_MERGE_MAX_ATTEMPTS) {
        await tx
          .update(runs)
          .set({
            ...release,
            attempts,
            nextAttemptAt: new Date(
              now.getTime() + Math.min(3_600_000, 60_000 * 2 ** (attempts - 1)),
            ),
          })
          .where(eq(runs.id, row.id))
        return 'retry'
      }
      if (state === 'reverting') {
        await tx
          .update(runs)
          .set({ ...release, attempts, state: 'failed', nextAttemptAt: null, finishedAt: now })
          .where(eq(runs.id, row.id))
        return 'failed'
      }
      const current = stepsOf(row)
      const steps: ProfileMergeSteps =
        step === 'members' || step === 'hub' || step === 'institutions'
          ? {
              ...current,
              [step]: { state: 'done', receipt: { uncertain: true }, at: now.toISOString() },
            }
          : current
      await tx
        .update(runs)
        .set({
          ...release,
          attempts: 0,
          state: 'reverting',
          reason: 'step_failed',
          steps: steps as Record<string, Record<string, unknown>>,
          nextAttemptAt: now,
        })
        .where(eq(runs.id, row.id))
      return 'reverting'
    })
  }

  prepareStaffRevert(
    actor: ProfileMergeActor,
    runId: string,
    command: PrepareProfileMergeStaffCase,
  ): Promise<ProfileMergeStaffCaseView> {
    return this.staffCases.prepare(
      { userId: actor.actorId, sessionId: actor.sessionId },
      runId,
      command,
    )
  }

  readStaffRevert(
    actor: ProfileMergeActor,
    runId: string,
    caseId: string,
  ): Promise<ProfileMergeStaffCaseView> {
    return this.staffCases.read(
      { userId: actor.actorId, sessionId: actor.sessionId },
      runId,
      caseId,
    )
  }

  requestRevert(
    actor: ProfileMergeActor,
    runId: string,
    command: ConfirmProfileMergeStaffCase,
  ): Promise<ProfileMergeStaffCaseView> {
    return this.staffCases.confirm(
      { userId: actor.actorId, sessionId: actor.sessionId },
      runId,
      command,
    )
  }

  // ── Os passos do Auth (cada um grava o passo na mesma transação da mudança) ─────────────────

  /**
   * `auth_fence`: S arquivado (a cerca: o crachá e a sessão de perfil em casa só valem com o
   * perfil ativo) e as sessões abertas do crachá dele encerradas. Guarda o estado de antes, no
   * mesmo commit do passo. As travas do par antes da linha da junção (a ordem do começo).
   * `null` = o arrendamento já não é de quem pergunta.
   */
  async applyFence(lease: ProfileMergeLease): Promise<ProfileMergeSteps | null> {
    return this.writeConfirmedMerge(lease, async (tx, row, context) => {
      if (stepsOf(row).auth_fence) return stepsOf(row)
      await context.budget()
      await this.recheckPair(tx, row, row.startedBy)
      const source = await profileForUpdate(tx, row.sourceProfileId)
      if (!source) throw new ProfileMergeNotFoundError()
      const now = context.now()
      const before = { status: source.status }
      if (source.status !== 'archived') {
        await tx
          .update(profiles)
          .set({ status: 'archived', updatedAt: now })
          .where(eq(profiles.id, source.id))
        await tx
          .update(profileAdmissions)
          .set({
            status: 'cancelled',
            completedAt: now,
            leaseId: null,
            leaseUntil: null,
            updatedAt: now,
          })
          .where(
            and(
              eq(profileAdmissions.profileId, source.id),
              eq(profileAdmissions.status, 'pending'),
            ),
          )
      }
      await tx
        .update(sessions)
        .set({ endedAt: now, endReason: 'perfil_ligado' })
        .where(and(eq(sessions.profileId, source.id), isNull(sessions.endedAt)))
      return this.writeStep(tx, row, 'auth_fence', { state: 'done', before })
    })
  }

  /**
   * A volta da cerca: S volta ao estado de antes se ainda está como a junção deixou, e só se a
   * conta dona de S tem lugar no teto de perfis (`maxProfiles`, lido pelo serviço; o arquivado não
   * conta, e a família pode ter usado a vaga). Sem lugar, S fica arquivado com o que voltou para ele
   * (o recibo conta `preserved`, motivo `profile_limit`).
   */
  async revertFence(
    lease: ProfileMergeLease,
    maxProfiles: number | null,
  ): Promise<ProfileMergeSteps | null> {
    return this.db.transaction(async (tx) => {
      const row = await this.leased(tx, lease, 'reverting')
      if (!row) return null
      const record = stepsOf(row).auth_fence
      if (record?.state !== 'done') return stepsOf(row)
      const before = record.before as { status?: string } | undefined
      const source = await profileForUpdate(tx, row.sourceProfileId)
      let preserved = 0
      if (source && before?.status === 'active' && source.status === 'archived') {
        if (source.accountUserId) {
          // A mesma trava do criar perfil (`createWithinLimit`): a contagem e a volta juntas.
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${source.accountUserId}`}, 0))`,
          )
          if (maxProfiles === null) throw new Error('profile merge: teto de perfis desconhecido')
          const [agg] = await tx
            .select({ count: sql<number>`count(*)::int` })
            .from(profiles)
            .where(
              and(eq(profiles.accountUserId, source.accountUserId), eq(profiles.status, 'active')),
            )
          if ((agg?.count ?? 0) >= maxProfiles) preserved = 1
        }
        if (!preserved)
          await tx
            .update(profiles)
            .set({ status: 'active', updatedAt: this.clock() })
            .where(eq(profiles.id, source.id))
      }
      return this.writeStep(tx, row, 'auth_fence', {
        state: 'reverted',
        receipt: preserved ? { preserved, reason: 'profile_limit' } : { preserved },
      })
    })
  }

  /**
   * `auth_link`: o vínculo da matrícula vai para F em `link_existing`, o crachá em uso vai junto e,
   * na coorte c, o bilhete é resgatado. Confere que o vínculo ainda é o da prévia. As travas na
   * ordem do resgate do bilhete (a do aluno, o bilhete, o vínculo).
   */
  async applyLink(lease: ProfileMergeLease): Promise<ProfileMergeSteps | null> {
    return this.writeConfirmedMerge(lease, async (tx, row, context) => {
      if (stepsOf(row).auth_link) return stepsOf(row)
      await context.budget()
      await assertNoRemoval(tx, [row.sourceProfileId, row.targetProfileId])
      const ticket =
        row.origin === 'school_ticket' && row.ticketId
          ? await this.openTicket(tx, row.ticketId).catch(() => {
              throw new ProfileMergeConsentMismatchError()
            })
          : null
      const [learner] = await tx
        .select()
        .from(learners)
        .where(
          and(
            eq(learners.institutionId, row.institutionId),
            eq(learners.registrationId, row.registrationId),
          ),
        )
        .for('update')
        .limit(1)
      if (!learner || learner.provisionalProfileId !== row.sourceProfileId)
        throw new ProfileMergeConsentMismatchError()
      const expected =
        row.origin === 'school_ticket'
          ? learner.linkMode === null && learner.profileId === row.sourceProfileId
          : row.origin === 'taken_provisional'
            ? learner.linkMode === 'take_provisional' && learner.profileId === row.sourceProfileId
            : learner.linkMode === 'link_existing' && learner.profileId === row.targetProfileId
      if (!expected) throw new ProfileMergeConsentMismatchError()
      const now = context.now()
      const actorId = row.startedBy
      const before = {
        learner: {
          profileId: learner.profileId,
          linkMode: learner.linkMode,
          linkedBy: learner.linkedBy,
          linkedAt: learner.linkedAt?.toISOString() ?? null,
        },
        badgeIds: [] as string[],
        ticket: null as null | { id: string },
      }
      if (row.origin !== 'linked_archived') {
        await tx
          .update(learners)
          .set({
            profileId: row.targetProfileId,
            linkMode: 'link_existing',
            linkedBy: actorId,
            linkedAt: now,
            updatedAt: now,
          })
          .where(
            and(
              eq(learners.institutionId, row.institutionId),
              eq(learners.registrationId, row.registrationId),
            ),
          )
      }
      const moved = await tx
        .update(badges)
        .set({ profileId: row.targetProfileId })
        .where(
          and(
            eq(badges.institutionId, row.institutionId),
            eq(badges.registrationId, row.registrationId),
            eq(badges.state, 'active'),
            eq(badges.profileId, row.sourceProfileId),
          ),
        )
        .returning({ id: badges.id })
      before.badgeIds = moved.map((badge) => badge.id)
      if (ticket) {
        await tx
          .update(tickets)
          .set({
            state: 'redeemed',
            redeemedBy: actorId,
            redeemedAt: now,
            redeemedProfileId: row.targetProfileId,
            redemptionMode: 'link_existing',
          })
          .where(eq(tickets.id, ticket.id))
        before.ticket = { id: ticket.id }
      }
      return this.writeStep(tx, row, 'auth_link', { state: 'done', before })
    })
  }

  /** A volta do vínculo: só o que ainda está como a junção deixou, com o passo no mesmo commit. */
  async revertLink(lease: ProfileMergeLease): Promise<ProfileMergeSteps | null> {
    return this.db.transaction(async (tx) => {
      const row = await this.leased(tx, lease, 'reverting')
      if (!row) return null
      const record = stepsOf(row).auth_link
      if (record?.state !== 'done') return stepsOf(row)
      const before = record.before as LinkBefore | undefined
      await lockLearner(tx, row.institutionId, row.registrationId)
      let preserved = 0
      const [ticket] = before?.ticket
        ? await tx
            .select({ id: tickets.id })
            .from(tickets)
            .where(eq(tickets.id, before.ticket.id))
            .for('update')
            .limit(1)
        : []
      const [learner] = await tx
        .select()
        .from(learners)
        .where(
          and(
            eq(learners.institutionId, row.institutionId),
            eq(learners.registrationId, row.registrationId),
          ),
        )
        .for('update')
        .limit(1)
      if (before?.learner && row.origin !== 'linked_archived') {
        if (learner?.profileId === row.targetProfileId && learner.linkMode === 'link_existing')
          await tx
            .update(learners)
            .set({
              profileId: before.learner.profileId,
              linkMode: before.learner.linkMode,
              linkedBy: before.learner.linkedBy,
              linkedAt: before.learner.linkedAt ? new Date(before.learner.linkedAt) : null,
              updatedAt: this.clock(),
            })
            .where(
              and(
                eq(learners.institutionId, row.institutionId),
                eq(learners.registrationId, row.registrationId),
              ),
            )
        else preserved += 1
      }
      if (before?.badgeIds?.length)
        await tx
          .update(badges)
          .set({ profileId: row.sourceProfileId })
          .where(
            and(inArray(badges.id, before.badgeIds), eq(badges.profileId, row.targetProfileId)),
          )
      if (ticket) {
        const [other] = await tx
          .select({ id: tickets.id })
          .from(tickets)
          .where(
            and(
              eq(tickets.institutionId, row.institutionId),
              eq(tickets.registrationId, row.registrationId),
              eq(tickets.state, 'pending'),
            ),
          )
          .limit(1)
        if (other) preserved += 1
        else
          await tx
            .update(tickets)
            .set({
              state: 'pending',
              redeemedBy: null,
              redeemedAt: null,
              redeemedProfileId: null,
              redemptionMode: null,
            })
            .where(
              and(eq(tickets.id, ticket.id), eq(tickets.redeemedProfileId, row.targetProfileId)),
            )
      }
      return this.writeStep(tx, row, 'auth_link', { state: 'reverted', receipt: { preserved } })
    })
  }

  /** A junção que prende o perfil provisório do bilhete (o resgate não anda enquanto ela existe). */
  async liveForSource(
    sourceProfileId: string,
  ): Promise<{ runId: string; startedBy: string } | null> {
    const [row] = await this.db
      .select({ id: runs.id, startedBy: runs.startedBy })
      .from(runs)
      .where(and(eq(runs.sourceProfileId, sourceProfileId), inArray(runs.state, HOLDING)))
      .limit(1)
    return row ? { runId: row.id, startedBy: row.startedBy } : null
  }
}
