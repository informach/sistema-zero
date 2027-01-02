import { InstantSchema, VersionSchema } from '@sistemazero/core/contracts'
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
    activityFamilyAccountId: IdentityUuidSchema.optional(),
    validUntil: InstantSchema,
    authorizationVersion: VersionSchema,
  })
  .readonly()
export type GuardianActionAuthorization = z.infer<typeof GuardianActionAuthorizationSchema>

/** A guardian purpose window, never a learner session, license or creator identity. */
export function captureGuardianActionWindow(
  input: GuardianActionAuthorization,
  permission: ProfileGuardianPermission,
  clock: () => Date,
) {
  const authorization = GuardianActionAuthorizationSchema.parse(input),
    started = clock().getTime(),
    deadline = Date.parse(authorization.validUntil)
  if (authorization.permission !== permission)
    throw new ContentNotFoundError('Perfil não encontrado.')
  if (!Number.isFinite(started) || deadline <= started || deadline > started + 2000)
    throw new ParentAuthorityUnavailableError()
  const assertCurrent = () => {
    const now = clock().getTime()
    if (!Number.isFinite(now) || now < started || now >= deadline)
      throw new ParentAuthorityUnavailableError()
    return now
  }
  return { authorization, assertCurrent }
}
