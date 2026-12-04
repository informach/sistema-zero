import { InstantSchema } from '@sistemazero/core/contracts'
import {
  type ParentProfileActor,
  ParentProfileActorSchema,
} from '@sistemazero/core/family-identity'
import {
  type GuardianActionAuthorization,
  GuardianActionAuthorizationSchema,
} from '../guardians/guardian-action-authorization'
import { ParentAuthorityUnavailableError } from '../parent-controls/errors'

/** A guardian organizing children, never a learner or a billing identity. */
export class CurrentActivityGuardian {
  readonly #actor: ParentProfileActor
  readonly #profiles = new Set<string>()
  readonly #clock: () => Date
  #deadline: number
  #last: number
  #closed = false

  constructor(actor: ParentProfileActor, sessionExpiresAt: string | undefined, clock: () => Date) {
    this.#actor = ParentProfileActorSchema.parse(actor)
    this.#clock = clock
    this.#last = clock().getTime()
    const expiry = InstantSchema.safeParse(sessionExpiresAt)
    this.#deadline = Math.min(this.#last + 2000, expiry.success ? Date.parse(expiry.data) : NaN)
    this.assertCurrent()
  }

  get actor() {
    return structuredClone(this.#actor)
  }
  get validUntil() {
    this.assertCurrent()
    return new Date(this.#deadline).toISOString()
  }

  assertCurrent = () => {
    const now = this.#clock().getTime()
    if (
      this.#closed ||
      !Number.isFinite(now) ||
      !Number.isFinite(this.#deadline) ||
      now < this.#last ||
      now >= this.#deadline
    ) {
      this.#closed = true
      throw new ParentAuthorityUnavailableError()
    }
    this.#last = now
    return now
  }

  admit(input: GuardianActionAuthorization) {
    this.assertCurrent()
    const proof = GuardianActionAuthorizationSchema.parse(input)
    if (
      proof.permission !== 'organize_activities' ||
      proof.actor.userId !== this.#actor.userId ||
      proof.actor.sessionId !== this.#actor.sessionId
    ) {
      this.#closed = true
      throw new ParentAuthorityUnavailableError()
    }
    this.shorten(proof.validUntil)
    this.#profiles.add(proof.profileId)
  }

  shorten(validUntil: string) {
    this.assertCurrent()
    const expiry = InstantSchema.safeParse(validUntil)
    this.#deadline = Math.min(this.#deadline, expiry.success ? Date.parse(expiry.data) : NaN)
    this.assertCurrent()
  }

  assertProfiles(profileIds: readonly string[]) {
    this.assertCurrent()
    if (!profileIds.length || profileIds.some((id) => !this.#profiles.has(id))) {
      this.#closed = true
      throw new ParentAuthorityUnavailableError()
    }
  }
}
