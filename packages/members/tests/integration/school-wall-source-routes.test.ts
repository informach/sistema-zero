import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { SchoolWallSourceKey } from '@sistemazero/core/institutions'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { SchoolWallRuntimeService } from '../../src/application/school-access/school-wall-runtime.service'
import { SchoolWallSourceService } from '../../src/application/school-access/school-wall-source.service'
import type { SchoolWallSourceRecord } from '../../src/domain/ports/school-wall-source.port'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { schoolWallSourceRoutes } from '../../src/interfaces/http/routes/school-wall-source.routes'

/** C4: a fonte do jogo do mural só para o serviço das escolas, sem cabeçalho de pessoa. */
const INTERNAL = 'internal-token-0123456789'
const FP = `v2:${'a'.repeat(64)}`
const logger = createLogger({ level: 'error' })
const profileId = randomUUID(),
  lessonId = randomUUID(),
  blockId = randomUUID()
const record: SchoolWallSourceRecord = {
  revision: 3,
  contentFingerprint: FP,
  formatVersion: 2,
  kind: 'classic',
  bytes: 512,
  storageRef: 'subject-lesson-creations/v1/learner_profile/x',
  parts: [{ hash: 'b'.repeat(64), bytes: 40, rev: 2 }],
  generationCreatedAt: '2026-12-05T12:00:00.123456Z',
  title: 'O farol que pisca',
}

function server(withService = true, withRuntime = true) {
  const asked: SchoolWallSourceKey[][] = []
  const app = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger })
      set.status = status
      return body
    })
    .use(
      schoolWallSourceRoutes({
        internalToken: INTERNAL,
        ...(withService
          ? {
              service: new SchoolWallSourceService({
                read: async (keys) => {
                  asked.push([...keys])
                  return keys.map((key) => (key.profileId === profileId ? record : null))
                },
              }),
            }
          : {}),
        // D2: sem a política do ambiente montada, o serviço recusa depois de conferir o pedido.
        ...(withRuntime
          ? {
              runtime: new SchoolWallRuntimeService(
                { read: async (keys) => keys.map(() => record) },
                undefined,
              ),
            }
          : {}),
      }),
    )
  return { app, asked }
}

function post(
  app: ReturnType<typeof server>['app'],
  op: 'sources' | 'download' | 'runtime' | 'runtime/student' | 'runtime/staff',
  body: unknown,
  headers: Record<string, string> = {},
) {
  return app.handle(
    new Request(`http://localhost/members/internal/school-wall/${op}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': INTERNAL,
        'x-consumer-id': 'institutions',
        ...headers,
      },
      body: JSON.stringify(body),
    }),
  )
}

const key = { profileId, lessonId, blockId }

describe('C4: a fonte do jogo do mural da escola no Members', () => {
  test('só o serviço das escolas, com o token, sem identidade de pessoa', async () => {
    const { app, asked } = server()
    const body = { items: [key] }
    expect((await post(app, 'sources', body, { 'x-internal-token': 'outro' })).status).toBe(401)
    expect((await post(app, 'sources', body, { 'x-consumer-id': 'member-shell' })).status).toBe(403)
    expect((await post(app, 'sources', body, { 'x-auth-user-id': profileId })).status).toBe(403)
    expect((await post(app, 'download', body, { authorization: 'Bearer x' })).status).toBe(403)
    expect(asked.length).toBe(0)
    expect((await post(server(false).app, 'sources', body)).status).toBe(424)
  })

  test('as fontes na ordem do pedido; o jogo de outro perfil é null', async () => {
    const { app } = server()
    const other = { profileId: randomUUID(), lessonId, blockId }
    const response = await post(app, 'sources', { items: [other, key] })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual({
      items: [
        { ...other, source: null },
        { ...key, source: { revision: 3, contentFingerprint: FP, title: 'O farol que pisca' } },
      ],
    })
    expect((await post(app, 'sources', { items: [] })).status).toBe(400)
    expect((await post(app, 'sources', { items: [{ ...key, extra: 1 }] })).status).toBe(400)
  })

  test('baixar só a versão pedida; outra revisão ou impressão é 409', async () => {
    const { app } = server()
    const ok = await post(app, 'download', { ...key, revision: 3, contentFingerprint: FP })
    expect(ok.status).toBe(200)
    expect(await ok.json()).toMatchObject({
      ...key,
      storageRef: record.storageRef,
      generationCreatedAt: record.generationCreatedAt,
      parts: record.parts,
      item: { revision: 3, contentFingerprint: FP, kind: 'classic', bytes: 512 },
    })
    const changed = await post(app, 'download', { ...key, revision: 4, contentFingerprint: FP })
    expect(changed.status).toBe(409)
    expect(((await changed.json()) as { error: { code: string } }).error.code).toBe(
      'SCHOOL_WALL_SOURCE_CHANGED',
    )
    expect(
      (
        await post(app, 'download', {
          ...key,
          revision: 3,
          contentFingerprint: `v2:${'c'.repeat(64)}`,
        })
      ).status,
    ).toBe(409)
  })

  test('D2: o ambiente do jogo só para o BFF (member-shell), com o token, sem pessoa', async () => {
    const { app } = server()
    const body = { viewer: { kind: 'school_staff', userId: profileId }, source: key, request: {} }
    const shell = { 'x-consumer-id': 'member-shell' }
    // Revisão do D2: uma rota por quem joga (o crachá e a equipe); o caminho sem ela não existe.
    expect((await post(app, 'runtime', body, shell)).status).toBe(404)
    for (const op of ['runtime/student', 'runtime/staff'] as const) {
      expect((await post(app, op, body)).status).toBe(403)
      const torto = await post(app, op, body, shell)
      expect(torto.status).toBe(400)
      expect(torto.headers.get('cache-control')).toBe('private, no-store')
    }
    // O serviço das escolas não pede o ambiente; o BFF não lê as fontes.
    expect((await post(app, 'runtime/staff', body)).status).toBe(403)
    expect((await post(app, 'sources', { items: [key] }, shell)).status).toBe(403)
    expect(
      (await post(app, 'runtime/staff', body, { ...shell, 'x-internal-token': 'outro' })).status,
    ).toBe(401)
    expect(
      (await post(app, 'runtime/staff', body, { ...shell, authorization: 'Bearer x' })).status,
    ).toBe(403)
    expect(
      (await post(app, 'runtime/staff', body, { ...shell, 'x-auth-user-id': profileId })).status,
    ).toBe(403)
    expect((await post(server(true, false).app, 'runtime/staff', body, shell)).status).toBe(424)
    // O pedido torto chega ao serviço e volta 400, sem ler a fonte.
    const torto = await post(app, 'runtime/staff', body, shell)
    expect(torto.status).toBe(400)
    expect(torto.headers.get('cache-control')).toBe('private, no-store')
  })
})
