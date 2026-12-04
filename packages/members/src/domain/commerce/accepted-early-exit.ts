import {
  AuthorizedLicenseEarlyEndV2Schema,
  canonicalEarlyExitAcceptance,
  canonicalEarlyExitIntentSource,
  type EarlyExitAcceptanceRecord,
  type EarlyExitIntentReadRequest,
  EarlyExitIntentReadRequestSchema,
  EarlyExitIntentSourceSchema,
} from '@sistemazero/core/commerce/family-order'
import { DomainError } from '@sistemazero/core/errors'
import { sha256Hex } from '@sistemazero/core/security'
import { EntitlementConflictError } from '../entitlement/entitlement.errors'
export class EarlyExitIntentUnavailableError extends DomainError {
  readonly code = 'EARLY_EXIT_INTENT_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a intenção aceita da saída. Tente novamente.')
  }
}
export interface EarlyExitIntentReader {
  read(request: EarlyExitIntentReadRequest, remainingMs: number): Promise<unknown>
}
/** Janela da leitura atual da intenção durável; não estende nem restaura a sessão do operador. */
export class AcceptedEarlyExit {
  private last: number
  private constructor(
    readonly record: EarlyExitAcceptanceRecord,
    private readonly deadline: number,
    private readonly started: number,
    private readonly clock: () => Date,
  ) {
    this.last = started
  }
  static async capture(input: unknown, reader: EarlyExitIntentReader, clock: () => Date) {
    const delivery = AuthorizedLicenseEarlyEndV2Schema.parse(input),
      started = clock().getTime(),
      deadline = started + 2000
    let last = started
    const observe = () => {
      const at = clock().getTime()
      if (!Number.isFinite(at) || at < last || at >= deadline)
        throw new EarlyExitIntentUnavailableError()
      last = at
      return at
    }
    observe()
    const request = EarlyExitIntentReadRequestSchema.parse({
      purpose: 'family_early_exit_intent_v2',
      nonce: crypto.randomUUID(),
      delivery,
      window: {
        checkedAt: new Date(started).toISOString(),
        validUntil: new Date(deadline).toISOString(),
      },
    })
    let raw: unknown
    try {
      raw = await reader.read(request, Math.max(1, deadline - observe()))
    } catch {
      throw new EarlyExitIntentUnavailableError()
    }
    observe()
    const parsed = EarlyExitIntentSourceSchema.safeParse(raw)
    if (
      !parsed.success ||
      JSON.stringify(parsed.data.request) !== JSON.stringify(request) ||
      parsed.data.snapshotHash !== sha256Hex(canonicalEarlyExitIntentSource(parsed.data)) ||
      Date.parse(parsed.data.checkedAt) > last
    )
      throw new EarlyExitIntentUnavailableError()
    if (parsed.data.decision.state !== 'accepted')
      throw new EntitlementConflictError(
        'Saída sem aceite durável comprovado; requer revisão explícita.',
      )
    const record = parsed.data.decision.record
    if (record.recordHash !== sha256Hex(canonicalEarlyExitAcceptance(record)))
      throw new EarlyExitIntentUnavailableError()
    const current = new AcceptedEarlyExit(
      record,
      Math.min(deadline, Date.parse(parsed.data.validUntil)),
      started,
      clock,
    )
    current.last = last
    current.assertCurrent()
    return current
  }
  assertCurrent() {
    const at = this.clock().getTime()
    if (!Number.isFinite(at) || at < this.last || at < this.started || at >= this.deadline)
      throw new EarlyExitIntentUnavailableError()
    this.last = at
  }
  remainingMs() {
    this.assertCurrent()
    return Math.max(1, Math.floor(this.deadline - this.last))
  }
  assertCommand(command: {
    operationId: string
    orderId: string
    componentId: string
    endsAt: string
  }) {
    this.assertCurrent()
    const record = this.record
    if (
      command.operationId !== record.command.operationId ||
      command.orderId !== record.command.orderId ||
      command.componentId !== record.command.componentId ||
      command.endsAt !== record.endsAt
    )
      throw new EntitlementConflictError('Comando diferente da intenção aceita.')
  }
}
