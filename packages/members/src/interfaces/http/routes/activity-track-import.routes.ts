import {
  ApplyActivityTrackImportCommandSchema,
  PreviewActivityTrackImportCommandSchema,
} from '@sistemazero/core/activity-manifests'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { ActivityTrackImportService } from '../../../application/activity-library/activity-track-import.service'
import { assertInternalCaller } from '../auth'
import { activityLibraryActor } from './activity-library.routes'

export function activityTrackImportRoutes(deps: {
  tracks: Pick<ActivityTrackImportService, 'preview' | 'apply'>
  internalToken: string | undefined
}) {
  return new Elysia({ prefix: '/members/admin/activity-track-import' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onBeforeHandle(({ headers }) => {
      if (!deps.internalToken?.trim())
        throw new UnauthorizedError('Origem interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .post(
      '/preview',
      ({ headers, body }) => {
        activityLibraryActor(headers, 'read')
        return deps.tracks.preview(body)
      },
      { body: PreviewActivityTrackImportCommandSchema },
    )
    .post(
      '/apply',
      ({ headers, body }) => deps.tracks.apply(activityLibraryActor(headers, 'write'), body),
      { body: ApplyActivityTrackImportCommandSchema },
    )
}
