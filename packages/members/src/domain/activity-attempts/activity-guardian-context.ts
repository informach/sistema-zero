import {
  type AuthorityWindowClock,
  createAuthorityWindow,
  InstantSchema,
} from '@sistemazero/core/contracts'
import {
  type ParentProfileActor,
  ParentProfileActorSchema,
} from '@sistemazero/core/family-identity'
import {
  GuardianActionAuthorization,
  type GuardianActionAuthorizationFrame,
  GuardianActionAuthorizationSchema,
} from '../guardians/guardian-action-authorization'
import { ParentAuthorityUnavailableError } from '../parent-controls/errors'

/** A guardian organizing children, never a learner or a billing identity. */
export class CurrentActivityGuardian {
  readonly #actor: ParentProfileActor
  readonly #profiles = new Set<string>()
  readonly #window: AuthorityWindowClock
  #closed = false

  constructor(
    actor: ParentProfileActor,
    sessionExpiresAt: string | undefined,
    clock: () => Date,
    private readonly permission: 'organize_activities' | 'read_progress' = 'organize_activities',
  ) {
    this.#actor = ParentProfileActorSchema.parse(actor)
    const expiry = InstantSchema.safeParse(sessionExpiresAt)
    if (!expiry.success) throw new ParentAuthorityUnavailableError()
    this.#window = createAuthorityWindow({
      clock,
      unavailable: () => new ParentAuthorityUnavailableError(),
    })
    this.#window.narrow(expiry.data)
    this.assertCurrent()
  }

  get actor() {
    return structuredClone(this.#actor)
  }
  get validUntil() {
    this.assertCurrent()
    return this.#window.validUntil
  }

  get remainingMs() {
    this.assertCurrent()
    return this.#window.remainingMs()
  }
  get authorityWindow() {
    this.assertCurrent()
    return this.#window
  }

  assertCurrent = () => {
    if (this.#closed) throw new ParentAuthorityUnavailableError()
    return this.#window.current().getTime()
  }

  admit(input: GuardianActionAuthorizationFrame) {
    this.assertCurrent()
    if (input instanceof GuardianActionAuthorization) input.assertCurrent()
    const proof = GuardianActionAuthorizationSchema.parse(input)
    if (
      proof.permission !== this.permission ||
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
    if (!expiry.success) {
      this.#closed = true
      throw new ParentAuthorityUnavailableError()
    }
    this.#window.narrow(expiry.data)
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
