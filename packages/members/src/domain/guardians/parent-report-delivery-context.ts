import { canonicalJson } from '@sistemazero/core/creations'
import {
  canonicalParentReportAuthorization,
  type ParentReportAuthorization,
  type ParentReportAuthorizationRequest,
  ParentReportAuthorizationRequestSchema,
  ParentReportAuthorizationSchema,
} from '@sistemazero/core/parent-report-delivery'
import { sha256Hex } from '@sistemazero/core/security'
import { AccessDeniedError } from '../entitlement/entitlement.errors'
import { ParentReportDeliveryUnavailableError } from '../parent-controls/parent-report-delivery.errors'

type Authorized = Extract<ParentReportAuthorization['result'], { state: 'authorized' }>
/** Job-purpose authority only: never a Study SID, interactive parent session or content license. */
export class CurrentParentReportDelivery {
  #frame: ParentReportAuthorization & { result: Authorized }
  #clock: () => Date
  #deadline: number
  #last: number
  #closed = false
  private constructor(
    frame: ParentReportAuthorization & { result: Authorized },
    clock: () => Date,
    started: number,
  ) {
    this.#frame = structuredClone(frame)
    this.#clock = clock
    this.#last = started
    this.#deadline = Math.min(
      started + 2000,
      Date.parse(frame.validUntil),
      Date.parse(frame.request.window.validUntil),
    )
    this.assertCurrent()
  }
  static capture(input: {
    frame: ParentReportAuthorization
    request: ParentReportAuthorizationRequest
    started: number
    clock: () => Date
  }) {
    try {
      const frame = ParentReportAuthorizationSchema.parse(input.frame),
        request = ParentReportAuthorizationRequestSchema.parse(input.request)
      if (
        !Number.isFinite(input.started) ||
        Date.parse(request.window.checkedAt) !== input.started ||
        canonicalJson(frame.request) !== canonicalJson(request) ||
        frame.snapshotHash !== sha256Hex(canonicalParentReportAuthorization(frame))
      )
        throw new ParentReportDeliveryUnavailableError()
      if (frame.result.state !== 'authorized')
        throw new AccessDeniedError('Relatório não autorizado para o destinatário atual.')
      return new CurrentParentReportDelivery(
        { ...frame, result: frame.result },
        input.clock,
        input.started,
      )
    } catch (error) {
      if (error instanceof AccessDeniedError) throw error
      throw new ParentReportDeliveryUnavailableError()
    }
  }
  assertCurrent = () => {
    const at = this.#clock().getTime()
    if (this.#closed || !Number.isFinite(at) || at < this.#last || at >= this.#deadline) {
      this.#closed = true
      throw new ParentReportDeliveryUnavailableError()
    }
    this.#last = at
    return at
  }
  get deadline() {
    this.assertCurrent()
    return this.#deadline
  }
  get recipient() {
    this.assertCurrent()
    return structuredClone(this.#frame.result.recipient)
  }
  get children() {
    this.assertCurrent()
    return structuredClone(this.#frame.result.children)
  }
  get request() {
    this.assertCurrent()
    return structuredClone(this.#frame.request)
  }
  get sourceSnapshotHash() {
    this.assertCurrent()
    return this.#frame.snapshotHash
  }
}
