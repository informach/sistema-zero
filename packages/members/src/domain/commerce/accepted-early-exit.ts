import {
  AuthorizedLicenseEarlyEndV2Schema,
  canonicalEarlyExitAcceptance,
  canonicalEarlyExitIntentSource,
  type EarlyExitAcceptanceRecord,
  type EarlyExitIntentReadRequest,
  EarlyExitIntentReadRequestSchema,
  EarlyExitIntentSourceSchema,
} from '@sistemazero/core/commerce/family-order'
import { type AuthorityWindowClock, createAuthorityWindow } from '@sistemazero/core/contracts'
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
  private constructor(
    readonly record: EarlyExitAcceptanceRecord,
    private readonly window: AuthorityWindowClock,
  ) {}
  static async capture(input: unknown, reader: EarlyExitIntentReader, clock: () => Date) {
    const window = createAuthorityWindow({
      clock,
      unavailable: () => new EarlyExitIntentUnavailableError(),
    })
    const delivery = AuthorizedLicenseEarlyEndV2Schema.parse(input)
    window.current()
    const request = EarlyExitIntentReadRequestSchema.parse({
      purpose: 'family_early_exit_intent_v2',
      nonce: crypto.randomUUID(),
      delivery,
      window: window.snapshot(),
    })
    let raw: unknown
    try {
      raw = await reader.read(request, window.remainingMs())
    } catch {
      throw new EarlyExitIntentUnavailableError()
    }
    const at = window.current().getTime()
    const parsed = EarlyExitIntentSourceSchema.safeParse(raw)
    if (
      !parsed.success ||
      JSON.stringify(parsed.data.request) !== JSON.stringify(request) ||
      parsed.data.snapshotHash !== sha256Hex(canonicalEarlyExitIntentSource(parsed.data)) ||
      Date.parse(parsed.data.checkedAt) > at
    )
      throw new EarlyExitIntentUnavailableError()
    if (parsed.data.decision.state !== 'accepted')
      throw new EntitlementConflictError(
        'Saída sem aceite durável comprovado; requer revisão explícita.',
      )
    const record = parsed.data.decision.record
    if (record.recordHash !== sha256Hex(canonicalEarlyExitAcceptance(record)))
      throw new EarlyExitIntentUnavailableError()
    window.narrow(parsed.data.validUntil)
    return new AcceptedEarlyExit(record, window)
  }
  assertCurrent() {
    this.window.current()
  }
  remainingMs() {
    return this.window.remainingMs()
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
