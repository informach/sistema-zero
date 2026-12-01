import { UnauthorizedError } from '@sistemazero/core/http'
import {
  CancelFamilyProfileReservationCommandSchema,
  FamilyProfileReservationCommandSchema,
} from '@sistemazero/core/profile-admission'
import { Elysia } from 'elysia'
import type { ProfileCapacityService } from '../../../application/kids-journey/profile-capacity.service'
import { assertInternalCaller } from '../auth'

/** Private Auth→Members boundary; no Gateway route and no browser identity headers. */
export function profileCapacityRoutes(deps: {
  service: ProfileCapacityService
  admissionToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers }) => {
      if (!deps.admissionToken) throw new UnauthorizedError('Admissão não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.admissionToken)
      if (headers.authorization || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Use o contexto interno de admissão.')
    })
    .post(
      '/members/internal/profile-admission/reservations',
      async ({ body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.reserve(body)
      },
      { body: FamilyProfileReservationCommandSchema.unwrap() },
    )
    .post(
      '/members/internal/profile-admission/reservations/cancel',
      async ({ body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.cancel(body)
      },
      { body: CancelFamilyProfileReservationCommandSchema.unwrap() },
    )
}
