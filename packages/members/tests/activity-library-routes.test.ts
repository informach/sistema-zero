import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ACTIVITY_MATERIAL_CONFIRM_CONSUMER } from '@sistemazero/core/activity-library'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import type { ActivityAuthoringService } from '../src/application/activity-library/activity-authoring.service'
import type {
  ActivityLibraryAdminService,
  ActivityLibraryDirectoryService,
} from '../src/application/activity-library/activity-library-admin.service'
import { ActivityPublicationRefusedError } from '../src/domain/activity-library/errors'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import {
  activityLibraryAdminRoutes,
  activityLibraryInternalRoutes,
} from '../src/interfaces/http/routes/activity-library.routes'

const token = 'biblioteca-token-interno'
const userId = randomUUID()
const team = (role: string, extra: Record<string, string> = {}): Record<string, string> => ({
  'x-internal-token': token,
  'x-auth-user-id': userId,
  'x-auth-user-role': role,
  'x-auth-user-status': 'active',
  'content-type': 'application/json',
  ...extra,
})

function recorder<T extends object>(calls: { method: string; args: unknown[] }[], fail?: Error) {
  return new Proxy({} as T, {
    get:
      (_, method: string) =>
      async (...args: unknown[]) => {
        calls.push({ method, args })
        if (fail) throw fail
        return { ok: method }
      },
  })
}

function app(options: { fail?: Error } = {}) {
  const calls: { method: string; args: unknown[] }[] = []
  const libraries = recorder<ActivityLibraryAdminService>(calls, options.fail)
  const authoring = recorder<ActivityAuthoringService>(calls, options.fail)
  const directory = recorder<ActivityLibraryDirectoryService>(calls, options.fail)
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = result.status
      return result.body
    })
    .use(activityLibraryAdminRoutes({ libraries, authoring, internalToken: token }))
    .use(activityLibraryInternalRoutes({ authoring, directory, internalToken: token }))
  const call = (method: string, path: string, headers: Record<string, string>, body?: unknown) =>
    server.handle(
      new Request(`http://members.test/members${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    )
  return { call, calls }
}

const createLibrary = () => ({
  requestId: randomUUID(),
  slug: 'matematica-6ano',
  title: 'Matemática do 6º ano',
  description: 'Biblioteca livre.',
  curriculumFramework: null,
})

describe('rotas da autoria das bibliotecas de atividades (P1-10)', () => {
  test('equipe lê; administração escreve com o ator da borda; sem cache', async () => {
    const { call, calls } = app()
    const read = await call('GET', '/admin/activity-libraries', team('staff'))
    expect(read.status).toBe(200)
    expect(read.headers.get('cache-control')).toBe('private, no-store')
    const body = createLibrary()
    const created = await call('POST', '/admin/activity-libraries', team('admin'), body)
    expect(created.status).toBe(200)
    expect(calls.map((c) => c.method)).toEqual(['list', 'create'])
    expect(calls[1]?.args).toEqual([userId, body])
  })

  test('staff não escreve; suporte, perfil infantil, aparelho e conta delegada não entram', async () => {
    const { call, calls } = app()
    expect(
      (await call('POST', '/admin/activity-libraries', team('staff'), createLibrary())).status,
    ).toBe(403)
    for (const header of [
      'x-auth-impersonator-id',
      'x-auth-kids-context',
      'x-auth-desktop-device-id',
      'x-auth-account-id',
    ]) {
      const response = await call(
        'GET',
        '/admin/activity-libraries',
        team('superadmin', { [header]: randomUUID() }),
      )
      expect(response.status).toBe(403)
    }
    expect((await call('GET', '/admin/activity-libraries', team('member'))).status).toBe(403)
    expect(
      (
        await call('GET', '/admin/activity-libraries', {
          ...team('admin'),
          'x-auth-user-status': 'suspended',
        })
      ).status,
    ).toBe(403)
    expect(
      (
        await call('GET', '/admin/activity-libraries', {
          ...team('admin'),
          'x-internal-token': 'x',
        })
      ).status,
    ).toBe(401)
    expect(calls).toEqual([])
  })

  test('identificador do caminho diferente do corpo é recusado antes do serviço', async () => {
    const { call, calls } = app()
    const response = await call(
      'POST',
      `/admin/activity-drafts/${randomUUID()}/previews`,
      team('admin'),
      { requestId: randomUUID(), draftId: randomUUID(), expectedVersion: 1 },
    )
    expect(response.status).toBe(400)
    expect(calls).toEqual([])
  })

  test('recusa da autoria sai com o código, o status e as faltas por caminho', async () => {
    const issues = [
      {
        code: 'LEARNER_DOCUMENT_REQUIRED' as const,
        path: ['variants', 0, 'steps', 0, 'learnerDocument'],
        message: 'Cada etapa precisa do documento completo da criança.',
      },
    ]
    const { call } = app({
      fail: new ActivityPublicationRefusedError('LEARNER_DOCUMENT_REQUIRED', 'Pendências.', issues),
    })
    const previewId = randomUUID()
    const response = await call(
      'POST',
      `/admin/activity-previews/${previewId}/reviews`,
      team('admin'),
      {
        requestId: randomUUID(),
        previewId,
        contentSha256: 'a'.repeat(64),
        decision: 'approved',
        summary: 'Revisão.',
        criteria: [
          {
            variantId: randomUUID(),
            criterionId: randomUUID(),
            baseline: 'not_met',
            solution: 'met',
            note: '',
          },
        ],
      },
    )
    expect(response.status).toBe(422)
    const body = (await response.json()) as { error: { code: string }; details: unknown }
    expect(body.error.code).toBe('LEARNER_DOCUMENT_REQUIRED')
    expect(body.details).toEqual({ issues })
  })

  test('confirmação de material só pelo consumer admin; diretório só pelo funil', async () => {
    const { call, calls } = app()
    const confirm = {
      materialId: randomUUID(),
      sha256: 'b'.repeat(64),
      mime: 'application/pdf',
      bytes: 10,
    }
    const internal = (consumer: string) => ({
      'x-internal-token': token,
      'x-consumer-id': consumer,
      'content-type': 'application/json',
    })
    expect(
      (
        await call(
          'POST',
          '/internal/activity-libraries/materials/confirm',
          internal('member-shell'),
          confirm,
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await call(
          'POST',
          '/internal/activity-libraries/materials/confirm',
          internal(ACTIVITY_MATERIAL_CONFIRM_CONSUMER),
          confirm,
        )
      ).status,
    ).toBe(200)
    expect(
      (
        await call(
          'POST',
          '/internal/activity-libraries/published',
          internal(ACTIVITY_MATERIAL_CONFIRM_CONSUMER),
          {
            slug: 'escolar',
          },
        )
      ).status,
    ).toBe(401)
    const published = await call(
      'POST',
      '/internal/activity-libraries/published',
      internal('funnel'),
      { slug: 'escolar' },
    )
    expect(published.status).toBe(200)
    expect(published.headers.get('cache-control')).toBe('private, no-store')
    expect(calls.map((c) => c.method)).toEqual(['confirmMaterial', 'published'])
  })
})
