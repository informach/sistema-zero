import { OwnParentSessionScopeSchema } from '@sistemazero/core/account-session'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  LearningCourseDeliveryActorSchema,
  type LearningStorageContext,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { AccessDeniedError } from '../entitlement/entitlement.errors'
import type { LearningEventDeliveryLifecycleSource } from '../ports/learning-event-delivery-lifecycle.port'
import type { OwnParentSessionAuthority } from '../ports/own-parent-session-authority.port'
import { captureLearningEventLifecycle } from './learning-event-lifecycle'
import { LearningIdentityUnavailableError } from './learning-identity.errors'
import { captureLearningStorageWindow } from './learning-storage-window'

/** Identidade parental própria da aprendizagem. Não recebe autorização de arquivo nem concede curso. */
export class OwnParentLearningContext {
  #identity: Readonly<{ kind: 'adult_account'; accountId: string }>
  #generation: string
  #hash: string
  #storage: LearningStorageContext
  #checkedAt: string
  #current: () => number
  #until: () => string
  private constructor(input: {
    accountId: string
    generation: string
    hash: string
    storage: LearningStorageContext
    current: () => number
    until: () => string
    checkedAt: string
  }) {
    this.#identity = Object.freeze({ kind: 'adult_account', accountId: input.accountId })
    this.#generation = input.generation
    this.#hash = input.hash
    this.#storage = input.storage
    this.#current = input.current
    this.#until = input.until
    this.#checkedAt = input.checkedAt
    this.assertCurrent()
  }
  static async resolve(
    input: unknown,
    originalInput: LearningStorageContext,
    deps: {
      parent: OwnParentSessionAuthority
      lifecycle: LearningEventDeliveryLifecycleSource
      clock: () => Date
      operationId: string
    },
  ) {
    const actor = LearningCourseDeliveryActorSchema.parse(input),
      original = captureLearningStorageWindow(originalInput, deps.clock),
      started = original.started.getTime()
    if (
      actor.kind !== 'parent_account' ||
      original.identity.kind !== 'adult_account' ||
      original.identity.accountId !== actor.accountId
    )
      throw new AccessDeniedError()
    let deadline = Math.min(original.deadline, Date.parse(actor.sessionExpiresAt)),
      last = started,
      closed = false
    const current = () => {
        const at = original.assertCurrent()
        if (closed || at < last || at >= deadline) {
          closed = true
          throw new LearningIdentityUnavailableError()
        }
        last = at
        return at
      },
      clock = () => new Date(current()),
      sessionRequest = {
        purpose: 'own_parent_session' as const,
        actor: { userId: actor.accountId, sessionId: actor.parentSessionId },
      },
      lifecycleRequest = {
        purpose: 'learning_event_delivery_lifecycle' as const,
        operationId: deps.operationId,
        subjects: [{ kind: 'adult_account' as const, accountId: actor.accountId }],
      }
    try {
      current()
      const [session, lifecycle] = await Promise.all([
        deps.parent.read(sessionRequest, { deadline, clock }).then((raw) => {
          current()
          const frame = OwnParentSessionScopeSchema.parse(raw)
          if (canonicalJson(frame.request) !== canonicalJson(sessionRequest))
            throw new LearningIdentityUnavailableError()
          if (frame.state === 'denied') throw new AccessDeniedError()
          if (frame.accountId !== actor.accountId || Date.parse(frame.checkedAt) > current())
            throw new LearningIdentityUnavailableError()
          deadline = Math.min(deadline, Date.parse(frame.validUntil))
          current()
          return frame
        }),
        deps.lifecycle.read(lifecycleRequest, { deadline, clock }).then((raw) => {
          current()
          const proof = captureLearningEventLifecycle(raw, lifecycleRequest, clock),
            row = proof.facts.records[0]
          if (row?.kind !== 'adult_account' || row.accountId !== actor.accountId)
            throw new LearningIdentityUnavailableError()
          if (!row.account?.active) throw new AccessDeniedError()
          deadline = Math.min(deadline, Date.parse(proof.facts.validUntil))
          current()
          return { frame: proof.facts, generation: row.account.createdAt }
        }),
      ])
      current()
      return new OwnParentLearningContext({
        accountId: actor.accountId,
        generation: lifecycle.generation,
        hash: sha256Hex(
          canonicalJson({
            source: 'own_parent_learning_v1',
            session,
            lifecycle: lifecycle.frame,
            originalWindow: original.context.executionWindow,
          }),
        ),
        storage: original.context,
        current,
        checkedAt: original.context.executionWindow?.checkedAt ?? new Date(started).toISOString(),
        until: () => new Date(deadline).toISOString(),
      })
    } catch (error) {
      closed = true
      if (error instanceof AccessDeniedError) throw error
      throw new LearningIdentityUnavailableError()
    }
  }
  assertCurrent() {
    return this.#current()
  }
  get identity() {
    this.assertCurrent()
    return this.#identity
  }
  get authCreatedAtUTC6() {
    this.assertCurrent()
    return this.#generation
  }
  get sourceFrameSha256() {
    this.assertCurrent()
    return this.#hash
  }
  get originSourceKind() {
    this.assertCurrent()
    return 'own_parent_learning_v1' as const
  }
  get validUntil() {
    this.assertCurrent()
    return this.#until()
  }
  get storage() {
    this.assertCurrent()
    return LearningStorageContextSchema.parse({
      ...this.#storage,
      executionWindow: { checkedAt: this.#checkedAt, validUntil: this.validUntil },
    })
  }
}
