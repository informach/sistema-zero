import { InstantSchema } from '@sistemazero/core/contracts'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  type SchoolLearningScope,
  type SchoolLearningScopeRequest,
  SchoolLearningScopeRequestSchema,
  SchoolLearningScopeSchema,
  SchoolLearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { AccessDeniedError } from '../entitlement/entitlement.errors'
import type { SchoolLearningScopeAuthority } from '../ports/school-learning-scope-authority.port'
import { LearningIdentityUnavailableError } from './learning-identity.errors'

type Resolved = Extract<SchoolLearningScope, { state: 'resolved' }>
/** Nominal source for future canonical writes; there is deliberately no fake parent account. */
export class SchoolLearningContext {
  #scope: Resolved
  #last: number
  #deadline: number
  #closed = false
  private constructor(
    scope: Resolved,
    started: number,
    private readonly clock: () => Date,
  ) {
    this.#scope = scope
    this.#last = started
    this.#deadline = Math.min(started + 2000, Date.parse(scope.validUntil))
    this.assertCurrent()
  }
  static async resolve(
    authority: SchoolLearningScopeAuthority,
    input: SchoolLearningScopeRequest,
    clock: () => Date,
  ) {
    const request = SchoolLearningScopeRequestSchema.parse(input),
      started = clock().getTime()
    if (!Number.isFinite(started)) throw new LearningIdentityUnavailableError()
    let scope: SchoolLearningScope
    try {
      scope = SchoolLearningScopeSchema.parse(await authority.read(request))
    } catch {
      throw new LearningIdentityUnavailableError()
    }
    const now = clock().getTime()
    if (
      !Number.isFinite(now) ||
      now < started ||
      now >= started + 2000 ||
      canonicalJson(scope.request) !== canonicalJson(request)
    )
      throw new LearningIdentityUnavailableError()
    if (scope.state === 'denied') throw new AccessDeniedError()
    if (Date.parse(scope.checkedAt) > now) throw new LearningIdentityUnavailableError()
    return new SchoolLearningContext(scope, started, clock)
  }
  assertCurrent() {
    const now = this.clock().getTime()
    if (this.#closed || !Number.isFinite(now) || now < this.#last || now >= this.#deadline) {
      this.#closed = true
      throw new LearningIdentityUnavailableError()
    }
    this.#last = now
    return now
  }
  restrictUntil(value: string) {
    this.#deadline = Math.min(this.#deadline, Date.parse(InstantSchema.parse(value)))
    this.assertCurrent()
  }
  get identity() {
    this.assertCurrent()
    return this.#scope.identity
  }
  get generationCreatedAt() {
    this.assertCurrent()
    return this.#scope.generationCreatedAt
  }
  get checkedAt() {
    this.assertCurrent()
    return this.#scope.checkedAt
  }
  get frameHash() {
    this.assertCurrent()
    return sha256Hex(canonicalJson(this.#scope))
  }
  get storage() {
    this.assertCurrent()
    return SchoolLearningStorageContextSchema.parse({
      kind: 'learner_profile',
      scope: this.#scope,
      executionWindow: { checkedAt: this.checkedAt, validUntil: this.validUntil },
    })
  }
  get validUntil() {
    this.assertCurrent()
    return new Date(this.#deadline).toISOString()
  }
  get school() {
    this.assertCurrent()
    return Object.freeze({
      institutionId: this.#scope.request.institutionId,
      registrationId: this.#scope.registrationId,
      sessionId: this.#scope.request.sessionId,
      deviceId: this.#scope.deviceId,
      badgeId: this.#scope.badgeId,
    })
  }
}
