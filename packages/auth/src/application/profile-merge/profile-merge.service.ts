import { randomUUID } from 'node:crypto'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import {
  GuardianAuthorizationDecisionSchema,
  GuardianAuthorizationRequestSchema,
} from '@sistemazero/core/family-identity'
import type { Logger } from '@sistemazero/core/logging'
import {
  type ConfirmProfileMergeStaffCase,
  PROFILE_MERGE_ITEM_MAX,
  PROFILE_MERGE_PEERS,
  type PrepareProfileMergeStaffCase,
  type ProfileMergeCandidate,
  type ProfileMergeConsentCommand,
  type ProfileMergePair,
  type ProfileMergePeer,
  type ProfileMergePeerPreview,
  type ProfileMergePurpose,
  type ProfileMergePurposeRequest,
  type ProfileMergeReason,
  type ProfileMergeStep,
  type ProfileMergeView,
  profileMergeChoicesOf,
} from '@sistemazero/core/profile-merge'
import { FamilyAuthorityUnavailableError } from '../../domain/family/family.errors'
import {
  GUARDIAN_AUTHORIZATION_BATCH_MAX,
  type GuardianAuthorizationRepository,
} from '../../domain/ports/guardian-authorization-repository.port'
import type { ProfileAllowanceGateway } from '../../domain/ports/profile-allowance-gateway.port'
import type { ProfileMergePeerClient } from '../../domain/ports/profile-merge-peer.port'
import type { SchoolProvisionalWorkBatchReader } from '../../domain/ports/school-provisional-work.port'
import {
  ProfileMergeConsentMismatchError,
  ProfileMergeNotAllowedError,
  ProfileMergePeerRefusedError,
  ProfileMergePeerUnavailableError,
} from '../../domain/profile-merge/errors'
import {
  type DrizzleProfileMergeRepository,
  nextProfileMergeStep,
  type ProfileMergeActor,
  type ProfileMergeLease,
  type ProfileMergeSteps,
  type ProfileMergeWork,
} from '../../infrastructure/persistence/drizzle/profile-merge.repository'

type Repository = Pick<
  DrizzleProfileMergeRepository,
  | 'startFromProfiles'
  | 'startFromTicket'
  | 'storePreview'
  | 'read'
  | 'candidates'
  | 'consent'
  | 'purpose'
  | 'sweep'
  | 'claim'
  | 'renewLease'
  | 'recordStep'
  | 'finish'
  | 'startReverting'
  | 'requestRevert'
  | 'prepareStaffRevert'
  | 'readStaffRevert'
  | 'failStep'
  | 'applyFence'
  | 'revertFence'
  | 'applyLink'
  | 'revertLink'
>

export interface ProfileMergeServiceDeps {
  repository: Repository
  peers: readonly ProfileMergePeerClient[]
  guardianAuthority: GuardianAuthorizationRepository
  provisionalWork: SchoolProvisionalWorkBatchReader
  /** O teto de perfis da conta (o Members): a volta da cerca só reativa S se couber. */
  allowance: ProfileAllowanceGateway
  logger: Pick<Logger, 'warn' | 'error'>
  clock?: () => Date
  monotonic?: () => number
  /** Até quantas junções uma volta do trabalhador leva. */
  batch?: number
  /**
   * Quanto o começo espera a prévia dos três pares antes de responder com a junção ainda em
   * `previewing` (a prévia segue sozinha; a tela consulta o andamento). Padrão: 8 s, abaixo do
   * prazo da borda para o resgate do bilhete e para o começo.
   */
  previewWaitMs?: number
}

const PEER_STEPS: readonly ProfileMergeStep[] = ['members', 'hub', 'institutions']

/**
 * Lote M (Sistema Zero Escola): a junção do perfil da escola no perfil da família, coordenada pelo
 * Auth. Começa pelo responsável (a página do filho ou o bilhete), pede a prévia aos pares, guarda o
 * consentimento e leva os passos na ordem de `PROFILE_MERGE_STEPS`; uma recusa definitiva ou
 * tentativas demais levam à volta, do passo mais novo para o mais antigo.
 *
 * O trabalhador anda com o arrendamento de cada junção (renovado a cada passo, com o token da
 * pegada): uma junção nunca anda em dois trabalhadores, e o empurrão logo depois do consentimento
 * entra na mesma fila da volta periódica (nunca corre ao lado dela).
 */
export class ProfileMergeService {
  private readonly clock: () => Date
  private timer: ReturnType<typeof setInterval> | null = null
  private running = false
  private stopping = false
  private active: Promise<unknown> | null = null
  private kickPending = false
  private readonly previews = new Set<Promise<unknown>>()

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
      answer.actor.sessionId !== request.actor.sessionId ||
      answer.profileId !== request.profileId ||
      answer.permission !== request.permission ||
      validUntil > now.getTime() + 2_000
    )
      return null
    return answer.allowed && validUntil > this.clock().getTime() ? new Date(validUntil) : null
  }

  // ── O responsável ──────────────────────────────────────────────────────────────────────────

  /**
   * Coortes a e b: a página do filho. Devolve a junção com a prévia (ou indisponível) quando os
   * pares respondem a tempo; senão, ainda em `previewing`, e a prévia segue sozinha.
   */
  async start(actor: ProfileMergeActor, pair: ProfileMergePair): Promise<ProfileMergeView> {
    const target = await this.organizes(actor, pair.targetProfileId)
    if (!target) throw new ProfileMergeNotAllowedError()
    const source = await this.organizes(actor, pair.sourceProfileId)
    const { run, created } = await this.deps.repository.startFromProfiles(
      actor,
      randomUUID(),
      pair,
      { target, source },
    )
    return created ? this.previewWithin(actor, run) : run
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
    return created ? this.previewWithin(actor, run) : run
  }

  /**
   * Espera a prévia até `previewWaitMs`. Passado o prazo, responde com a junção como está (ainda em
   * `previewing`) e a prévia termina sozinha; a varredura do trabalhador fecha a que parar.
   */
  private async previewWithin(
    actor: ProfileMergeActor,
    run: ProfileMergeView,
  ): Promise<ProfileMergeView> {
    const work = this.preview(actor, run)
    const tracked: Promise<unknown> = work
      .catch((error) =>
        this.deps.logger.error('profile_merge.preview_failed', {
          runId: run.runId,
          error: error instanceof Error ? error.name : 'unknown',
        }),
      )
      .finally(() => {
        this.previews.delete(tracked)
      })
    this.previews.add(tracked)
    let release = () => {}
    const waited = new Promise<null>((resolve) => {
      const timer = setTimeout(() => resolve(null), this.deps.previewWaitMs ?? 8_000)
      release = () => clearTimeout(timer)
    })
    try {
      const view = await Promise.race([work, waited])
      return view ?? (await this.deps.repository.read(actor, run.runId))
    } finally {
      release()
    }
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
  async candidates(actor: ProfileMergeActor, profileId: string): Promise<ProfileMergeCandidate[]> {
    const window = createAuthorityWindow({
      clock: this.clock,
      monotonic: this.deps.monotonic,
      unavailable: () => new FamilyAuthorityUnavailableError(),
    })
    const result = await this.deps.repository.candidates(actor, profileId, {
      authorityWindow: window,
      organizes: async (ids) => {
        const now = window.current(),
          requests = [...new Set(ids)].map((profileId) =>
            GuardianAuthorizationRequestSchema.parse({
              actor: { userId: actor.actorId, sessionId: actor.sessionId },
              profileId,
              permission: 'organize_activities',
            }),
          ),
          authorize = this.deps.guardianAuthority.authorizeBatch
        if (requests.length > GUARDIAN_AUTHORIZATION_BATCH_MAX || !authorize)
          throw new FamilyAuthorityUnavailableError()
        const answers = await authorize.call(this.deps.guardianAuthority, requests, now)
        window.current()
        if (!Array.isArray(answers) || answers.length !== requests.length)
          throw new FamilyAuthorityUnavailableError()
        const allowed = new Set<string>()
        for (const [index, raw] of answers.entries()) {
          const parsed = GuardianAuthorizationDecisionSchema.safeParse(raw)
          if (!parsed.success) throw new FamilyAuthorityUnavailableError()
          const answer = parsed.data,
            request = requests[index],
            deadline = Date.parse(answer.validUntil)
          if (
            !request ||
            answer.actor.userId !== request.actor.userId ||
            answer.actor.sessionId !== request.actor.sessionId ||
            answer.profileId !== request.profileId ||
            answer.permission !== request.permission ||
            deadline > now.getTime() + 2000
          )
            throw new FamilyAuthorityUnavailableError()
          if (answer.allowed) {
            window.narrow(answer.validUntil)
            window.current()
            allowed.add(answer.profileId)
          }
        }
        return allowed
      },
      hasWorkBatch: async (ids) => {
        window.current()
        const work = await this.deps.provisionalWork.hasWorkBatch(ids)
        window.current()
        if (work.size !== ids.length || ids.some((id) => typeof work.get(id) !== 'boolean'))
          throw new FamilyAuthorityUnavailableError()
        return work
      },
    })
    window.current()
    return result
  }

  /**
   * O consentimento (login recente) e o começo dos passos. A guarda de agora vale de novo em F e,
   * na coorte b, também em S (o dono de S é conferido no SQL, sob as travas).
   */
  async consent(
    actor: ProfileMergeActor,
    runId: string,
    command: ProfileMergeConsentCommand,
  ): Promise<ProfileMergeView> {
    const current = await this.deps.repository.read(actor, runId)
    if (current.consent) {
      const view = await this.deps.repository.consent(actor, runId, command, { respond: true })
      if (view.state === 'consented') this.kick(runId)
      return view
    }
    const target = await this.organizes(actor, current.target.profileId)
    if (!target)
      throw new ProfileMergeConsentMismatchError(
        'Você não organiza mais as atividades deste perfil.',
      )
    const source =
      current.origin === 'taken_provisional'
        ? await this.organizes(actor, current.source.profileId)
        : null
    if (current.origin === 'taken_provisional' && !source)
      throw new ProfileMergeConsentMismatchError(
        'Você não organiza mais as atividades do perfil que veio da escola.',
      )
    const view = await this.deps.repository.consent(actor, runId, command, { target, source })
    if (view.state === 'consented') this.kick(runId)
    return view
  }

  // ── A equipe e os pares ────────────────────────────────────────────────────────────────────

  prepareStaffRevert(
    actor: ProfileMergeActor,
    runId: string,
    command: PrepareProfileMergeStaffCase,
  ) {
    return this.deps.repository.prepareStaffRevert(actor, runId, command)
  }

  readStaffRevert(actor: ProfileMergeActor, runId: string, caseId: string) {
    return this.deps.repository.readStaffRevert(actor, runId, caseId)
  }

  /** Só uma conferência nominal atual pode abrir a volta manual. */
  async requestRevert(
    actor: ProfileMergeActor,
    runId: string,
    command: ConfirmProfileMergeStaffCase,
  ) {
    const receipt = await this.deps.repository.requestRevert(actor, runId, command)
    if (receipt.current.state === 'reverting') this.kick(runId)
    return receipt
  }

  purpose(request: ProfileMergePurposeRequest): Promise<ProfileMergePurpose> {
    return this.deps.repository.purpose(request)
  }

  // ── O trabalhador ──────────────────────────────────────────────────────────────────────────

  /** Uma volta por vez neste processo; o que chega no meio corre logo depois. */
  private launch(work: () => Promise<unknown>) {
    this.active = work()
      .catch((error) =>
        this.deps.logger.error('profile_merge.cycle_failed', {
          error: error instanceof Error ? error.name : 'unknown',
        }),
      )
      .finally(() => {
        this.active = null
        if (this.kickPending && !this.stopping) {
          this.kickPending = false
          this.launch(() => this.runCycle())
        }
      })
  }

  /**
   * Leva uma junção logo depois do consentimento (ou do pedido da equipe), sem esperar a volta do
   * trabalhador. Com uma volta em andamento, a próxima corre assim que ela acabar.
   */
  private kick(runId: string) {
    if (this.stopping) return
    if (this.active) {
      this.kickPending = true
      return
    }
    this.launch(() => this.runCycle(1, runId))
  }

  /** Uma volta: a varredura das prévias paradas e até `limit` junções, cada uma até o fim. */
  async runCycle(
    limit = this.deps.batch ?? 3,
    onlyRunId?: string,
  ): Promise<Record<string, string>> {
    await this.deps.repository.sweep()
    const results: Record<string, string> = {}
    for (const work of await this.deps.repository.claim(limit, onlyRunId))
      results[work.runId] = await this.advance(work)
    return results
  }

  private async advance(work: ProfileMergeWork): Promise<string> {
    const lease: ProfileMergeLease = { runId: work.runId, token: work.leaseToken }
    let steps: ProfileMergeSteps = { ...work.steps }
    let state = work.state
    for (let guard = 0; guard < 12; guard++) {
      if (guard > 0 && !(await this.deps.repository.renewLease(lease, state))) return 'lost'
      const step = nextProfileMergeStep(state, steps)
      if (!step) {
        const final = state === 'running' ? 'done' : 'reverted'
        return (await this.deps.repository.finish(lease, state, final)) ? final : 'lost'
      }
      try {
        const next =
          state === 'running'
            ? await this.apply(work, lease, step)
            : await this.revert(work, lease, step)
        if (!next) return 'lost'
        steps = next
      } catch (error) {
        const definitive =
          error instanceof ProfileMergePeerRefusedError ||
          error instanceof ProfileMergeConsentMismatchError
        if (state === 'running' && definitive) {
          const reverting = await this.deps.repository.startReverting(
            lease,
            error instanceof ProfileMergePeerRefusedError ? error.reason : 'changed',
          )
          if (!reverting) return 'lost'
          // Os passos relidos do banco (o que foi gravado de verdade até aqui).
          steps = reverting
          state = 'reverting'
          continue
        }
        const outcome = await this.deps.repository.failStep(
          lease,
          state,
          step,
          error instanceof Error ? error.name : 'unknown',
        )
        if (outcome === 'reverting' || outcome === 'failed')
          this.deps.logger.warn('profile_merge.attempts_exhausted', {
            runId: work.runId,
            step,
            outcome,
          })
        return outcome === 'lost' ? 'lost' : 'retry'
      }
    }
    return 'retry'
  }

  private async apply(
    work: ProfileMergeWork,
    lease: ProfileMergeLease,
    step: ProfileMergeStep,
  ): Promise<ProfileMergeSteps | null> {
    if (step === 'auth_fence') return this.deps.repository.applyFence(lease)
    if (step === 'auth_link') return this.deps.repository.applyLink(lease)
    if (!PEER_STEPS.includes(step)) throw new Error('passo desconhecido')
    const peer = step as ProfileMergePeer
    const preview = work.peers.find((entry) => entry.peer === peer)
    if (!preview) throw new ProfileMergePeerRefusedError('changed')
    const receipt = await this.peer(peer).apply({
      purpose: 'profile_merge_peer_v1',
      action: 'apply',
      peer,
      runId: work.runId,
      pair: work.pair,
      consentHash: work.consentHash,
      inventoryHash: preview.inventoryHash,
      choices: profileMergeChoicesOf(work.choices, peer),
    })
    return this.deps.repository.recordStep(lease, 'running', step, { state: 'done', receipt })
  }

  private async revert(
    work: ProfileMergeWork,
    lease: ProfileMergeLease,
    step: ProfileMergeStep,
  ): Promise<ProfileMergeSteps | null> {
    if (step === 'auth_link') return this.deps.repository.revertLink(lease)
    if (step === 'auth_fence') {
      // O teto de perfis da conta dona de S (só a coorte b tem conta): lido antes da transação.
      const maxProfiles = work.sourceAccountUserId
        ? (await this.deps.allowance.getAllowance(work.sourceAccountUserId)).maxProfiles
        : null
      return this.deps.repository.revertFence(lease, maxProfiles)
    }
    if (!PEER_STEPS.includes(step)) throw new Error('passo desconhecido')
    const peer = step as ProfileMergePeer
    const receipt = await this.peer(peer).revert({
      purpose: 'profile_merge_peer_v1',
      action: 'revert',
      peer,
      runId: work.runId,
      pair: work.pair,
      consentHash: work.consentHash,
    })
    return this.deps.repository.recordStep(lease, 'reverting', step, {
      state: 'reverted',
      receipt,
    })
  }

  startWorker(intervalMs = 15_000): void {
    if (this.running) return
    this.running = true
    this.stopping = false
    this.tick()
    this.timer = setInterval(() => this.tick(), intervalMs)
  }

  async stopWorker(): Promise<void> {
    this.running = false
    this.stopping = true
    this.kickPending = false
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    while (this.active) await this.active
    await Promise.allSettled([...this.previews])
  }

  private tick(): void {
    if (!this.running || this.active) return
    this.launch(() => this.runCycle())
  }
}
