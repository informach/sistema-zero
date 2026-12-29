import { describe, expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))
const { createMediaModule } = await import('../src/server/media')
const { createShellRoutes } = await import('../src/routes')

// Corte da área dos pais (camada 3): o responsável não tem mais sessão no Kids. Uma claim antiga
// `kids.parent` que chegasse ao guard não baixa material de aula nem usa o upload do aluno.
const user = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'parent@example.com',
  role: 'customer',
  sessionExpiresAt: '2099-01-01T00:00:00Z',
  status: 'active',
  kids: { kind: 'parent', sessionId: '22222222-2222-4222-8222-222222222222', authenticatedAt: 123 },
}
const media = createMediaModule({
  session: {
    getAccessToken: async () => 'access',
    getRefreshToken: async () => 'refresh',
    verifyAccessToken: async () => ({ ok: true, user }),
  },
  gateway: {},
} as never)

describe('a claim antiga do responsável no Kids', () => {
  test('não baixa anexo da aula: recusa antes de consultar o Members', async () => {
    let resolved = false
    const routes = createShellRoutes({
      session: { audience: 'kids' },
      media,
      members: {
        resolveAttachment: async () => {
          resolved = true
          return { status: 500, body: {} }
        },
      },
    } as never)
    const response = await routes.attachmentDownload.GET(
      new Request('https://kids.example/api/cursos/pais/aulas/a/anexos/x'),
      {
        params: Promise.resolve({ slug: 'pais', lessonId: 'a', attachmentId: 'x' }),
      },
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ error: { code: 'STUDENT_SESSION_REQUIRED' } })
    expect(resolved).toBe(false)
  })
  test('continua impedida de usar o guard de uploads do aluno', async () => {
    const response = await media.requireUploadSession(
      new Request('https://kids.example/api/me/avatar', {
        method: 'POST',
        headers: {
          origin: 'https://kids.example',
          host: 'kids.example',
          'x-sz-session': 'parent-session',
        },
      }),
    )
    expect(response).toBeInstanceOf(Response)
    expect((response as Response).status).toBe(403)
  })
})
