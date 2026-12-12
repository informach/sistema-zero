import {
  type AuthorityWindowClock,
  InstantSchema,
  VersionSchema,
} from '@sistemazero/core/contracts'
import {
  ParentProfileActorSchema,
  type ProfileGuardianPermission,
  ProfileGuardianPermissionSchema,
} from '@sistemazero/core/family-identity'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { ContentNotFoundError } from '../course/course.errors'
import { ParentAuthorityUnavailableError } from '../parent-controls/errors'

/** Produced only after correlating a fresh Auth guardian decision with its request. */
export const GuardianActionAuthorizationSchema = z
  .strictObject({
    actor: ParentProfileActorSchema,
    profileId: IdentityUuidSchema,
    permission: ProfileGuardianPermissionSchema,
    validUntil: InstantSchema,
    authorizationVersion: VersionSchema,
  })
  .readonly()
export type GuardianActionAuthorizationFrame = z.infer<typeof GuardianActionAuthorizationSchema>

/** Original physical clock captured BEFORE Auth. No serialization can recreate this authority. */
export class GuardianActionAuthorization implements GuardianActionAuthorizationFrame {
  readonly actor: GuardianActionAuthorizationFrame['actor']
  readonly profileId: string
  readonly permission: ProfileGuardianPermission
  readonly validUntil: string
  readonly authorizationVersion: number
  readonly #window: AuthorityWindowClock

  private constructor(frame: GuardianActionAuthorizationFrame, window: AuthorityWindowClock) {
    window.narrow(frame.validUntil)
    this.#window = window
    this.actor = Object.freeze({ ...frame.actor })
    this.profileId = frame.profileId
    this.permission = frame.permission
    this.validUntil = window.validUntil
    this.authorizationVersion = frame.authorizationVersion
    Object.freeze(this)
  }

  static fromDecision(input: unknown, original: AuthorityWindowClock) {
    return new GuardianActionAuthorization(GuardianActionAuthorizationSchema.parse(input), original)
  }

  assertCurrent() {
    return this.#window.current().getTime()
  }

  get remainingMs() {
    return this.#window.remainingMs()
  }
}

/** A guardian purpose window, never a learner session, license or creator identity. */
export function captureGuardianActionWindow(input: unknown, permission: ProfileGuardianPermission) {
  if (!(input instanceof GuardianActionAuthorization)) throw new ParentAuthorityUnavailableError()
  input.assertCurrent()
  if (input.permission !== permission) throw new ContentNotFoundError('Perfil não encontrado.')
  return {
    authorization: input,
    assertCurrent: () => input.assertCurrent(),
    remainingMs: () => input.remainingMs,
  }
}
