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
import { and, asc, desc, eq, inArray, isNull, lte, ne, or, sql } from 'drizzle-orm'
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

/** A autorização da guarda de agora (2 s), conferida de novo no fim do SQL. */
export type ProfileMergeAuthorization = (profileId: string) => Promise<Date | null>

/** O que o trabalhador do Auth precisa de uma junção para andar. */
export interface ProfileMergeWork {
  runId: string
  origin: ProfileMergeOrigin
  state: 'running' | 'reverting'
  pair: ProfileMergePair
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

const LIVE = [...PROFILE_MERGE_LIVE_STATES] as ProfileMergeState[]
const LEASE_MS = 2 * 60_000
/** Tentativas de um passo antes de a junção voltar (ou, na volta, ir para a equipe). */
export const PROFILE_MERGE_MAX_ATTEMPTS = 5

function lockKey(profileId: string) {
  return sql`select pg_advisory_xact_lock(hashtextextended(${`profile-merge:${profileId}`}, 0))`
}

async function lockPair(tx: Tx, pair: ProfileMergePair) {
  for (const id of [pair.sourceProfileId, pair.targetProfileId].sort())
    await tx.execute(lockKey(id))
}

async function profileForUpdate(tx: Tx, id: string): Promise<ProfileRow | null> {
  const [row] = await tx.select().from(profiles).where(eq(profiles.id, id)).for('update').limit(1)
  return row ?? null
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

function stepsOf(row: Row): Record<string, StepRecord> {
  return (row.steps ?? {}) as Record<string, StepRecord>
}

function previewsOf(row: Row): ProfileMergePeerPreview[] {
  return (row.preview ?? []).map((peer) => ProfileMergePeerPreviewSchema.parse(peer))
}

function choicesOf(row: Row): ProfileMergeChoices {
  const record = row.consentRecord as { choices?: ProfileMergeChoices } | null
  return record?.choices ?? {}
}

/** O passo seguinte: na aplicação, o primeiro não feito; na volta, o último feito. */
export function nextProfileMergeStep(
  state: 'running' | 'reverting',
  steps: Record<string, StepRecord>,
): ProfileMergeStep | null {
  if (state === 'running') return PROFILE_MERGE_STEPS.find((step) => !steps[step]) ?? null
  return [...PROFILE_MERGE_STEPS].reverse().find((step) => steps[step]?.state === 'done') ?? null
}

/**
 * Lote M (Sistema Zero Escola): a junção do perfil da escola no da família, lado Auth. Começar
 * (coortes a e b pela página do filho; c pelo bilhete), guardar a prévia, o consentimento, o
 * propósito para os pares e os passos do próprio Auth (a cerca e o vínculo), com a volta.
 */
export class DrizzleProfileMergeRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  // ── Começar ────────────────────────────────────────────────────────────────────────────────

  /**
   * As coortes a e b. `authorized` traz até quando vale a guarda de agora do adulto (2 s) sobre
   * cada perfil que ele organiza; F sempre, S só na coorte b (S da coorte a não tem guarda).
   */
  async startFromProfiles(
    actor: ProfileMergeActor,
    runId: string,
    pair: ProfileMergePair,
    authorized: { target: Date; source: Date | null },
  ): Promise<{ run: ProfileMergeView; created: boolean }> {
    return this.db.transaction(async (tx) => {
      await lockPair(tx, pair)
      const replay = await this.liveReplay(tx, actor, pair)
      if (replay) return { run: await this.viewOf(tx, replay), created: false }
      const source = await profileForUpdate(tx, pair.sourceProfileId)
      const target = await assertTarget(tx, await profileForUpdate(tx, pair.targetProfileId))
      if (!source) throw new ProfileMergeNotAllowedError()
      const learner = await learnerOfProvisional(tx, source.id)
      const origin = cohortOf(learner, source, target.id)
      if (!origin || !learner) throw new ProfileMergeNotAllowedError()
      if (origin === 'taken_provisional') {
        if (!authorized.source) throw new ProfileMergeNotAllowedError()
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

  /** A junção viva do mesmo adulto e do mesmo par volta igual; qualquer outra viva é conflito. */
  private async liveReplay(tx: Tx, actor: ProfileMergeActor, pair: ProfileMergePair) {
    const live = await tx
      .select()
      .from(runs)
      .where(
        and(
          inArray(runs.state, LIVE),
          or(
            inArray(runs.sourceProfileId, [pair.sourceProfileId, pair.targetProfileId]),
            inArray(runs.targetProfileId, [pair.sourceProfileId, pair.targetProfileId]),
          ),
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

  /** A junção, só para quem começou. A prévia vencida aparece como vencida. */
  async read(actor: ProfileMergeActor, runId: string): Promise<ProfileMergeView> {
    await this.expireStale(runId)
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

  private async expireStale(runId: string) {
    const now = this.clock()
    await this.db
      .update(runs)
      .set({ state: 'expired', reason: 'expired', updatedAt: now, finishedAt: now })
      .where(and(eq(runs.id, runId), eq(runs.state, 'preview'), lte(runs.previewExpiresAt, now)))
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
   * conta (coorte b). `organizes` diz quais perfis o adulto organiza agora (a guarda de agora). A
   * coorte a só aparece quando S tem trabalho (`hasWork`, a leitura do Members).
   */
  async candidates(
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
          if (sameChild(entry.source, self))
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
          if (sameChild(self, other))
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
      if (pair.origin === 'taken_provisional' && !organized.has(pair.source.id)) continue
      const [last] = await this.db
        .select({ id: runs.id, state: runs.state })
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
        runId: last?.id ?? null,
        state: last?.state ?? null,
      })
    }
    return out
  }

  // ── O consentimento ───────────────────────────────────────────────────────────────────────

  /**
   * O consentimento do responsável que começou, com login recente: o hash da prévia que ele viu e
   * a escolha de cada item. Confere de novo o par sob as travas. A junção fica `consented` e o
   * trabalhador a leva adiante.
   */
  async consent(
    actor: ProfileMergeActor,
    runId: string,
    command: ProfileMergeConsentCommand,
    authorizedTarget: Date,
  ): Promise<ProfileMergeView> {
    await this.expireStale(runId)
    return this.db.transaction(async (tx) => {
      const [hint] = await tx
        .select({ source: runs.sourceProfileId, target: runs.targetProfileId })
        .from(runs)
        .where(and(eq(runs.id, runId), eq(runs.startedBy, actor.actorId)))
        .limit(1)
      if (!hint) throw new ProfileMergeNotFoundError()
      const pair = { sourceProfileId: hint.source, targetProfileId: hint.target }
      await lockPair(tx, pair)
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
          await this.recheckPair(tx, row)
          if (authorizedTarget.getTime() <= this.clock().getTime())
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

  /** O par segue juntável como na prévia (o vínculo, os perfis, o bilhete). */
  private async recheckPair(tx: Tx, row: Row) {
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

  /** Pega até `limit` junções que andam (`consented`, `running`, `reverting`), com arrendamento. */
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
        await tx
          .update(runs)
          .set({ state, leaseUntil: new Date(now.getTime() + LEASE_MS), updatedAt: now })
          .where(eq(runs.id, row.id))
        work.push({
          runId: row.id,
          origin: row.origin,
          state,
          pair: { sourceProfileId: row.sourceProfileId, targetProfileId: row.targetProfileId },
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

  /** Guarda o passo feito (ou desfeito) com o recibo. */
  async recordStep(runId: string, step: ProfileMergeStep, record: Omit<StepRecord, 'at'>) {
    const now = this.clock()
    await this.db.transaction(async (tx) => {
      const [row] = await tx.select().from(runs).where(eq(runs.id, runId)).for('update').limit(1)
      if (!row) throw new ProfileMergeNotFoundError()
      const steps = {
        ...stepsOf(row),
        [step]: { ...stepsOf(row)[step], ...record, at: now.toISOString() },
      }
      await tx
        .update(runs)
        .set({
          steps: steps as Record<string, Record<string, unknown>>,
          attempts: 0,
          lastError: null,
          updatedAt: now,
        })
        .where(eq(runs.id, runId))
    })
  }

  /** O fim: `done` (aplicada) ou `reverted` (voltou), soltando o arrendamento. */
  async finish(
    runId: string,
    state: 'done' | 'reverted' | 'failed',
    reason?: ProfileMergeReason | null,
  ) {
    const now = this.clock()
    await this.db
      .update(runs)
      .set({
        state,
        ...(reason !== undefined ? { reason } : {}),
        leaseUntil: null,
        nextAttemptAt: null,
        updatedAt: now,
        finishedAt: now,
      })
      .where(and(eq(runs.id, runId), inArray(runs.state, ['running', 'reverting'])))
  }

  /** Começa a volta (uma recusa definitiva, tentativas demais ou o pedido da equipe). */
  async startReverting(runId: string, reason: ProfileMergeReason) {
    const now = this.clock()
    await this.db
      .update(runs)
      .set({
        state: 'reverting',
        reason,
        attempts: 0,
        leaseUntil: null,
        nextAttemptAt: now,
        updatedAt: now,
      })
      .where(and(eq(runs.id, runId), eq(runs.state, 'running')))
  }

  /** A equipe desfaz uma junção pronta (superadmin). */
  async requestRevert(runId: string, staffId: string): Promise<void> {
    const now = this.clock()
    const [row] = await this.db
      .update(runs)
      .set({
        state: 'reverting',
        reason: 'reverted_by_staff',
        revertRequestedBy: staffId,
        attempts: 0,
        nextAttemptAt: now,
        leaseUntil: null,
        finishedAt: null,
        updatedAt: now,
      })
      .where(and(eq(runs.id, runId), eq(runs.state, 'done')))
      .returning({ id: runs.id })
    if (!row) throw new ProfileMergeConflictError()
  }

  /** Uma falha passageira: espera crescente (1 minuto, dobrando, até 1 hora). */
  async fail(runId: string, error: string): Promise<number> {
    const now = this.clock()
    const [row] = await this.db
      .update(runs)
      .set({
        attempts: sql`${runs.attempts} + 1`,
        lastError: error.slice(0, 200),
        leaseUntil: null,
        nextAttemptAt: sql`${now}::timestamptz + least(interval '1 hour', interval '1 minute' * power(2, ${runs.attempts}))`,
        updatedAt: now,
      })
      .where(eq(runs.id, runId))
      .returning({ attempts: runs.attempts })
    return row?.attempts ?? 0
  }

  // ── Os passos do Auth ─────────────────────────────────────────────────────────────────────

  /**
   * `auth_fence`: S arquivado (a cerca: o crachá e a sessão de perfil em casa só valem com o
   * perfil ativo) e as sessões abertas do crachá dele encerradas. Guarda o estado de antes.
   */
  async applyFence(runId: string): Promise<StepRecord['before']> {
    return this.db.transaction(async (tx) => {
      const row = await this.runFor(tx, runId, 'running')
      await lockPair(tx, {
        sourceProfileId: row.sourceProfileId,
        targetProfileId: row.targetProfileId,
      })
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
      return before
    })
  }

  /** A volta da cerca: S volta ao estado de antes se ainda está como a junção deixou. */
  async revertFence(runId: string, before: { status?: string } | undefined): Promise<void> {
    await this.db.transaction(async (tx) => {
      const row = await this.runFor(tx, runId, 'reverting')
      const source = await profileForUpdate(tx, row.sourceProfileId)
      if (!source) return
      if (before?.status === 'active' && source.status === 'archived')
        await tx
          .update(profiles)
          .set({ status: 'active', updatedAt: this.clock() })
          .where(eq(profiles.id, source.id))
    })
  }

  /**
   * `auth_link`: o vínculo da matrícula vai para F em `link_existing`, o crachá em uso vai junto e,
   * na coorte c, o bilhete é resgatado. Confere que o vínculo ainda é o da prévia.
   */
  async applyLink(runId: string): Promise<StepRecord['before']> {
    return this.db.transaction(async (tx) => {
      const row = await this.runFor(tx, runId, 'running')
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
      if (row.origin === 'school_ticket' && row.ticketId) {
        const ticket = await this.openTicket(tx, row.ticketId).catch(() => {
          throw new ProfileMergeConsentMismatchError()
        })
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
      return before
    })
  }

  /** A volta do vínculo: só o que ainda está como a junção deixou. */
  async revertLink(
    runId: string,
    before:
      | {
          learner?: {
            profileId: string
            linkMode: LearnerRow['linkMode']
            linkedBy: string | null
            linkedAt: string | null
          }
          badgeIds?: string[]
          ticket?: { id: string } | null
        }
      | undefined,
  ): Promise<{ preserved: number }> {
    return this.db.transaction(async (tx) => {
      const row = await this.runFor(tx, runId, 'reverting')
      let preserved = 0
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
      if (before?.ticket) {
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
              and(
                eq(tickets.id, before.ticket.id),
                eq(tickets.redeemedProfileId, row.targetProfileId),
              ),
            )
      }
      return { preserved }
    })
  }

  private async runFor(tx: Tx, runId: string, state: 'running' | 'reverting'): Promise<Row> {
    const [row] = await tx.select().from(runs).where(eq(runs.id, runId)).for('update').limit(1)
    if (!row || row.state !== state) throw new ProfileMergeNotFoundError()
    return row
  }

  /** A junção viva do perfil provisório do bilhete (o resgate não anda enquanto ela existe). */
  async liveForSource(
    sourceProfileId: string,
  ): Promise<{ runId: string; startedBy: string } | null> {
    const [row] = await this.db
      .select({ id: runs.id, startedBy: runs.startedBy })
      .from(runs)
      .where(and(eq(runs.sourceProfileId, sourceProfileId), inArray(runs.state, LIVE)))
      .limit(1)
    return row ? { runId: row.id, startedBy: row.startedBy } : null
  }
}
