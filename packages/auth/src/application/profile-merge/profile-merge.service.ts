import { randomUUID } from 'node:crypto'
import {
  GuardianAuthorizationDecisionSchema,
  GuardianAuthorizationRequestSchema,
} from '@sistemazero/core/family-identity'
import type { Logger } from '@sistemazero/core/logging'
import {
  PROFILE_MERGE_ITEM_MAX,
  PROFILE_MERGE_PEERS,
  type ProfileMergeCandidate,
  type ProfileMergeConsentCommand,
  type ProfileMergePair,
  type ProfileMergePeer,
  type ProfileMergePeerPreview,
  type ProfileMergePurpose,
  type ProfileMergePurposeRequest,
  type ProfileMergeReason,
  type ProfileMergeView,
  profileMergeChoicesOf,
} from '@sistemazero/core/profile-merge'
import type { GuardianAuthorizationRepository } from '../../domain/ports/guardian-authorization-repository.port'
import type { ProfileMergePeerClient } from '../../domain/ports/profile-merge-peer.port'
import type { SchoolProvisionalWorkReader } from '../../domain/ports/school-provisional-work.port'
import {
  ProfileMergeConsentMismatchError,
  ProfileMergeNotAllowedError,
  ProfileMergePeerRefusedError,
  ProfileMergePeerUnavailableError,
} from '../../domain/profile-merge/errors'
import {
  type DrizzleProfileMergeRepository,
  nextProfileMergeStep,
  PROFILE_MERGE_MAX_ATTEMPTS,
  type ProfileMergeActor,
  type ProfileMergeWork,
} from '../../infrastructure/persistence/drizzle/profile-merge.repository'

type Repository = Pick<
  DrizzleProfileMergeRepository,
  | 'startFromProfiles'
  | 'startFromTicket'
  | 'storePreview'
  | 'read'
  | 'readForStaff'
  | 'candidates'
  | 'consent'
  | 'purpose'
  | 'claim'
  | 'recordStep'
  | 'finish'
  | 'startReverting'
  | 'requestRevert'
  | 'fail'
  | 'applyFence'
  | 'revertFence'
  | 'applyLink'
  | 'revertLink'
>

export interface ProfileMergeServiceDeps {
  repository: Repository
  peers: readonly ProfileMergePeerClient[]
  guardianAuthority: GuardianAuthorizationRepository
  provisionalWork: SchoolProvisionalWorkReader
  logger: Pick<Logger, 'warn' | 'error'>
  clock?: () => Date
  /** Até quantas junções uma volta do trabalhador leva. */
  batch?: number
}

/**
 * Lote M (Sistema Zero Escola): a junção do perfil da escola no perfil da família, coordenada pelo
 * Auth. Começa pelo responsável (a página do filho ou o bilhete), pede a prévia aos pares, guarda o
 * consentimento e leva os passos na ordem de `PROFILE_MERGE_STEPS`; uma recusa definitiva ou
 * tentativas demais levam à volta, do passo mais novo para o mais antigo.
 */
export class ProfileMergeService {
  private readonly clock: () => Date
  private timer: ReturnType<typeof setInterval> | null = null
  private running = false
  private active: Promise<unknown> | null = null

  constructor(private readonly deps: ProfileMergeServiceDeps) {
    this.clock = deps.clock ?? (() => new Date())
    const names = deps.peers.map((peer) => peer.peer).sort()
    if (names.join() !== [...PROFILE_MERGE_PEERS].sort().join())
      throw new Error('A junção exige os três pares: members, hub e institutions.')
  }

  private peer(name: ProfileMergePeer): ProfileMergePeerClient {
    const found = this.deps.peers.find((peer) => peer.peer === name)
    if (!found) throw new Error(`Par da junção ausente: ${name}`)
    return found
  }

  /** A guarda de agora com `organize_activities` (até 2 s), ou `null` sem a permissão. */
  private async organizes(actor: ProfileMergeActor, profileId: string): Promise<Date | null> {
    const now = this.clock()
    const request = GuardianAuthorizationRequestSchema.parse({
      actor: { userId: actor.actorId, sessionId: actor.sessionId },
      profileId,
      permission: 'organize_activities',
    })
    const answer = GuardianAuthorizationDecisionSchema.parse(
      await this.deps.guardianAuthority.authorize(request, now),
    )
    const validUntil = Date.parse(answer.validUntil)
    if (
      answer.actor.userId !== request.actor.userId ||
      answer.profileId !== request.profileId ||
      answer.permission !== request.permission ||
      validUntil > now.getTime() + 2_000
    )
      return null
    return answer.allowed && validUntil > this.clock().getTime() ? new Date(validUntil) : null
  }

  // ── O responsável ──────────────────────────────────────────────────────────────────────────

  /** Coortes a e b: a página do filho. Devolve a junção já com a prévia (ou indisponível). */
  async start(actor: ProfileMergeActor, pair: ProfileMergePair): Promise<ProfileMergeView> {
    const target = await this.organizes(actor, pair.targetProfileId)
    if (!target) throw new ProfileMergeNotAllowedError()
    const source = await this.organizes(actor, pair.sourceProfileId)
    const { run, created } = await this.deps.repository.startFromProfiles(
      actor,
      randomUUID(),
      pair,
      {
        target,
        source,
      },
    )
    return created ? this.preview(actor, run) : run
  }

  /** Coorte c: o resgate do bilhete com o perfil da escola que já tem trabalho. */
  async startFromTicket(
    actor: ProfileMergeActor,
    input: { ticketId: string; targetProfileId: string },
  ): Promise<ProfileMergeView> {
    const target = await this.organizes(actor, input.targetProfileId)
    if (!target) throw new ProfileMergeNotAllowedError()
    const { run, created } = await this.deps.repository.startFromTicket(actor, randomUUID(), {
      ticketId: input.ticketId,
      targetProfileId: input.targetProfileId,
      authorizedUntil: target,
    })
    return created ? this.preview(actor, run) : run
  }

  /**
   * A prévia de cada par, ao mesmo tempo. Um par que não pode prever fecha a junção com o motivo
   * (o primeiro na ordem dos pares); itens demais também.
   */
  private async preview(
    actor: ProfileMergeActor,
    run: ProfileMergeView,
  ): Promise<ProfileMergeView> {
    const pair = { sourceProfileId: run.source.profileId, targetProfileId: run.target.profileId }
    const results = await Promise.allSettled(
      PROFILE_MERGE_PEERS.map((name) =>
        this.peer(name).preview({
          purpose: 'profile_merge_peer_v1',
          action: 'preview',
          peer: name,
          runId: run.runId,
          pair,
        }),
      ),
    )
    const peers: ProfileMergePeerPreview[] = []
    let reason: ProfileMergeReason | null = null
    for (const result of results) {
      if (result.status === 'fulfilled') peers.push(result.value)
      else if (!reason)
        reason =
          result.reason instanceof ProfileMergePeerUnavailableError
            ? result.reason.reason
            : 'peer_unavailable'
    }
    if (!reason && peers.reduce((sum, peer) => sum + peer.items.length, 0) > PROFILE_MERGE_ITEM_MAX)
      reason = 'too_many_items'
    await this.deps.repository.storePreview(run.runId, reason ? { reason } : { peers })
    return this.deps.repository.read(actor, run.runId)
  }

  read(actor: ProfileMergeActor, runId: string) {
    return this.deps.repository.read(actor, runId)
  }

  /** Os pares que o adulto pode juntar a partir de um perfil (a página do filho). */
  candidates(actor: ProfileMergeActor, profileId: string): Promise<ProfileMergeCandidate[]> {
    return this.deps.repository.candidates(profileId, {
      organizes: async (ids) => {
        const allowed = new Set<string>()
        for (const id of ids) if (await this.organizes(actor, id)) allowed.add(id)
        return allowed
      },
      hasWork: (id) => this.deps.provisionalWork.hasWork(id),
    })
  }

  /** O consentimento (login recente) e o começo dos passos. */
  async consent(
    actor: ProfileMergeActor,
    runId: string,
    command: ProfileMergeConsentCommand,
  ): Promise<ProfileMergeView> {
    const current = await this.deps.repository.read(actor, runId)
    const target = await this.organizes(actor, current.target.profileId)
    if (!target)
      throw new ProfileMergeConsentMismatchError(
        'Você não organiza mais as atividades deste perfil.',
      )
    const view = await this.deps.repository.consent(actor, runId, command, target)
    this.kick(runId)
    return view
  }

  // ── A equipe e os pares ────────────────────────────────────────────────────────────────────

  /** A volta de uma junção pronta, pedida pela equipe (superadmin). */
  async requestRevert(staffId: string, runId: string): Promise<ProfileMergeView> {
    await this.deps.repository.requestRevert(runId, staffId)
    this.kick(runId)
    return this.deps.repository.readForStaff(runId)
  }

  purpose(request: ProfileMergePurposeRequest): Promise<ProfileMergePurpose> {
    return this.deps.repository.purpose(request)
  }

  // ── O trabalhador ──────────────────────────────────────────────────────────────────────────

  /** Leva uma junção logo depois do consentimento, sem esperar a volta do trabalhador. */
  private kick(runId: string) {
    void this.runCycle(1, runId).catch((error) =>
      this.deps.logger.error('profile_merge.kick_failed', {
        runId,
        error: error instanceof Error ? error.name : 'unknown',
      }),
    )
  }

  /** Uma volta: até `limit` junções, cada uma até o fim ou até um passo pedir espera. */
  async runCycle(
    limit = this.deps.batch ?? 3,
    onlyRunId?: string,
  ): Promise<Record<string, string>> {
    const results: Record<string, string> = {}
    for (const work of await this.deps.repository.claim(limit, onlyRunId))
      results[work.runId] = await this.advance(work)
    return results
  }

  private async advance(work: ProfileMergeWork): Promise<string> {
    const steps = { ...work.steps }
    let state = work.state
    for (let guard = 0; guard < 12; guard++) {
      const step = nextProfileMergeStep(state, steps)
      if (!step) {
        await this.deps.repository.finish(work.runId, state === 'running' ? 'done' : 'reverted')
        return state === 'running' ? 'done' : 'reverted'
      }
      try {
        const record =
          state === 'running' ? await this.apply(work, step) : await this.revert(work, step, steps)
        await this.deps.repository.recordStep(work.runId, step, record)
        steps[step] = { ...steps[step], ...record, at: this.clock().toISOString() }
      } catch (error) {
        const definitive =
          error instanceof ProfileMergePeerRefusedError ||
          error instanceof ProfileMergeConsentMismatchError
        if (state === 'running' && definitive) {
          await this.deps.repository.startReverting(
            work.runId,
            error instanceof ProfileMergePeerRefusedError ? error.reason : 'changed',
          )
          state = 'reverting'
          continue
        }
        const attempts = await this.deps.repository.fail(
          work.runId,
          error instanceof Error ? error.name : 'unknown',
        )
        if (attempts >= PROFILE_MERGE_MAX_ATTEMPTS) {
          if (state === 'running') {
            // A resposta de um par pode ter se perdido depois de ele aplicar: o passo entra na
            // volta como incerto, e o par desfaz pelo livro dele (sem nada aplicado, não muda nada).
            if (step === 'members' || step === 'hub' || step === 'institutions')
              await this.deps.repository.recordStep(work.runId, step, {
                state: 'done',
                receipt: { uncertain: true },
              })
            await this.deps.repository.startReverting(work.runId, 'step_failed')
          } else await this.deps.repository.finish(work.runId, 'failed')
          this.deps.logger.warn('profile_merge.attempts_exhausted', {
            runId: work.runId,
            step,
            attempts,
          })
        }
        return 'retry'
      }
    }
    return 'retry'
  }

  private async apply(work: ProfileMergeWork, step: ReturnType<typeof nextProfileMergeStep>) {
    switch (step) {
      case 'auth_fence':
        return { state: 'done' as const, before: await this.deps.repository.applyFence(work.runId) }
      case 'auth_link':
        return { state: 'done' as const, before: await this.deps.repository.applyLink(work.runId) }
      case 'members':
      case 'hub':
      case 'institutions': {
        const preview = work.peers.find((peer) => peer.peer === step)
        if (!preview) throw new ProfileMergePeerRefusedError('changed')
        const receipt = await this.peer(step).apply({
          purpose: 'profile_merge_peer_v1',
          action: 'apply',
          peer: step,
          runId: work.runId,
          pair: work.pair,
          consentHash: work.consentHash,
          inventoryHash: preview.inventoryHash,
          choices: profileMergeChoicesOf(work.choices, step),
        })
        return { state: 'done' as const, receipt }
      }
      default:
        throw new Error('passo desconhecido')
    }
  }

  private async revert(
    work: ProfileMergeWork,
    step: ReturnType<typeof nextProfileMergeStep>,
    steps: ProfileMergeWork['steps'],
  ) {
    const before = steps[step ?? '']?.before
    switch (step) {
      case 'auth_link': {
        const result = await this.deps.repository.revertLink(
          work.runId,
          before as Parameters<Repository['revertLink']>[1],
        )
        return { state: 'reverted' as const, receipt: result }
      }
      case 'auth_fence':
        await this.deps.repository.revertFence(
          work.runId,
          before as { status?: string } | undefined,
        )
        return { state: 'reverted' as const }
      case 'members':
      case 'hub':
      case 'institutions': {
        const receipt = await this.peer(step).revert({
          purpose: 'profile_merge_peer_v1',
          action: 'revert',
          peer: step,
          runId: work.runId,
          pair: work.pair,
          consentHash: work.consentHash,
        })
        return { state: 'reverted' as const, receipt }
      }
      default:
        throw new Error('passo desconhecido')
    }
  }

  startWorker(intervalMs = 15_000): void {
    if (this.running) return
    this.running = true
    this.tick()
    this.timer = setInterval(() => this.tick(), intervalMs)
  }

  async stopWorker(): Promise<void> {
    this.running = false
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    await this.active
  }

  private tick(): void {
    if (!this.running || this.active) return
    this.active = this.runCycle()
      .catch((error) =>
        this.deps.logger.error('profile_merge.cycle_failed', {
          error: error instanceof Error ? error.name : 'unknown',
        }),
      )
      .finally(() => {
        this.active = null
      })
  }
}
