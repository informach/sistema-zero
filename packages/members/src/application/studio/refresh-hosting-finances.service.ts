import { awaitWithSignal } from '@sistemazero/core/http'
import { type PublicationBinding, PublicationBindingSchema } from '@sistemazero/core/multiplayer'
import { FinancialSourceUnavailableError } from '../../domain/entitlement/financial-source.errors'
import { PurchaseSourceSchema } from '../../domain/entitlement/purchase-contract'
import type { HostingFinancialRefreshPort } from '../../domain/ports/hosting-financial-refresh.port'
import type { HostingFinancialTargetsPort } from '../../domain/ports/hosting-financial-targets.port'
import { MAX_CURRENT_HOSTING_SOURCES } from '../../domain/studio/hosting-source-state'
import type { RefreshFinancialSourceService } from './refresh-financial-source.service'

const MAX_CONCURRENT_REFRESHES = 4
const MAX_REFRESH_TIME_MS = 12_000

/** Bounded work outside policy SQL locks. A batch result never grants or renews execution rights. */
export class RefreshHostingFinancesService implements HostingFinancialRefreshPort {
  private readonly timeoutMs: number

  constructor(
    private readonly deps: {
      targets: HostingFinancialTargetsPort
      refresh: Pick<RefreshFinancialSourceService, 'execute'>
      timeoutMs?: number
    },
  ) {
    this.timeoutMs = deps.timeoutMs ?? MAX_REFRESH_TIME_MS
    if (
      !Number.isInteger(this.timeoutMs) ||
      this.timeoutMs < 1 ||
      this.timeoutMs > MAX_REFRESH_TIME_MS
    )
      throw new Error('Prazo da atualização financeira inválido.')
  }

  async execute(rawBinding: PublicationBinding, options?: { signal?: AbortSignal }): Promise<void> {
    const binding = PublicationBindingSchema.parse(rawBinding)
    const parent = options?.signal
    const controller = new AbortController()
    const signal = parent ? AbortSignal.any([parent, controller.signal]) : controller.signal
    const timer = setTimeout(
      () => controller.abort(new DOMException('financial batch timeout', 'TimeoutError')),
      this.timeoutMs,
    )
    try {
      await awaitWithSignal(async () => {
        const selected = await this.deps.targets.list(binding)
        signal.throwIfAborted()
        if (selected.length > MAX_CURRENT_HOSTING_SOURCES)
          throw new FinancialSourceUnavailableError()
        const unique = new Map<string, ReturnType<typeof PurchaseSourceSchema.parse>>()
        for (const candidate of selected) {
          const source = PurchaseSourceSchema.parse(candidate)
          unique.set(`${source.kind}:${source.id}`, source)
        }
        const queue = [...unique.values()]
        let cursor = 0
        const worker = async () => {
          while (cursor < queue.length) {
            signal.throwIfAborted()
            const source = queue[cursor++]!
            try {
              await this.deps.refresh.execute(binding.accountId, source, { signal })
            } catch (error) {
              // One unknown source cannot suppress another independent, current proof.
              // Once interrupted, do not start more claims from this batch.
              if (signal.aborted) throw error
            }
          }
        }
        await Promise.all(
          Array.from({ length: Math.min(MAX_CONCURRENT_REFRESHES, queue.length) }, worker),
        )
      }, signal)
    } catch {
      throw new FinancialSourceUnavailableError()
    } finally {
      clearTimeout(timer)
    }
  }
}
