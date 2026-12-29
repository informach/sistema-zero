import {
  ConfirmAdultRemovalRequestSchema,
  ReadAdultRemovalOperationRequestSchema,
} from '@sistemazero/core/account-removal/confirmation'
import { Elysia } from 'elysia'
import type { AdultRemovalOperationService } from '../../../application/internal/adult-removal-operation.service'
import { requireInternalFactSource } from '../internal-auth'

/** Confirms/reads the V2 operation. The fence is the only effect; peers and purge run elsewhere. */
export function adultRemovalOperationRoutes(deps: {
  service: AdultRemovalOperationService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post(
      '/auth/internal/adult-removal-operations/confirm',
      ({ body }) => deps.service.confirm(body),
      { body: ConfirmAdultRemovalRequestSchema.unwrap() },
    )
    .post('/auth/internal/adult-removal-operations/read', ({ body }) => deps.service.read(body), {
      body: ReadAdultRemovalOperationRequestSchema.unwrap(),
    })
}
