import {
  ApplyActivityManifestCommandSchema,
  PreviewActivityManifestCommandSchema,
} from '@sistemazero/core/activity-manifests'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { ActivityManifestService } from '../../../application/activity-library/activity-manifests.service'
import { assertInternalCaller } from '../auth'
import { activityLibraryActor } from './activity-library.routes'

export const ACTIVITY_MANIFEST_COMMAND_PATH =
  /^\/members\/admin\/activity-manifests\/(?:preview|apply)$/

export function activityManifestRoutes(deps: {
  manifests: ActivityManifestService
  internalToken: string | undefined
}) {
  const uuid = t.String({ pattern: IDENTITY_UUID_PATTERN })
  return new Elysia({ prefix: '/members/admin' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onBeforeHandle(({ headers }) =>
      assertInternalCaller(headers['x-internal-token'], deps.internalToken),
    )
    .post(
      '/activity-manifests/preview',
      ({ headers, body }) => {
        activityLibraryActor(headers, 'read')
        return deps.manifests.preview(body)
      },
      { body: PreviewActivityManifestCommandSchema },
    )
    .post(
      '/activity-manifests/apply',
      ({ headers, body }) => {
        const actorId = activityLibraryActor(headers, 'write')
        return deps.manifests.apply(actorId, body)
      },
      { body: ApplyActivityManifestCommandSchema },
    )
    .get(
      '/activity-libraries/:libraryId/manifest',
      ({ headers, params }) => {
        activityLibraryActor(headers, 'read')
        return deps.manifests.exportLibrary(params.libraryId)
      },
      { params: t.Object({ libraryId: uuid }) },
    )
    .get(
      '/library-activities/:activityId/manifest',
      ({ headers, params }) => {
        activityLibraryActor(headers, 'read')
        return deps.manifests.exportActivity(params.activityId)
      },
      { params: t.Object({ activityId: uuid }) },
    )
}
