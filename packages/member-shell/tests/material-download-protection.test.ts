import { describe, expect, mock, test } from 'bun:test'
import { LearningCourseDeliveryActorSchema } from '@sistemazero/core/learning-identity'

mock.module('server-only', () => ({}))
const { createShellRoutes } = await import('../src/routes')

const user = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'comprador@example.com',
  firstName: 'Comprador',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  regularSessionId: '33333333-3333-4333-8333-333333333333',
  sessionExpiresAt: '2099-01-01T00:00:00Z',
}

function readReceipt(profileId?: string) {
  const now = Date.now()
  return {
    authority: {
      actor: { userId: user.id, sessionId: user.regularSessionId },
      subject: profileId
        ? { kind: 'learner_profile', profileId }
        : { kind: 'adult_account', accountId: user.id },
      sessionKind: profileId ? 'regular_profile' : 'regular',
      jwtExpiresAt: user.sessionExpiresAt,
    },
    checkedAt: new Date(now).toISOString(),
    validUntil: new Date(now + 2000).toISOString(),
  }
}

function routes(
  storageRef: string,
  fileType: string | null,
  record?: (input: unknown) => Promise<{ status: number; body: unknown }>,
  selectedProfileId?: string,
) {
  return createShellRoutes({
    session: { audience: 'kids', getSession: async () => user },
    media: { requireUploadSession: async () => user },
    members: {
      resolveAttachment: async () => ({
        status: 200,
        body: {
          label: 'Arquivo',
          storageRef,
          fileType,
          sizeBytes: null,
          readReceipt: readReceipt(selectedProfileId),
        },
      }),
      recordMaterialDownload: record ?? (async () => ({ status: 200, body: { required: true } })),
      resolveEbook: async () => ({
        status: 200,
        body: { storageRef, title: null, readReceipt: readReceipt(selectedProfileId) },
      }),
    },
  } as never)
}

const request = new Request('https://community.test/api/members/courses/c/aulas/a/anexos/x')
const attachmentParams = {
  params: Promise.resolve({ slug: 'curso', lessonId: 'aula', attachmentId: 'anexo' }),
}
const ebookParams = {
  params: Promise.resolve({ slug: 'curso', lessonId: 'aula', blockId: 'livro' }),
}

describe('download protegido de materiais', () => {
  test('o material do perfil histórico usa o sujeito selecionado sem trocar a conta autenticada', async () => {
    const profileId = '22222222-2222-4222-8222-222222222222',
      download = routes(
        'https://files.example/arquivo.zip',
        null,
        undefined,
        profileId,
      ).attachmentDownload,
      selected = (id: string) =>
        new Request(request.url, {
          headers: {
            'x-learning-profile-id': id,
            'x-sz-session': user.regularSessionId,
          },
        })
    const allowed = await download.GET(selected(profileId), attachmentParams)
    expect(allowed.status).toBe(302)
    expect(allowed.headers.get('location')).toBe('https://files.example/arquivo.zip')
    const refused = await download.GET(
      selected('44444444-4444-4444-8444-444444444444'),
      attachmentParams,
    )
    expect(refused.status).toBe(503)
    expect(refused.headers.get('location')).toBeNull()
  })
  test('evidência só é registrada depois de preparar a entrega; falha no registro bloqueia o arquivo', async () => {
    const ids = {
      blockId: '11111111-1111-4111-8111-111111111111',
      itemId: '22222222-2222-4222-8222-222222222222',
      viewerId: user.id,
      blockRevision: 'b'.repeat(32),
    }
    const tracked = new Request(`${request.url}?${new URLSearchParams(ids)}`)
    let recorded = 0,
      receipt: unknown
    const record = async (input: unknown) => {
      receipt = input
      recorded++
      return { status: 200, body: { required: true } }
    }
    const pdf = await routes(
      'https://files.example/caderno.pdf',
      'application/pdf',
      record,
    ).attachmentDownload.GET(tracked, attachmentParams)
    expect(pdf.status).toBe(503)
    expect(recorded).toBe(0)
    const zip = await routes(
      'https://files.example/projeto.zip',
      'application/zip',
      record,
    ).attachmentDownload.GET(tracked, attachmentParams)
    expect(zip.status).toBe(302)
    expect(recorded).toBe(1)
    const body = receipt && typeof receipt === 'object' && 'actor' in receipt ? receipt.actor : null
    expect(LearningCourseDeliveryActorSchema.parse(body)).toEqual({
      kind: 'adult_account',
      accountId: user.id,
      sessionId: user.regularSessionId,
      sessionExpiresAt: user.sessionExpiresAt,
    })
    const refused = await routes(
      'https://files.example/projeto.zip',
      'application/zip',
      async () => ({
        status: 503,
        body: { error: { code: 'UNAVAILABLE', message: 'Tente de novo' } },
      }),
    ).attachmentDownload.GET(tracked, attachmentParams)
    expect(refused.status).toBe(503)
    expect(refused.headers.get('location')).toBeNull()
  })
  // Revisão da A4: o registro é S2S (sem os cabeçalhos da sessão). O BFF leva o app e os vínculos do
  // token que ele verificou, para o Members decidir onde o curso vale (a trilha do Escola, o canônico
  // da Jornada no Família). O 403 do Members segue cancelando o arquivo.
  test('o registro leva o app e os vínculos da sessão verificada; a recusa ainda bloqueia o arquivo', async () => {
    const link = { i: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', k: 'escola', r: 'professor' }
    const ids = {
      blockId: '11111111-1111-4111-8111-111111111111',
      itemId: '22222222-2222-4222-8222-222222222222',
      viewerId: user.id,
      blockRevision: 'b'.repeat(32),
    }
    const tracked = new Request(`${request.url}?${new URLSearchParams(ids)}`)
    const viewer = (extra: Record<string, unknown>) => ({ ...user, ...extra })
    const call = (
      who: Record<string, unknown>,
      record: (input: unknown) => Promise<{ status: number; body: unknown }>,
    ) =>
      createShellRoutes({
        session: { audience: 'adult', getSession: async () => who },
        media: { requireUploadSession: async () => who },
        members: {
          resolveAttachment: async () => ({
            status: 200,
            body: {
              label: 'Arquivo',
              storageRef: 'https://files.example/projeto.zip',
              fileType: 'application/zip',
              sizeBytes: null,
              readReceipt: readReceipt(),
            },
          }),
          recordMaterialDownload: record,
        },
      } as never).attachmentDownload.GET(tracked, attachmentParams)
    const sent: unknown[] = []
    const ok = await call(viewer({ app: 'escola', institutions: [link] }), async (input) => {
      sent.push(input)
      return { status: 200, body: { required: true } }
    })
    expect(ok.status).toBe(302)
    expect(sent).toHaveLength(1)
    expect((sent[0] as { session?: unknown }).session).toEqual({
      app: 'escola',
      institutions: [link],
    })
    // Sessão sem app (o desktop de marketing): nada de sessão inventada, vale a régua de antes.
    const old: unknown[] = []
    await call(viewer({}), async (input) => {
      old.push(input)
      return { status: 200, body: { required: true } }
    })
    expect(old).toHaveLength(1)
    expect('session' in (old[0] as object)).toBe(false)
    const refused = await call(viewer({ app: 'familia', institutions: [] }), async () => ({
      status: 403,
      body: { error: { code: 'FORBIDDEN', message: 'Sem acesso.' } },
    }))
    expect(refused.status).toBe(403)
    expect(refused.headers.get('location')).toBeNull()
  })

  test('PDF externo não contorna a marca d’água pelo redirect do anexo', async () => {
    const res = await routes(
      'https://files.example/caderno.pdf?token=abc',
      null,
    ).attachmentDownload.GET(request, attachmentParams)
    expect(res.status).toBe(503)
    expect(res.headers.get('location')).toBeNull()
    await expect(res.json()).resolves.toMatchObject({ error: { code: 'WATERMARK_UNAVAILABLE' } })
  })

  test('arquivo externo sem marcação, como ZIP, continua baixável', async () => {
    const res = await routes(
      'https://files.example/projeto.zip',
      'application/zip',
    ).attachmentDownload.GET(request, attachmentParams)
    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toBe('https://files.example/projeto.zip')
  })

  test('livro 3D externo é bloqueado porque não recebe a marca do comprador', async () => {
    const res = await routes(
      'https://files.example/livro.pdf',
      'application/pdf',
    ).ebookDownload.GET(request, ebookParams)
    expect(res.status).toBe(503)
    expect(res.headers.get('location')).toBeNull()
  })
})
