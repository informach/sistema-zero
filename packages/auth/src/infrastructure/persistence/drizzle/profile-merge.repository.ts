import { randomUUID } from 'node:crypto'
import {
  PROFILE_MERGE_LIVE_STATES,
  PROFILE_MERGE_PREVIEW_TTL_MS,
  PROFILE_MERGE_PURPOSE_WINDOW_MS,
  PROFILE_MERGE_STEPS,
  type ProfileMergeCandidate,
  type ProfileMergeChoices,
  type ProfileMergeConsentCommand,
  ProfileMergeConsentRecordSchema,
  type ProfileMergeOrigin,
  type ProfileMergePair,
  type ProfileMergePeer,
  type ProfileMergePeerPreview,
  ProfileMergePeerPreviewSchema,
  type ProfileMergePurpose,
  type ProfileMergePurposeRequest,
  ProfileMergePurposeRequestSchema,
  ProfileMergePurposeSchema,
  type ProfileMergeReason,
  type ProfileMergeState,
  type ProfileMergeStep,
  type ProfileMergeView,
  ProfileMergeViewSchema,
  profileMergeChoicesCover,
  profileMergeChoicesHash,
  profileMergeChoicesOf,
  profileMergeConsentHash,
  profileMergePreviewHash,
} from '@sistemazero/core/profile-merge'
import { and, asc, desc, eq, inArray, isNull, lte, ne, or, type SQL, sql } from 'drizzle-orm'
import {
  ProfileMergeBirthDateMismatchError,
  ProfileMergeConflictError,
  ProfileMergeConsentMismatchError,
  ProfileMergeNotAllowedError,
  ProfileMergeNotFoundError,
} from '../../../domain/profile-merge/errors'
import { SchoolAccessUnavailableError } from '../../../domain/school-access/errors'
import type { Database } from './db'
import { withCurrentParentCommand } from './parent-session-state'
import {
  institutionBadges as badges,
  learnerRemovalOperations,
  institutionLearnerProfiles as learners,
  profileAdmissions,
  profileGuardians,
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

export interface ProfileMergeActor {
  actorId: string
  sessionId: string
}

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
async function lockPair(tx: Tx, pair: ProfileMergePair) {
  for (const id of [pair.sourceProfileId, pair.targetProfileId].sort())
    await tx.execute(lockKey(id))
}

/** A mesma trava do resgate do bilhete (`school-learner:<escola>:<matrícula>`). */
async function lockLearner(tx: Tx, institutionId: string, registrationId: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`school-learner:${institutionId}:${registrationId}`}, 0))`,
  )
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
async function assertTarget(tx: Tx, target: ProfileRow | null): Promise<ProfileRow> {
  if (
    target?.status !== 'active' ||
    target.accountUserId === null ||
    target.admissionState !== 'ready' ||
    target.custodyKind === 'institutional_provisional'
  )
    throw new ProfileMergeNotAllowedError()
  const [removal] = await tx
    .select({ id: learnerRemovalOperations.id })
    .from(learnerRemovalOperations)
    .where(
      and(
        eq(learnerRemovalOperations.profileId, target.id),
        inArray(learnerRemovalOperations.state, ['scheduled', 'erasing', 'review']),
      ),
    )
    .limit(1)
  if (removal) throw new ProfileMergeNotAllowedError()
  return target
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
 * Quem junta o perfil assumido (coorte b) manda nele como dono: no perfil legado (sem custódia), a
 * conta dona; no perfil da família, a guarda principal ativa. Organizar as atividades não basta: a
 * junção arquiva S e leva o que é dele para F, o que pede o mesmo que arquivar o perfil.
 */
async function ownsSource(db: Reader, actorId: string, source: ProfileRow): Promise<boolean> {
  if (source.custodyKind === null) return source.accountUserId === actorId
  const [guardian] = await db
    .select({ userId: profileGuardians.userId })
    .from(profileGuardians)
    .where(
      and(
        eq(profileGuardians.profileId, source.id),
        eq(profileGuardians.userId, actorId),
        eq(profileGuardians.role, 'principal'),
        eq(profileGuardians.state, 'active'),
      ),
    )
    .limit(1)
  return Boolean(guardian)
}

const SOURCE_AUTHORITY_MESSAGE =
  'Só o responsável principal pelo perfil que veio da escola pode juntar os dois perfis, e os dois precisam ser da mesma família.'

async function assertSourceAuthority(
  db: Reader,
  actorId: string,
  source: ProfileRow,
  target: ProfileRow,
) {
  if (!sameAccount(source, target) || !(await ownsSource(db, actorId, source)))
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

/** O nome da escola do vínculo: o do bilhete mais novo ou, sem bilhete, o do crachá. */
async function institutionNameOf(
  db: Reader,
  institutionId: string,
  registrationId: string,
): Promise<string | null> {
  const [ticket] = await db
    .select({ name: tickets.institutionName })
    .from(tickets)
    .where(
      and(eq(tickets.institutionId, institutionId), eq(tickets.registrationId, registrationId)),
    )
    .orderBy(desc(tickets.createdAt))
    .limit(1)
  if (ticket) return ticket.name
  const [badge] = await db
    .select({ name: badges.institutionName })
    .from(badges)
    .where(and(eq(badges.institutionId, institutionId), eq(badges.registrationId, registrationId)))
    .limit(1)
  return badge?.name ?? null
}

function stepsOf(row: Pick<Row, 'steps'>): ProfileMergeSteps {
  return (row.steps ?? {}) as ProfileMergeSteps
}

function previewsOf(row: Row): ProfileMergePeerPreview[] {
  return (row.preview ?? []).map((peer) => ProfileMergePeerPreviewSchema.parse(peer))
}

function choicesOf(row: Row): ProfileMergeChoices {
  const record = row.consentRecord as { choices?: ProfileMergeChoices } | null
  return record?.choices ?? {}
}

/** O erro de índice único (23505), também embrulhado em `cause` pelo Drizzle. */
function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error
  for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth++) {
    if ((current as { code?: unknown }).code === '23505') return true
    current = (current as { cause?: unknown }).cause
  }
  return false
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
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  // ── Começar ────────────────────────────────────────────────────────────────────────────────

  /**
   * As coortes a e b. `authorized` traz até quando vale a guarda de agora do adulto (2 s) sobre
   * cada perfil que ele organiza; F sempre, S só na coorte b (S da coorte a não tem guarda). Na
   * coorte b, S e F são da mesma conta e o adulto é o dono de S (conta dona ou guarda principal).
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
      const target = await assertTarget(tx, await profileForUpdate(tx, pair.targetProfileId))
      if (!source) throw new ProfileMergeNotAllowedError()
      const learner = await learnerOfProvisional(tx, source.id)
      const origin = cohortOf(learner, source, target.id)
      if (!origin || !learner) throw new ProfileMergeNotAllowedError()
      await assertNotMerged(tx, source.id)
      if (origin === 'taken_provisional') {
        if (!authorized.source) throw new ProfileMergeNotAllowedError()
        await assertSourceAuthority(tx, actor.actorId, source, target)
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
      const target = await assertTarget(tx, await profileForUpdate(tx, input.targetProfileId))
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
    await this.db.transaction((tx) =>
      expireStaleProfileMergeRuns(tx, this.clock(), eq(runs.id, runId)),
    )
    const [row] = await this.db
      .select()
      .from(runs)
      .where(and(eq(runs.id, runId), eq(runs.startedBy, actor.actorId)))
      .limit(1)
    if (!row) throw new ProfileMergeNotFoundError()
    return this.viewOf(this.db, row)
  }

  /** A junção para a equipe (a volta pelo superadmin), sem conferir quem começou. */
  async readForStaff(runId: string): Promise<ProfileMergeView> {
    const [row] = await this.db.select().from(runs).where(eq(runs.id, runId)).limit(1)
    if (!row) throw new ProfileMergeNotFoundError()
    return this.viewOf(this.db, row)
  }

  private async viewOf(db: Reader, row: Row): Promise<ProfileMergeView> {
    const names = await db
      .select({ id: profiles.id, name: profiles.name })
      .from(profiles)
      .where(inArray(profiles.id, [row.sourceProfileId, row.targetProfileId]))
    const nameOf = (id: string) => names.find((entry) => entry.id === id)?.name ?? 'Perfil'
    const institutionName = await institutionNameOf(db, row.institutionId, row.registrationId)
    const steps = stepsOf(row)
    const failedStep = row.state === 'failed' ? nextProfileMergeStep('reverting', steps) : null
    return ProfileMergeViewSchema.parse({
      runId: row.id,
      origin: row.origin,
      state: row.state,
      source: { profileId: row.sourceProfileId, name: nameOf(row.sourceProfileId) },
      target: { profileId: row.targetProfileId, name: nameOf(row.targetProfileId) },
      institutionName,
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
   * guarda de agora). A coorte a só aparece quando S tem trabalho (`hasWork`, a leitura do
   * Members). A junção de outro adulto aparece com o estado e sem o id (só quem começou a lê).
   */
  async candidates(
    actor: Pick<ProfileMergeActor, 'actorId'>,
    profileId: string,
    deps: {
      organizes: (profileIds: string[]) => Promise<Set<string>>
      hasWork: (profileId: string) => Promise<boolean>
    },
  ): Promise<ProfileMergeCandidate[]> {
    const [self] = await this.db.select().from(profiles).where(eq(profiles.id, profileId)).limit(1)
    if (!self) return []
    type Pair = {
      origin: ProfileMergeCandidate['origin']
      source: ProfileRow
      target: ProfileRow
      learner: LearnerRow
    }
    const pairs: Pair[] = []
    // (a) Este perfil é F: os provisórios arquivados ligados a ele.
    const linked = await this.db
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
      .limit(10)
    for (const entry of linked)
      pairs.push({
        origin: 'linked_archived',
        source: entry.source,
        target: self,
        learner: entry.learner,
      })
    // (b) Os perfis assumidos da escola na mesma conta, com o mesmo nascimento (ou sem ele).
    if (self.accountUserId && self.status === 'active') {
      const taken = await this.db
        .select({ learner: learners, source: profiles })
        .from(learners)
        .innerJoin(profiles, eq(profiles.id, learners.provisionalProfileId))
        .where(
          and(
            eq(learners.linkMode, 'take_provisional'),
            eq(profiles.status, 'active'),
            eq(profiles.accountUserId, self.accountUserId),
          ),
        )
        .limit(10)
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
        const others = await this.db
          .select()
          .from(profiles)
          .where(
            and(
              eq(profiles.accountUserId, self.accountUserId),
              eq(profiles.status, 'active'),
              eq(profiles.admissionState, 'ready'),
              ne(profiles.id, profileId),
            ),
          )
          .orderBy(asc(profiles.sortOrder))
          .limit(10)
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
    const organized = await deps.organizes([
      ...new Set(pairs.flatMap((pair) => [pair.source.id, pair.target.id])),
    ])
    const out: ProfileMergeCandidate[] = []
    for (const pair of pairs) {
      if (!organized.has(pair.target.id)) continue
      if (
        pair.origin === 'taken_provisional' &&
        (!organized.has(pair.source.id) || !(await ownsSource(this.db, actor.actorId, pair.source)))
      )
        continue
      const [last] = await this.db
        .select({ id: runs.id, state: runs.state, startedBy: runs.startedBy })
        .from(runs)
        .where(
          and(eq(runs.sourceProfileId, pair.source.id), eq(runs.targetProfileId, pair.target.id)),
        )
        .orderBy(desc(runs.createdAt))
        .limit(1)
      if (last?.state === 'done') continue
      if (pair.origin === 'linked_archived' && !(await deps.hasWork(pair.source.id))) continue
      out.push({
        origin: pair.origin,
        source: { profileId: pair.source.id, name: pair.source.name },
        target: { profileId: pair.target.id, name: pair.target.name },
        institutionName: await institutionNameOf(
          this.db,
          pair.learner.institutionId,
          pair.learner.registrationId,
        ),
        runId: last && last.startedBy === actor.actorId ? last.id : null,
        state: last?.state ?? null,
      })
    }
    return out
  }

  // ── O consentimento ───────────────────────────────────────────────────────────────────────

  /**
   * O consentimento do responsável que começou, com login recente: o hash da prévia que ele viu e
   * a escolha de cada item. Confere de novo o par sob as travas (na coorte b, também a conta e o
   * dono de S). A junção fica `consented` e o trabalhador a leva adiante.
   */
  async consent(
    actor: ProfileMergeActor,
    runId: string,
    command: ProfileMergeConsentCommand,
    authorized: { target: Date; source: Date | null },
  ): Promise<ProfileMergeView> {
    return this.db.transaction(async (tx) => {
      const [hint] = await tx
        .select({ source: runs.sourceProfileId, target: runs.targetProfileId })
        .from(runs)
        .where(and(eq(runs.id, runId), eq(runs.startedBy, actor.actorId)))
        .limit(1)
      if (!hint) throw new ProfileMergeNotFoundError()
      const pair = { sourceProfileId: hint.source, targetProfileId: hint.target }
      await lockPair(tx, pair)
      await expireStaleProfileMergeRuns(tx, this.clock(), eq(runs.id, runId))
      return withCurrentParentCommand(
        tx,
        actor.actorId,
        actor.sessionId,
        this.clock,
        true,
        async ({ now }) => {
          const [row] = await tx
            .select()
            .from(runs)
            .where(eq(runs.id, runId))
            .for('update')
            .limit(1)
          if (!row) throw new ProfileMergeNotFoundError()
          if (row.state === 'consented' || row.state === 'running' || row.state === 'done') {
            // Repetir o mesmo consentimento devolve a junção como está.
            if (row.previewHash === command.previewHash) return this.viewOf(tx, row)
            throw new ProfileMergeConsentMismatchError()
          }
          if (row.state !== 'preview' || row.previewHash !== command.previewHash)
            throw new ProfileMergeConsentMismatchError()
          const peers = previewsOf(row)
          const cover = profileMergeChoicesCover(peers, command.choices)
          if (cover.missing.length || cover.extra.length)
            throw new ProfileMergeConsentMismatchError(
              'Escolha o que fica para cada item antes de confirmar.',
            )
          await this.recheckPair(tx, row, actor.actorId)
          const at = this.clock().getTime()
          if (
            authorized.target.getTime() <= at ||
            (row.origin === 'taken_provisional' && (authorized.source?.getTime() ?? 0) <= at)
          )
            throw new SchoolAccessUnavailableError()
          const record = ProfileMergeConsentRecordSchema.parse({
            runId: row.id,
            pair,
            origin: row.origin,
            actorId: actor.actorId,
            sessionId: actor.sessionId,
            consentedAt: now.toISOString(),
            previewHash: row.previewHash,
            choices: command.choices,
          })
          const [saved] = await tx
            .update(runs)
            .set({
              state: 'consented',
              consentRecord: record as unknown as Record<string, unknown>,
              consentHash: profileMergeConsentHash(record),
              consentedAt: now,
              nextAttemptAt: now,
              updatedAt: now,
            })
            .where(and(eq(runs.id, runId), eq(runs.state, 'preview')))
            .returning()
          if (!saved) throw new ProfileMergeConsentMismatchError()
          return this.viewOf(tx, saved)
        },
      )
    })
  }

  /** O par segue juntável como na prévia (o vínculo, os perfis, o bilhete e, na coorte b, o dono). */
  private async recheckPair(tx: Tx, row: Row, actorId: string) {
    const source = await profileForUpdate(tx, row.sourceProfileId)
    const target = await assertTarget(tx, await profileForUpdate(tx, row.targetProfileId))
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
    if (row.origin === 'taken_provisional') await assertSourceAuthority(tx, actorId, source, target)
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
    const checkedAt = this.clock()
    const [row] = await this.db.select().from(runs).where(eq(runs.id, request.runId)).limit(1)
    // O nascimento de F com os microssegundos do banco (os pares gravam o retrato do sujeito em
    // UTC6, e o Date do JavaScript perderia os microssegundos).
    const [target] = row
      ? await this.db
          .select({
            accountUserId: profiles.accountUserId,
            familyId: profiles.familyId,
            createdAt: sql<string>`to_char(${profiles.createdAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
          })
          .from(profiles)
          .where(eq(profiles.id, row.targetProfileId))
          .limit(1)
      : []
    const frame = (run: ProfileMergePurpose['run']) =>
      ProfileMergePurposeSchema.parse({
        source: 'auth-profile-merge-purpose-v1',
        request,
        run,
        checkedAt: checkedAt.toISOString(),
        validUntil: new Date(checkedAt.getTime() + PROFILE_MERGE_PURPOSE_WINDOW_MS).toISOString(),
      })
    if (!row || !target?.accountUserId) return frame(null)
    const steps = stepsOf(row)
    const peer = request.peer as ProfileMergePeer
    const allows =
      row.state === 'previewing'
        ? 'preview'
        : row.state === 'running' && nextProfileMergeStep('running', steps) === peer
          ? 'apply'
          : row.state === 'reverting' && nextProfileMergeStep('reverting', steps) === peer
            ? 'revert'
            : null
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
  }

  // ── O trabalhador ─────────────────────────────────────────────────────────────────────────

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

  /**
   * A equipe desfaz uma junção pronta, ou retoma a volta de uma `failed` (superadmin). As travas
   * do par vêm antes da linha (a mesma ordem do começo e do gatilho de uma junção viva por perfil).
   */
  async requestRevert(runId: string, staffId: string): Promise<void> {
    try {
      await this.db.transaction(async (tx) => {
        const [hint] = await tx
          .select({ source: runs.sourceProfileId, target: runs.targetProfileId })
          .from(runs)
          .where(eq(runs.id, runId))
          .limit(1)
        if (!hint) throw new ProfileMergeConflictError()
        await lockPair(tx, { sourceProfileId: hint.source, targetProfileId: hint.target })
        const [row] = await tx.select().from(runs).where(eq(runs.id, runId)).for('update').limit(1)
        if (row?.state !== 'done' && row?.state !== 'failed') throw new ProfileMergeConflictError()
        const now = this.clock()
        await tx
          .update(runs)
          .set({
            state: 'reverting',
            reason: row.state === 'done' ? 'reverted_by_staff' : row.reason,
            revertRequestedBy: staffId,
            attempts: 0,
            lastError: null,
            nextAttemptAt: now,
            leaseUntil: null,
            leaseToken: null,
            finishedAt: null,
            updatedAt: now,
          })
          .where(eq(runs.id, runId))
      })
    } catch (error) {
      // Outra junção viva já prende S ou F (o índice único ou o gatilho): a equipe resolve antes.
      if (isUniqueViolation(error)) throw new ProfileMergeConflictError()
      throw error
    }
  }

  // ── Os passos do Auth (cada um grava o passo na mesma transação da mudança) ─────────────────

  private async pairOf(tx: Tx, runId: string): Promise<ProfileMergePair | null> {
    const [hint] = await tx
      .select({ source: runs.sourceProfileId, target: runs.targetProfileId })
      .from(runs)
      .where(eq(runs.id, runId))
      .limit(1)
    return hint ? { sourceProfileId: hint.source, targetProfileId: hint.target } : null
  }

  /**
   * `auth_fence`: S arquivado (a cerca: o crachá e a sessão de perfil em casa só valem com o
   * perfil ativo) e as sessões abertas do crachá dele encerradas. Guarda o estado de antes, no
   * mesmo commit do passo. As travas do par antes da linha da junção (a ordem do começo).
   * `null` = o arrendamento já não é de quem pergunta.
   */
  async applyFence(lease: ProfileMergeLease): Promise<ProfileMergeSteps | null> {
    return this.db.transaction(async (tx) => {
      const pair = await this.pairOf(tx, lease.runId)
      if (!pair) return null
      await lockPair(tx, pair)
      const row = await this.leased(tx, lease, 'running')
      if (!row) return null
      if (stepsOf(row).auth_fence) return stepsOf(row)
      const source = await profileForUpdate(tx, row.sourceProfileId)
      if (!source) throw new ProfileMergeNotFoundError()
      const now = this.clock()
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
    return this.db.transaction(async (tx) => {
      const row = await this.leased(tx, lease, 'running')
      if (!row) return null
      if (stepsOf(row).auth_link) return stepsOf(row)
      await lockLearner(tx, row.institutionId, row.registrationId)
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
      const now = this.clock()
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
