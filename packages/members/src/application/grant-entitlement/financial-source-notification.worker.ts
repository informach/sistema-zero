import { awaitWithSignal } from '@sistemazero/core/http'
import { z } from 'zod'
import {
  FinancialAccountInactiveError,
  FinancialFinancingRequiredError,
  FinancialSourceConflictError,
} from '../../domain/entitlement/financial-source.errors'
import {
  FINANCIAL_NOTIFICATION_BATCH_LIMIT,
  FINANCIAL_NOTIFICATION_WORK_TIMEOUT_MS,
  FinancialNotificationFinishSchema,
  FinancialNotificationWorkSchema,
} from '../../domain/entitlement/financial-source-notification'
import {
  PurchaseContractConflictError,
  PurchaseContractInvalidError,
} from '../../domain/entitlement/purchase-contract'
import type {
  FinancialSourceNotificationFinish,
  FinancialSourceNotificationQueue,
  FinancialSourceNotificationWork,
} from '../../domain/ports/financial-source-notification-queue.port'
import type {
  FulfilledFinancialSourceResult,
  ReconcileFulfilledFinancialSourceService,
} from './reconcile-fulfilled-financial-source.service'

const OptionsSchema = z.strictObject({
  workTimeoutMs: z
    .number()
    .int()
    .min(1)
    .max(FINANCIAL_NOTIFICATION_WORK_TIMEOUT_MS)
    .default(FINANCIAL_NOTIFICATION_WORK_TIMEOUT_MS),
  pollIntervalMs: z.number().int().min(10).max(60_000).default(2000),
})
const WorkBatchSchema = z
  .array(FinancialNotificationWorkSchema)
  .max(FINANCIAL_NOTIFICATION_BATCH_LIMIT)
type ReportCode = 'QUEUE_UNAVAILABLE' | 'WORK_REJECTED' | 'COMPLETION_UNAVAILABLE'

function completion(result: FulfilledFinancialSourceResult): FinancialSourceNotificationFinish {
  switch (result.status) {
    case 'recovery-required':
      switch (result.reason) {
        case 'original-required':
          return { status: 'retry', reason: 'ORIGINAL_REQUIRED' }
        case 'source-binding-required':
          return { status: 'retry', reason: 'SOURCE_BINDING_REQUIRED' }
        case 'buyer-required':
          return { status: 'retry', reason: 'BUYER_REQUIRED' }
        default:
          throw new FinancialSourceConflictError()
      }
    case 'first-delivery-required':
      return { status: 'retry', reason: 'FIRST_DELIVERY_REQUIRED' }
    case 'applied':
    case 'refreshed':
    case 'obsolete':
    case 'account-deleted':
      return FinancialNotificationFinishSchema.parse({
        status: 'completed',
        outcome: result.status,
        observedSourceVersion: result.sourceVersion,
      })
    default:
      throw new FinancialSourceConflictError()
  }
}
function failure(error: unknown): FinancialSourceNotificationFinish {
  if (error instanceof FinancialAccountInactiveError)
    return { status: 'retry', reason: 'ACCOUNT_INACTIVE' }
  if (error instanceof FinancialFinancingRequiredError)
    return { status: 'retry', reason: 'FINANCING_REQUIRED' }
  if (
    error instanceof FinancialSourceConflictError ||
    error instanceof PurchaseContractConflictError ||
    error instanceof PurchaseContractInvalidError ||
    error instanceof z.ZodError
  )
    return { status: 'review', reason: 'CONTRACT_CONFLICT' }
  return { status: 'retry', reason: 'PEER_UNAVAILABLE' }
}

/** Scheduling leases never replace the reconciler's fresh financial/Auth proofs.
 * No ingress is activated here. SQL claims end before any processor call. */
export class FinancialSourceNotificationWorker {
  private running: Promise<number> | null = null
  private timer: ReturnType<typeof setTimeout> | null = null
  private readonly controllers = new Set<AbortController>()
  private started = false
  private closed = false
  private readonly options: z.output<typeof OptionsSchema>

  constructor(
    private readonly queue: FinancialSourceNotificationQueue,
    private readonly processor: Pick<ReconcileFulfilledFinancialSourceService, 'execute'>,
    private readonly report: (code: ReportCode) => void = () => {},
    options: z.input<typeof OptionsSchema> = {},
  ) {
    this.options = OptionsSchema.parse(options)
  }

  /** Number of claimed scheduling items, never an acknowledgement of granted access. */
  runOnce(): Promise<number> {
    if (this.closed) return Promise.resolve(0)
    if (this.running) return this.running
    this.running = this.process().finally(() => {
      this.running = null
    })
    return this.running
  }

  private notify(code: ReportCode) {
    // An observability failure must not prevent scheduling or acknowledgement.
    try {
      this.report(code)
    } catch {}
  }

  private async process(): Promise<number> {
    const work = WorkBatchSchema.parse(await this.queue.claim(FINANCIAL_NOTIFICATION_BATCH_LIMIT))
    const identities = new Set(
      work.map((job) => `${job.reference.source.kind}:${job.reference.source.id}`),
    )
    if (identities.size !== work.length) throw new FinancialSourceConflictError()
    await Promise.all(work.map((job) => this.processOne(job)))
    return work.length
  }

  private async processOne(work: FinancialSourceNotificationWork) {
    const controller = new AbortController()
    this.controllers.add(controller)
    // Leave five seconds for the bounded SQL confirmation. Late work cannot renew its lease.
    const budget = Math.min(
      this.options.workTimeoutMs,
      Date.parse(work.leaseUntil) - Date.now() - 5000,
    )
    const deadline = setTimeout(() => controller.abort(), Math.max(0, budget))
    if (this.closed || budget <= 0) controller.abort()
    let outcome: FinancialSourceNotificationFinish
    try {
      outcome = completion(
        await awaitWithSignal(
          () =>
            this.processor.execute(
              { reference: structuredClone(work.reference) },
              { expectedConsumerId: work.expectedConsumerId, signal: controller.signal },
            ),
          controller.signal,
        ),
      )
      if (
        outcome.status === 'completed' &&
        outcome.observedSourceVersion < work.reference.sourceVersion
      )
        throw new FinancialSourceConflictError()
    } catch (error) {
      outcome = failure(error)
      this.notify('WORK_REJECTED')
    } finally {
      clearTimeout(deadline)
      this.controllers.delete(controller)
    }
    try {
      await this.queue.finish(work, outcome)
    } catch {
      // A committed financial transaction remains committed. The durable lease expires
      // and a subsequent delivery reconciles it idempotently; never fabricate an ack.
      this.notify('COMPLETION_UNAVAILABLE')
    }
  }

  start(): void {
    if (this.started || this.closed) return
    this.started = true
    const tick = async () => {
      try {
        await this.runOnce()
      } catch {
        this.notify('QUEUE_UNAVAILABLE')
      }
      if (!this.closed)
        this.timer = setTimeout(() => {
          void tick()
        }, this.options.pollIntervalMs)
    }
    void tick()
  }

  async stop(): Promise<void> {
    this.closed = true
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    for (const controller of this.controllers) controller.abort()
    // A failed claim is reported by the loop/caller. It must not prevent the host
    // from closing its SQL pool after all in-flight work has settled.
    await this.running?.catch(() => {})
  }
}
