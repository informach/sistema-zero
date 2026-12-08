import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createMissaoSaberManifestFiles } from '@sistemazero/core/activity-manifests/pilot'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import type { ActivityManifestService } from '../src/application/activity-library/activity-manifests.service'
import { ActivityManifestError } from '../src/domain/activity-library/errors'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { activityManifestRoutes } from '../src/interfaces/http/routes/activity-manifests.routes'

const token = 'manifesto-interno-testes'
const userId = randomUUID()
const manifest = createMissaoSaberManifestFiles()[0]!.manifest
const command = { manifest, targetLibraryId: randomUUID() }
const applyCommand = () => ({
  ...command,
  operationId: randomUUID(),
  expectedFingerprint: 'a'.repeat(64),
  resolutions: [],
})
const team = (role: string, extra: Record<string, string> = {}) => ({
  'x-internal-token': token,
  'x-auth-user-id': userId,
  'x-auth-user-role': role,
  'x-auth-user-status': 'active',
  'content-type': 'application/json',
  ...extra,
})

function app(fail?: Error) {
  const calls: { method: string; args: unknown[] }[] = []
  const manifests = new Proxy({} as ActivityManifestService, {
    get:
      (_, method: string) =>
      async (...args: unknown[]) => {
        calls.push({ method, args })
        if (fail) throw fail
        return { ok: method }
      },
  })
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const response = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = response.status
      return response.body
    })
    .use(activityManifestRoutes({ manifests, internalToken: token }))
  const call = (method: string, path: string, headers: Record<string, string>, body?: unknown) =>
    server.handle(
      new Request(`http://members.test/members/admin${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    )
  return { calls, call }
}

describe('fronteira HTTP dos manifestos editoriais', () => {
  test('equipe confere e exporta; administração aplica com identidade da borda; sem cache', async () => {
    const { call, calls } = app()
    const preview = await call('POST', '/activity-manifests/preview', team('staff'), command)
    expect(preview.status).toBe(200)
    expect(preview.headers.get('cache-control')).toBe('private, no-store')
    const body = applyCommand()
    expect((await call('POST', '/activity-manifests/apply', team('admin'), body)).status).toBe(200)
    expect(calls[1]?.args).toEqual([userId, body])
    const legacyId = '11111111-2222-3333-4444-555555555555'
    expect(
      (await call('GET', `/activity-libraries/${legacyId}/manifest`, team('admin'))).status,
    ).toBe(200)
    expect(
      (await call('GET', `/library-activities/${legacyId}/manifest`, team('staff'))).status,
    ).toBe(200)
    expect(calls.map((value) => value.method)).toEqual([
      'preview',
      'apply',
      'exportLibrary',
      'exportActivity',
    ])
  })

  test('staff não aplica; suporte, perfil, aparelho, conta delegada e status suspenso recusam', async () => {
    const { call, calls } = app()
    expect(
      (await call('POST', '/activity-manifests/apply', team('staff'), applyCommand())).status,
    ).toBe(403)
    for (const name of [
      'x-auth-impersonator-id',
      'x-auth-kids-context',
      'x-auth-desktop-device-id',
      'x-auth-account-id',
    ])
      expect(
        (
          await call(
            'POST',
            '/activity-manifests/preview',
            team('superadmin', { [name]: randomUUID() }),
            command,
          )
        ).status,
      ).toBe(403)
    expect(
      (await call('POST', '/activity-manifests/preview', team('customer'), command)).status,
    ).toBe(403)
    expect(
      (
        await call(
          'POST',
          '/activity-manifests/preview',
          team('admin', { 'x-auth-user-status': 'suspended' }),
          command,
        )
      ).status,
    ).toBe(403)
    expect(
      (
        await call(
          'POST',
          '/activity-manifests/preview',
          team('admin', { 'x-internal-token': 'wrong' }),
          command,
        )
      ).status,
    ).toBe(401)
    expect(calls).toEqual([])
  })

  test('comando estrito e caminho inválido não alcançam o serviço', async () => {
    const { call, calls } = app()
    expect(
      (
        await call('POST', '/activity-manifests/preview', team('admin'), {
          ...command,
          publish: true,
        })
      ).status,
    ).toBe(400)
    expect((await call('GET', '/activity-libraries/invalido/manifest', team('admin'))).status).toBe(
      400,
    )
    expect(calls).toEqual([])
  })

  test('conferência vencida é 409; exportação não portátil é 422 com diagnóstico', async () => {
    const stale = app(
      new ActivityManifestError('ACTIVITY_MANIFEST_PREVIEW_STALE', 'Confira novamente.'),
    )
    const response = await stale.call(
      'POST',
      '/activity-manifests/apply',
      team('admin'),
      applyCommand(),
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({
      error: { code: 'ACTIVITY_MANIFEST_PREVIEW_STALE' },
    })
    const invalid = app(
      new ActivityManifestError('ACTIVITY_MANIFEST_NOT_PORTABLE', 'Projeto não portátil.', [
        { path: ['variants', 0], message: 'Projeto exige material.' },
      ]),
    )
    const exported = await invalid.call(
      'GET',
      `/library-activities/${randomUUID()}/manifest`,
      team('admin'),
    )
    expect(exported.status).toBe(422)
    expect(await exported.json()).toMatchObject({
      error: { code: 'ACTIVITY_MANIFEST_NOT_PORTABLE' },
      details: { issues: [{ path: ['variants', 0], message: 'Projeto exige material.' }] },
    })
  })
})
