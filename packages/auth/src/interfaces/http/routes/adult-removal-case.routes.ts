import {
  CancelAdultRemovalCaseRequestSchema,
  CaptureAdultRemovalCaseRequestSchema,
  ReadAdultRemovalCaseRequestSchema,
} from '@sistemazero/core/account-removal/case'
import { Elysia } from 'elysia'
import type { AdultRemovalCaseService } from '../../../application/internal/adult-removal-case.service'
import { requireInternalFactSource } from '../internal-auth'

/** Persists/cancels diagnostic snapshots. No operational removal endpoint is exposed. */
export function adultRemovalCaseRoutes(deps: {
  service: AdultRemovalCaseService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post('/auth/internal/adult-removal-cases/capture', ({ body }) => deps.service.capture(body), {
      body: CaptureAdultRemovalCaseRequestSchema.unwrap(),
    })
    .post('/auth/internal/adult-removal-cases/cancel', ({ body }) => deps.service.cancel(body), {
      body: CancelAdultRemovalCaseRequestSchema.unwrap(),
    })
    .post('/auth/internal/adult-removal-cases/read', ({ body }) => deps.service.read(body), {
      body: ReadAdultRemovalCaseRequestSchema.unwrap(),
    })
}
