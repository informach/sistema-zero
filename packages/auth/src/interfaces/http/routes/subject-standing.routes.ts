import {
  SUBJECT_STANDING_PATH,
  SubjectStandingRequestSchema,
} from '@sistemazero/core/multiplayer/subject-standing'
import { Elysia } from 'elysia'
import type { ReadSubjectStandingService } from '../../../application/internal/read-subject-standing.service'
import { requireInternalFactSource } from '../internal-auth'

export function subjectStandingRoutes(deps: {
  service: ReadSubjectStandingService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post(SUBJECT_STANDING_PATH, ({ body }) => deps.service.execute(body), {
      body: SubjectStandingRequestSchema,
    })
}
