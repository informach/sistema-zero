import type { FreeToolSelection } from '@sistemazero/core/creations/free-tool-access'
import { learningDeliveryAccountActor } from '@sistemazero/core/learning-identity'
import {
  type PensaExecutionAction,
  PensaExecutionActionSchema,
  type PensaSubjectSnapshot,
  PensaSubjectSnapshotSchema,
} from '@sistemazero/core/pensa-execution'
import type { AuthorizedFreeToolContext } from '../creations/authorized-free-tool-context'
import type { LearningCreationContext } from '../creations/learning-creation-context'
import { AccessDeniedError } from '../entitlement/entitlement.errors'
import { PensaExecutionUnavailableError } from './pensa-execution-errors'

function operationFor(
  action: PensaExecutionAction,
): Exclude<FreeToolSelection['operation'], 'inspect'> {
  if (action === 'read') return 'read_own'
  if (action === 'export') return 'export_own'
  if (action === 'remove') return 'remove_own'
  return 'reserve'
}

/** Identity/product foundation only. It does not grant a project, teammate, AI call or job. */
export class PensaExecutionContext {
  #free: AuthorizedFreeToolContext
  #creation: LearningCreationContext
  #subject: PensaSubjectSnapshot
  #action: PensaExecutionAction
  #clock: () => Date
  #last: number
  #deadline: number
  #closed = false
  private constructor(
    free: AuthorizedFreeToolContext,
    action: PensaExecutionAction,
    clock: () => Date,
  ) {
    free.assertCurrent()
    this.#action = PensaExecutionActionSchema.parse(action)
    if (
      free.selection.resource.tool !== 'pensa' ||
      free.selection.operation !== operationFor(this.#action)
    )
      throw new AccessDeniedError('A consulta da ferramenta não autoriza esta ação do Pensa.')
    this.#creation = free.creationContext(operationFor(this.#action))
    this.#free = free
    this.#clock = clock
    const receipt = free.privateReadReceipt()
    this.#last = free.assertCurrent()
    this.#deadline = Math.min(Date.parse(receipt.validUntil), Date.parse(this.#creation.validUntil))
    this.#subject = PensaSubjectSnapshotSchema.parse({
      identity: this.#creation.identity,
      generationCreatedAt: this.#creation.authCreatedAtUTC6,
    })
    this.assertCurrent()
  }
  static capture(free: AuthorizedFreeToolContext, action: PensaExecutionAction, clock: () => Date) {
    return new PensaExecutionContext(free, action, clock)
  }
  assertCurrent = () => {
    try {
      this.#free.assertCurrent()
      this.#creation.assertCurrent()
      const now = this.#clock().getTime()
      this.#deadline = Math.min(this.#deadline, Date.parse(this.#creation.validUntil))
      if (this.#closed || !Number.isFinite(now) || now < this.#last || now >= this.#deadline)
        throw new PensaExecutionUnavailableError()
      this.#last = now
      return now
    } catch {
      this.#closed = true
      throw new PensaExecutionUnavailableError()
    }
  }
  get action() {
    return this.#action
  }
  get subject() {
    this.assertCurrent()
    return this.#subject
  }
  get financialOrigin() {
    this.assertCurrent()
    return this.#creation.financialOrigin
  }
  get currentRole() {
    this.assertCurrent()
    return this.#creation.currentRole
  }
  get authorizerAccountId() {
    this.assertCurrent()
    const actor = this.#free.privateReadReceipt().request.actor
    return learningDeliveryAccountActor(actor).userId
  }
  get validUntil() {
    this.assertCurrent()
    return new Date(this.#deadline).toISOString()
  }
  /** Repository must additionally authorize the project/role and any action-specific policy. */
  get creationContext() {
    this.assertCurrent()
    return this.#creation
  }
}
