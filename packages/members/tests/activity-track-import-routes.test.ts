import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ACTIVITY_INTERACTION_REQUEST_MAX_BYTES } from '@sistemazero/core/activity-interactions'
import {
  ACTIVITY_TRACK_IMPORT_MAX_BYTES,
  ActivityTrackImportIndexSchema,
} from '@sistemazero/core/activity-manifests'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { activityTrackImportRoutes } from '../src/interfaces/http/routes/activity-track-import.routes'
import { buildApp } from './helpers'

const index = ActivityTrackImportIndexSchema.parse(
  await Bun.file(
    new URL(
      '../../../docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/acervo/trilhas.json',
      import.meta.url,
    ),
  ).json(),
)
const id = randomUUID(),
  token = 'trilhas-internal-token'
test('conferir é da equipe; aplicar exige administração atual sem suporte ou perfil', async () => {
  const calls: string[] = []
  const server = new Elysia()
    .onError(({ code, error, set }) => {
      const mapped = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = mapped.status
      return mapped.body
    })
    .use(
      activityTrackImportRoutes({
        internalToken: token,
        tracks: {
          async preview() {
            calls.push('preview')
            return {
              fingerprint: 'a'.repeat(64),
              sourceNamespace: index.sourceNamespace,
              canApply: false,
              libraries: [],
              tracks: [],
            }
          },
          async apply(actorId) {
            calls.push(actorId)
            return { operationId: randomUUID(), tracks: [] }
          },
        },
      }),
    )
  const send = (action: string, role: string, patch: Record<string, string> = {}) =>
    server.handle(
      new Request(`http://members/members/admin/activity-track-import/${action}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': token,
          'x-auth-user-id': id,
          'x-auth-user-role': role,
          'x-auth-user-status': 'active',
          ...patch,
        },
        body: JSON.stringify({
          index,
          libraryIds: null,
          ...(action === 'apply'
            ? { operationId: randomUUID(), expectedFingerprint: 'a'.repeat(64) }
            : {}),
        }),
      }),
    )
  const read = await send('preview', 'staff')
  expect(read.status).toBe(200)
  expect(read.headers.get('cache-control')).toBe('private, no-store')
  expect((await send('apply', 'staff')).status).toBe(403)
  expect((await send('apply', 'admin', { 'x-auth-impersonator-id': randomUUID() })).status).toBe(
    403,
  )
  expect((await send('apply', 'admin', { 'x-auth-kids-context': 'student' })).status).toBe(403)
  expect((await send('apply', 'admin', { 'x-auth-user-status': 'suspended' })).status).toBe(403)
  expect((await send('apply', 'admin', { 'x-internal-token': 'incorrect' })).status).toBe(401)
  expect((await send('apply', 'admin')).status).toBe(200)
  expect(calls).toEqual(['preview', id])
})

test('servidor completo admite corpos de interação e índice e mantém os tetos por rota', async () => {
  const interactions = `/members/activity-attempts/${id}/interactions`
  const tracks = '/members/admin/activity-track-import/preview'
  const fallback = `/members/activity-attempts/${id}/probe-small`
  const { app } = buildApp()
  for (const path of [interactions, tracks, fallback]) app.post(path, () => ({ accepted: true }))
  const send = (path: string, bytes: number) =>
    app.handle(
      new Request(`http://members${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: 'x'.repeat(bytes) }),
      }),
    )
  expect((await send(interactions, 70_000)).status).toBe(200)
  expect((await send(interactions, ACTIVITY_INTERACTION_REQUEST_MAX_BYTES)).status).toBe(413)
  expect((await send(tracks, ACTIVITY_TRACK_IMPORT_MAX_BYTES)).status).toBe(200)
  expect((await send(tracks, ACTIVITY_TRACK_IMPORT_MAX_BYTES + 65_536)).status).toBe(413)
  expect((await send(fallback, 70_000)).status).toBe(413)
})
