import { OwnParentSessionScopeSchema } from '@sistemazero/core/account-session'
import { canonicalJson } from '@sistemazero/core/creations'
import { LearningStorageContextSchema } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { z } from 'zod'
import { AccessDeniedError } from '../entitlement/entitlement.errors'
import { captureLearningEventLifecycle } from '../learning/learning-event-lifecycle'
import { LearningIdentityUnavailableError } from '../learning/learning-identity.errors'
import type { LearningEventDeliveryLifecycleSource } from '../ports/learning-event-delivery-lifecycle.port'
import type { OwnParentSessionAuthority } from '../ports/own-parent-session-authority.port'

export const OwnParentLessonActorSchema = z
  .strictObject({
    kind: z.literal('own_parent'),
    accountId: z.uuid(),
    sessionId: z.uuid(),
    sessionExpiresAt: z.iso.datetime(),
  })
  .readonly()
export type OwnParentLessonActor = z.infer<typeof OwnParentLessonActorSchema>

/** Origem parental própria, sem papel presumido ou conversão para Regular/Study. */
export class OwnParentLessonCreationOrigin {
  #actor: OwnParentLessonActor
  #generation: string
  #hash: string
  #version: number
  #checkedAt: string
  #deadline: number
  #clock: () => Date
  #last: number
  #closed = false
  private constructor(input: {
    actor: OwnParentLessonActor
    generation: string
    hash: string
    version: number
    started: number
    deadline: number
    clock: () => Date
  }) {
    this.#actor = input.actor
    this.#generation = input.generation
    this.#hash = input.hash
    this.#version = input.version
    this.#checkedAt = new Date(input.started).toISOString()
    this.#deadline = input.deadline
    this.#last = input.started
    this.#clock = input.clock
    this.assertCurrent()
  }
  static async resolve(
    input: unknown,
    deps: {
      parent: OwnParentSessionAuthority
      lifecycle: LearningEventDeliveryLifecycleSource
      clock: () => Date
      operationId: string
    },
  ): Promise<OwnParentLessonCreationOrigin> {
    const actor = OwnParentLessonActorSchema.parse(input),
      started = deps.clock().getTime()
    let deadline = Math.min(started + 2000, Date.parse(actor.sessionExpiresAt)),
      last = started,
      closed = false
    const current = () => {
      const at = deps.clock().getTime()
      if (
        closed ||
        !Number.isFinite(at) ||
        !Number.isFinite(started) ||
        at < last ||
        at >= deadline
      ) {
        closed = true
        throw new LearningIdentityUnavailableError()
      }
      last = at
      return at
    }
    current()
    const request = {
        purpose: 'own_parent_session' as const,
        actor: { userId: actor.accountId, sessionId: actor.sessionId },
      },
      lifecycleRequest = {
        purpose: 'learning_event_delivery_lifecycle' as const,
        operationId: z.uuid().parse(deps.operationId),
        subjects: [{ kind: 'adult_account' as const, accountId: actor.accountId }],
      }
    try {
      const [session, lifecycle] = await Promise.all([
        deps.parent.read(request).then((raw) => {
          current()
          const proof = OwnParentSessionScopeSchema.parse(raw)
          if (canonicalJson(proof.request) !== canonicalJson(request))
            throw new LearningIdentityUnavailableError()
          if (proof.state === 'denied') throw new AccessDeniedError()
          if (Date.parse(proof.checkedAt) > current()) throw new LearningIdentityUnavailableError()
          deadline = Math.min(deadline, Date.parse(proof.validUntil))
          current()
          return proof
        }),
        deps.lifecycle.read(lifecycleRequest, { deadline, clock: deps.clock }).then((raw) => {
          current()
          const captured = captureLearningEventLifecycle(raw, lifecycleRequest, deps.clock)
          captured.assertCurrent()
          const record = captured.facts.records[0]
          if (record?.kind !== 'adult_account' || record.accountId !== actor.accountId)
            throw new LearningIdentityUnavailableError()
          if (!record.account?.active) throw new AccessDeniedError()
          deadline = Math.min(deadline, Date.parse(captured.facts.validUntil))
          current()
          return { facts: captured.facts, generation: record.account.createdAt }
        }),
      ])
      current()
      return new OwnParentLessonCreationOrigin({
        actor,
        generation: lifecycle.generation,
        hash: sha256Hex(
          canonicalJson({
            source: 'own-parent-lesson-creation-v1',
            actor,
            session,
            lifecycle: lifecycle.facts,
          }),
        ),
        version: session.authorizationVersion,
        started,
        deadline,
        clock: deps.clock,
      })
    } catch (error) {
      if (error instanceof AccessDeniedError) throw error
      throw new LearningIdentityUnavailableError()
    }
  }
  assertCurrent() {
    const at = this.#clock().getTime()
    if (this.#closed || !Number.isFinite(at) || at < this.#last || at >= this.#deadline) {
      this.#closed = true
      throw new LearningIdentityUnavailableError()
    }
    this.#last = at
    return at
  }
  get actor() {
    return this.#actor
  }
  get identity() {
    return { kind: 'adult_account' as const, accountId: this.#actor.accountId }
  }
  get financialOrigin() {
    return { state: 'known' as const, accountId: this.#actor.accountId, familyId: null }
  }
  get currentRole() {
    return null
  }
  get generationCreatedAt() {
    return this.#generation
  }
  get frameHash() {
    return this.#hash
  }
  get authorizationVersion() {
    return this.#version
  }
  get checkedAt() {
    return this.#checkedAt
  }
  get validUntil() {
    return new Date(this.#deadline).toISOString()
  }
  get storage() {
    this.assertCurrent()
    return LearningStorageContextSchema.parse({
      kind: 'adult_account',
      accountId: this.#actor.accountId,
      executionWindow: { checkedAt: this.#checkedAt, validUntil: this.validUntil },
    })
  }
}
