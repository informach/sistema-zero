import type {
  RecurringAmountCommand,
  RecurringAmountLookupView,
} from '@sistemazero/core/commerce/family-order'
import { DomainError } from '../shared/errors'

export class RecurringAmountLookupUnavailableError extends DomainError {
  readonly code = 'RECURRING_AMOUNT_LOOKUP_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o recibo recorrente no prazo original.')
  }
}

/** Local request budget, never deserialized from a caller or renewed after SQL. */
export class RecurringAmountLookupWindow {
  readonly checkedAt: string
  readonly validUntil: string
  private last: number
  private lastMono: number
  private closed = false
  private constructor(
    private start: number,
    private mono: number,
    private clock: () => number,
  ) {
    this.last = start
    this.lastMono = mono
    this.checkedAt = new Date(start).toISOString()
    this.validUntil = new Date(start + 2000).toISOString()
  }
  static capture(clock: () => number = Date.now) {
    const at = clock()
    if (!Number.isFinite(at)) throw new RecurringAmountLookupUnavailableError()
    return new RecurringAmountLookupWindow(at, performance.now(), clock)
  }
  remainingMs() {
    const now = this.clock(),
      mono = performance.now()
    if (
      this.closed ||
      !Number.isFinite(now) ||
      now < this.last ||
      mono < this.lastMono ||
      now >= this.start + 2000 ||
      mono - this.mono >= 2000
    ) {
      this.closed = true
      throw new RecurringAmountLookupUnavailableError()
    }
    this.last = now
    this.lastMono = mono
    return Math.max(1, Math.floor(Math.min(this.start + 2000 - now, 2000 - (mono - this.mono))))
  }
  assertCurrent() {
    this.remainingMs()
  }
}

export interface RecurringAmountLookupReader {
  read(
    consumerId: string,
    subscriptionId: string,
    command: RecurringAmountCommand,
    window: RecurringAmountLookupWindow,
  ): Promise<RecurringAmountLookupView>
}
