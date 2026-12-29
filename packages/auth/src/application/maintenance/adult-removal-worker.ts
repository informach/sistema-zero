import type { Logger } from '@sistemazero/core/logging'
import type { AdultRemovalOrchestratorService } from '../internal/adult-removal-orchestrator.service'

/** Um ciclo limitado por réplica; cada passo é idempotente e travado por operação no banco. */
export class AdultRemovalWorker {
  private timer: ReturnType<typeof setInterval> | null = null
  private running = false
  private active: Promise<void> | null = null

  constructor(
    private readonly orchestrator: Pick<AdultRemovalOrchestratorService, 'runCycle'>,
    private readonly logger: Logger,
    private readonly intervalMs = 60_000,
  ) {}

  start(): void {
    if (this.running) return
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
    this.active = this.orchestrator
      .runCycle(() => this.running)
      .then(() => undefined)
      .catch(() => this.logger.error('adult_removal.cycle_failed'))
      .finally(() => {
        this.active = null
      })
  }
}
