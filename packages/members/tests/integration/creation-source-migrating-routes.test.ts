/**
 * Virada, lote V1: pela borda real do Members (o `onError` global do servidor), a fonte antiga
 * pausada chega ao BFF como 503 `CREATION_SOURCE_MIGRATING` com `retry-after`, a fonte já virada
 * como 409 `CREATION_REOPEN_REQUIRED` e o perfil removido como 410 `LEARNER_PROFILE_REMOVED`, sem
 * SQL no corpo. A compactação das lápides responde 200 com zero, sem falhar o cron.
 */
import { describe, expect, test } from 'bun:test'
import {
  CreationReopenRequiredError,
  CreationSourceMigratingError,
  LearnerProfileRemovedError,
} from '../../src/domain/creations/creation.errors'
import { buildApp, grantCommunity } from '../helpers'

const USER = '11111111-1111-1111-1111-111111111111'
const ACCOUNT = '33333333-3333-3333-3333-333333333333'
const headers = {
  'x-auth-user-id': USER,
  'x-auth-account-id': ACCOUNT,
  'content-type': 'application/json',
}
const upload = {
  formatVersion: 2,
  name: 'Nave Zero',
  kind: 'classic',
  itemUpdatedAt: '2026-08-18T12:00:00.000Z',
  bytes: 1234,
}

function withStudio() {
  const ctx = buildApp()
  grantCommunity(ctx.entitlements, { userId: ACCOUNT, communityKey: 'estudio-completo' })
  return ctx
}
const post = (ctx: ReturnType<typeof buildApp>, path: string, body?: unknown) =>
  ctx.app.handle(
    new Request(`http://localhost${path}`, {
      method: 'POST',
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  )

describe('a fonte das criações pela borda do Members', () => {
  test('pausada: 503 com retry-after e o código que os clientes guardam na fila', async () => {
    const ctx = withStudio()
    ctx.creations.reserveUpload = async () => {
      throw new CreationSourceMigratingError()
    }
    const response = await post(ctx, '/members/creations/studio/nave-zero/upload', upload)
    expect(response.status).toBe(503)
    expect(response.headers.get('retry-after')).toBe('30')
    expect(response.headers.get('x-sz-planned-pause')).toBe('creation-source')
    const body = await response.json()
    expect(body.error.code).toBe('CREATION_SOURCE_MIGRATING')
    expect(JSON.stringify(body)).not.toContain('PZ003')
  })

  test('virada: 409 CREATION_REOPEN_REQUIRED; perfil removido: 410, sem retry-after', async () => {
    for (const [error, status, code] of [
      [new CreationReopenRequiredError(), 409, 'CREATION_REOPEN_REQUIRED'],
      [new LearnerProfileRemovedError(), 410, 'LEARNER_PROFILE_REMOVED'],
    ] as const) {
      const ctx = withStudio()
      ctx.creations.reserveUpload = async () => {
        throw error
      }
      const response = await post(ctx, '/members/creations/studio/nave-zero/upload', upload)
      expect({ code, status: response.status }).toEqual({ code, status })
      expect(response.headers.get('retry-after')).toBeNull()
      expect(response.headers.get('x-sz-planned-pause')).toBeNull()
      expect((await response.json()).error.code).toBe(code)
    }
  })

  test('a compactação das lápides para quieta com a fonte pausada (200, zero)', async () => {
    const ctx = withStudio()
    ctx.creations.compactTombstones = async () => {
      throw new CreationSourceMigratingError()
    }
    const response = await post(ctx, '/members/creations/tombstones/compact')
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ compacted: 0 })
  })
})
