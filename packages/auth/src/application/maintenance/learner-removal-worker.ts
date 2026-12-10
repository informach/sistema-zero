import type { LearnerRemovalNamespace } from '@sistemazero/core/account-removal/learner'
import type { Logger } from '@sistemazero/core/logging'
import type { LearnerRemovalPeer } from '../../infrastructure/gateways/learner-removal-peer-http.gateway'
import type { DrizzleLearnerRemovalRepository } from '../../infrastructure/persistence/drizzle/learner-removal.repository'

type Repository = Pick<
  DrizzleLearnerRemovalRepository,
  'claimDue' | 'recordReceipt' | 'fail' | 'finalize'
>

/**
 * O trabalhador da exclusão da criança (lote 4). Depois do prazo, chama em ordem os pares
 * ligados que ainda não devolveram recibo e finaliza com todos em mãos. Cada passo é idempotente;
 * falha volta com espera crescente.
 */
export class LearnerRemovalWorker {
  private timer: ReturnType<typeof setInterval> | null = null
  private running = false
  private active: Promise<void> | null = null

  constructor(
    private readonly repository: Repository,
    private readonly peers: readonly LearnerRemovalPeer[],
    private readonly logger: Logger,
    private readonly intervalMs = 60_000,
  ) {}

  get enabled(): LearnerRemovalNamespace[] {
    return this.peers.map((peer) => peer.namespace)
  }

  /** Uma volta: até `limit` operações. Devolve o que aconteceu com cada uma. */
  async runCycle(limit = 5) {
    const results: Record<string, string> = {}
    for (const operation of await this.repository.claimDue(limit)) {
      try {
        for (const peer of this.peers) {
          if (operation.receipts[peer.namespace]) continue
          const receipt = await peer.purge({
            purpose: 'learner_removal_peer_v1',
            namespace: peer.namespace,
            operationId: operation.operationId,
            target: { kind: 'learner_profile', profileId: operation.profileId },
            expectedPurposeHash: operation.purposeHash,
          })
          await this.repository.recordReceipt(operation.operationId, receipt)
        }
        results[operation.operationId] = await this.repository.finalize(
          operation.operationId,
          this.enabled,
        )
      } catch (error) {
        await this.repository.fail(
          operation.operationId,
          error instanceof Error ? error.name : 'unknown',
        )
        results[operation.operationId] = 'retry'
      }
    }
    return results
  }

  start(): void {
    if (this.running || this.peers.length === 0) return
    this.running = true
    this.tick()
    this.timer = setInterval(() => this.tick(), this.intervalMs)
  }

  async stop(): Promise<void> {
    this.running = false
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    await this.active
  }

  private tick(): void {
    if (!this.running || this.active) return
    this.active = this.runCycle()
      .then(() => undefined)
      .catch(() => this.logger.error('learner_removal.cycle_failed'))
      .finally(() => {
        this.active = null
      })
  }
}
