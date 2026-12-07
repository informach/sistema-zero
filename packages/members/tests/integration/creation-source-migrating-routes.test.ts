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

  test('lote V6: a lista e a baixa V1 dizem a fonte só fora do legacy (resposta igual em legacy)', async () => {
    const get = (ctx: ReturnType<typeof buildApp>, path: string) =>
      ctx.app.handle(new Request(`http://localhost${path}`, { headers }))
    const answers = [
      ['legacy', undefined],
      ['frozen', 'migrating'],
      ['canonical', 'canonical_subject'],
      ['fails', undefined],
    ] as const
    let reference: string | null = null
    for (const [mode, expected] of answers) {
      const ctx = buildApp({
        creationSource: {
          mode: async () => {
            if (mode === 'fails') throw new Error('banco fora do ar')
            return mode
          },
        },
      })
      grantCommunity(ctx.entitlements, { userId: ACCOUNT, communityKey: 'estudio-completo' })
      const now = new Date('2026-08-18T12:00:00.000Z')
      ctx.creations.rows.set(`${USER}|molda|pedra`, {
        id: '44444444-4444-4444-4444-444444444444',
        userId: USER,
        audience: 'kids',
        accountId: ACCOUNT,
        tool: 'molda',
        itemId: 'pedra',
        name: 'Pedra',
        kind: 'prop',
        itemUpdatedAt: now,
        revision: 3,
        formatVersion: 2,
        lastReservedRevision: 3,
        pending: null,
        bytes: 120,
        storageRef: `creations/${USER}/molda/pedra/3.json.gz`,
        thumb: null,
        parts: [],
        deletedAt: null,
        createdAt: now,
        syncedAt: now,
      } as never)
      const found = await get(ctx, '/members/creations/molda/pedra/download')
      const downloaded =
        found.status === 200 ? ((await found.json()) as Record<string, unknown>) : null
      expect({ mode, found: found.status, source: downloaded?.creationSource }).toEqual({
        mode,
        found: 200,
        source: expected,
      })
      const list = await get(ctx, '/members/creations/studio')
      // A baixa de um item que não existe segue 404 em todo modo (a fonte só entra no sucesso).
      const missing = await get(ctx, '/members/creations/studio/nave-zero/download')
      expect({ mode, list: list.status, missing: missing.status }).toEqual({
        mode,
        list: 200,
        missing: 404,
      })
      const body = (await list.json()) as Record<string, unknown>
      expect(body.creationSource).toBe(expected)
      if (mode === 'legacy') reference = JSON.stringify(body)
      // Sem o campo, a resposta é a de `legacy`, byte a byte.
      if (expected === undefined) expect(JSON.stringify(body)).toBe(reference)
    }
    // Sem a porta (o Members de antes), a resposta também é a de sempre.
    const plain = withStudio()
    const response = await get(plain, '/members/creations/studio')
    expect(JSON.stringify(await response.json())).toBe(reference)
  })

  test('lote V6: a leitura de acesso das ferramentas diz a fonte só fora do legacy', async () => {
    let reference: string | null = null
    for (const [mode, expected] of [
      ['legacy', undefined],
      ['frozen', 'migrating'],
      ['canonical', 'canonical_subject'],
    ] as const) {
      const ctx = buildApp({ creationSource: { mode: async () => mode } })
      grantCommunity(ctx.entitlements, { userId: ACCOUNT, communityKey: 'estudio-completo' })
      const response = await ctx.app.handle(
        new Request('http://localhost/members/access?refs=estudio-completo', { headers }),
      )
      expect(response.status).toBe(200)
      const body = (await response.json()) as {
        access: Record<string, boolean>
        creationSource?: string
      }
      expect(body.access['estudio-completo']).toBe(true)
      expect(body.creationSource).toBe(expected)
      if (mode === 'legacy') reference = JSON.stringify(body)
    }
    const plain = withStudio()
    const response = await plain.app.handle(
      new Request('http://localhost/members/access?refs=estudio-completo', { headers }),
    )
    expect(JSON.stringify(await response.json())).toBe(reference)
  })
})
