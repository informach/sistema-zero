import { describe, expect, mock, test } from 'bun:test'
import sharp from 'sharp'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

// O desenho como resposta na aula (Explorador, 11/12/2026): o BFF refaz o PNG, guarda no bucket
// privado (aqui, um dublê que anota), grava a chave no Members e devolve um link curto.

// `server-only` lança fora do React Server — neutraliza para testar as rotas.
mock.module('server-only', () => ({}))
const { createLessonDrawingRoutes, createParentLessonDrawingsRoutes } = await import(
  '../src/routes/lesson-drawing'
)

const child: SessionUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: '',
  firstName: 'Aluno',
  lastName: '',
  role: 'customer',
  status: 'active',
  activeProfile: { accountId: '22222222-2222-4222-8222-222222222222' },
}
const lessonId = '33333333-3333-4333-8333-333333333333'
const objectId = '55555555-5555-4555-8555-555555555555'
const context = { params: Promise.resolve({ lessonId }) }
const folder = `creations/${child.id}/aula-desenhos/${lessonId}/`
const newKey = `${folder}${objectId}.png`
const oldKey = `${folder}66666666-6666-4666-8666-666666666666.png`

/** Um PNG do tamanho do quadro com um risco, saído do sharp de verdade. */
async function quadro(width = 640, height = 400) {
  const risco = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#fff"/><path d="M20 20 L300 200" stroke="#ff2121" stroke-width="8"/></svg>`,
  )
  return new Uint8Array(await sharp(risco).png().toBuffer())
}

function storage() {
  const log: string[] = []
  return {
    log,
    store: {
      async put(key: string, body: Uint8Array) {
        log.push(`put ${key} ${body.length > 0}`)
      },
      async remove(key: string) {
        log.push(`remove ${key}`)
      },
      async link(key: string) {
        return `https://r2.example/${key}?assinado=1`
      },
    },
  }
}

function routes(
  reply: (path: string, opts: CallOpts) => GatewayResponse = (_path, opts) => ({
    status: 200,
    body: {
      drawing: {
        ...(opts.body as Record<string, unknown>),
        updatedAt: '2026-12-11T12:00:00.000Z',
      },
      replacedKey: oldKey,
    },
  }),
  current: SessionUser | null = child,
) {
  const calls: Array<{ path: string; opts: CallOpts }> = []
  const { log, store } = storage()
  const built = createLessonDrawingRoutes({
    session: { getSession: async () => current },
    gateway: {
      gatewayFetch: async (path, opts) => {
        calls.push({ path, opts })
        return reply(path, opts)
      },
    },
    storage: store,
    newId: () => objectId,
  })
  return { routes: built, calls, log }
}

const put = (
  body: Uint8Array<ArrayBuffer> | string,
  options: { viewer?: string | null; type?: string; length?: string } = {},
) => {
  const headers: Record<string, string> = { 'content-type': options.type ?? 'image/png' }
  const viewer = options.viewer === undefined ? child.id : options.viewer
  if (viewer) headers['x-sz-viewer'] = viewer
  if (options.length) headers['content-length'] = options.length
  return new Request('https://kids.test/api', { method: 'PUT', headers, body })
}
const get = (viewer: string | null = child.id) =>
  new Request('https://kids.test/api', { headers: viewer ? { 'x-sz-viewer': viewer } : {} })

describe('o BFF da aula: guardar e ler o desenho', () => {
  test('refaz o PNG, guarda na pasta do perfil, grava a chave e apaga o anterior', async () => {
    const { routes: bff, calls, log } = routes()
    const response = await bff.learningDrawing.PUT(put(await quadro()), context)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const body = await response.json()
    expect(body).toEqual({
      lessonId,
      drawing: {
        kind: 'reflexao',
        url: `https://r2.example/${newKey}?assinado=1`,
        width: 640,
        height: 400,
        updatedAt: '2026-12-11T12:00:00.000Z',
      },
    })
    expect(JSON.stringify(body)).not.toContain('"key"')
    expect(log).toEqual([`put ${newKey} true`, `remove ${oldKey}`])
    expect(calls).toHaveLength(1)
    expect(calls[0]?.path).toBe(`/members/lessons/${lessonId}/learner-drawing`)
    expect(calls[0]?.opts.method).toBe('PUT')
    const enviado = calls[0]?.opts.body as Record<string, unknown>
    expect(enviado).toMatchObject({ kind: 'reflexao', key: newKey, width: 640, height: 400 })
    expect(enviado.bytes).toBeGreaterThan(0)
    expect(enviado.bytes).toBeLessThanOrEqual(256 * 1024)
  })

  test('o quadro maior que o tamanho guardado é reduzido para caber em 640 × 400', async () => {
    const { routes: bff, calls } = routes()
    const response = await bff.learningDrawing.PUT(put(await quadro(1280, 800)), context)
    expect(response.status).toBe(200)
    expect(calls[0]?.opts.body).toMatchObject({ width: 640, height: 400 })
  })

  test('tamanho, tipo e conteúdo fora não chegam ao bucket nem ao Members', async () => {
    const { routes: bff, calls, log } = routes()
    const grande = new Uint8Array(512 * 1024 + 1)
    grande.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    expect((await bff.learningDrawing.PUT(put(grande), context)).status).toBe(413)
    expect(
      (await bff.learningDrawing.PUT(put(await quadro(), { length: String(600 * 1024) }), context))
        .status,
    ).toBe(413)
    expect(
      (await bff.learningDrawing.PUT(put('{"a":1}', { type: 'application/json' }), context)).status,
    ).toBe(415)
    const texto = await bff.learningDrawing.PUT(put('não é um png'), context)
    expect(texto.status).toBe(400)
    expect((await texto.json()).error.code).toBe('INVALID_DRAWING')
    expect((await bff.learningDrawing.PUT(put(await quadro(2000, 400)), context)).status).toBe(400)
    const jpeg = new Uint8Array(
      await sharp({ create: { width: 4, height: 4, channels: 3, background: '#fff' } })
        .jpeg()
        .toBuffer(),
    )
    expect((await bff.learningDrawing.PUT(put(jpeg), context)).status).toBe(400)
    expect(
      (
        await bff.learningDrawing.PUT(put(await quadro()), {
          params: Promise.resolve({ lessonId: 'nao-e-uuid' }),
        })
      ).status,
    ).toBe(400)
    expect(calls).toEqual([])
    expect(log).toEqual([])
  })

  test('sem sessão, outro perfil e suporte só leitura não gravam', async () => {
    const semSessao = routes(undefined, null)
    expect((await semSessao.routes.learningDrawing.PUT(put(await quadro()), context)).status).toBe(
      401,
    )
    expect((await semSessao.routes.learningDrawing.GET(get(), context)).status).toBe(401)
    const { routes: bff, calls, log } = routes()
    expect(
      (await bff.learningDrawing.PUT(put(await quadro(), { viewer: 'outro' }), context)).status,
    ).toBe(409)
    expect((await bff.learningDrawing.GET(get(null), context)).status).toBe(409)
    const suporte = routes(undefined, { ...child, act: { sub: child.id, mode: 'readonly' } })
    expect((await suporte.routes.learningDrawing.PUT(put(await quadro()), context)).status).toBe(
      403,
    )
    expect([...calls, ...suporte.calls, ...semSessao.calls]).toEqual([])
    expect([...log, ...suporte.log]).toEqual([])
  })

  test('o Members recusou ou respondeu fora do contrato: o arquivo novo é apagado', async () => {
    const recusa = routes(() => ({ status: 403, body: { error: { code: 'FORBIDDEN' } } }))
    expect((await recusa.routes.learningDrawing.PUT(put(await quadro()), context)).status).toBe(403)
    expect(recusa.log).toEqual([`put ${newKey} true`, `remove ${newKey}`])
    const torta = routes(() => ({ status: 200, body: { ok: true } }))
    expect((await torta.routes.learningDrawing.PUT(put(await quadro()), context)).status).toBe(502)
    expect(torta.log).toEqual([`put ${newKey} true`, `remove ${newKey}`])
  })

  test('ler: sem desenho, com desenho (link curto) e de outra aula', async () => {
    const vazio = routes(() => ({ status: 200, body: { lessonId, drawing: null } }))
    const semDesenho = await vazio.routes.learningDrawing.GET(get(), context)
    expect(await semDesenho.json()).toEqual({ lessonId, drawing: null })
    expect(vazio.calls[0]?.path).toBe(`/members/lessons/${lessonId}/learner-drawing?kind=reflexao`)
    const stored = {
      kind: 'reflexao',
      key: newKey,
      width: 640,
      height: 400,
      bytes: 900,
      updatedAt: '2026-12-11T12:00:00.000Z',
    }
    const cheio = routes(() => ({ status: 200, body: { lessonId, drawing: stored } }))
    const lido = await cheio.routes.learningDrawing.GET(get(), context)
    expect(await lido.json()).toEqual({
      lessonId,
      drawing: {
        kind: 'reflexao',
        url: `https://r2.example/${newKey}?assinado=1`,
        width: 640,
        height: 400,
        updatedAt: '2026-12-11T12:00:00.000Z',
      },
    })
    const outra = routes(() => ({
      status: 200,
      body: { lessonId: child.id, drawing: null },
    }))
    expect((await outra.routes.learningDrawing.GET(get(), context)).status).toBe(502)
  })
})

describe('o BFF do acompanhamento: os desenhos recentes da criança', () => {
  const profileId = '10000000-0000-4000-8000-000000000001',
    sid = '10000000-0000-4000-8000-000000000002'
  const parent: SessionUser = {
    id: sid,
    email: 'parent@example.invalid',
    firstName: 'Pessoa',
    lastName: 'Teste',
    role: 'customer',
    status: 'active',
    regularSessionId: sid,
  }
  const key = `creations/${profileId}/aula-desenhos/${lessonId}/${objectId}.png`
  const drawing = {
    lessonId,
    lessonTitle: 'O gato e a estrela',
    courseTitle: 'Explorador de Jogos',
    kind: 'reflexao',
    width: 640,
    height: 400,
    updatedAt: '2026-12-11T12:00:00.000Z',
  }
  const req = () =>
    new Request(`http://familia.test/api/familia/children/${profileId}/lesson-drawings`, {
      headers: { 'x-sz-session': sid },
    })
  const params = { params: Promise.resolve({ id: profileId }) }
  const link = { link: async (value: string) => `https://r2.example/${value}?assinado=1` }

  test('a sessão do responsável lê com o link no lugar da chave', async () => {
    const calls: string[] = []
    const bff = createParentLessonDrawingsRoutes(
      { getSession: async () => parent },
      async (path) => {
        calls.push(path)
        return { status: 200, body: { profileId, drawings: [{ ...drawing, key }] } }
      },
      link,
    )
    const response = await bff.GET(req(), params)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      profileId,
      drawings: [{ ...drawing, url: `https://r2.example/${key}?assinado=1` }],
    })
    expect(calls).toEqual([`/members/parents/children/${profileId}/lesson-drawings`])
  })

  test('outro perfil, campo a mais ou sem link: indisponível; a criança não vira responsável', async () => {
    for (const [body, store] of [
      [{ profileId: sid, drawings: [] }, link],
      [{ profileId, drawings: [{ ...drawing, key, accountId: sid }] }, link],
      [
        { profileId, drawings: [{ ...drawing, key }] },
        {
          link: async () => {
            throw new Error('sem R2')
          },
        },
      ],
    ] as const) {
      const torta = createParentLessonDrawingsRoutes(
        { getSession: async () => parent },
        async () => ({ status: 200, body }),
        store,
      )
      expect((await torta.GET(req(), params)).status).toBe(503)
    }
    let calls = 0
    const crianca = createParentLessonDrawingsRoutes(
      { getSession: async () => ({ ...parent, activeProfile: { accountId: sid } }) },
      async () => {
        calls++
        return { status: 200, body: { profileId, drawings: [] } }
      },
      link,
    )
    expect((await crianca.GET(req(), params)).status).toBe(403)
    expect(calls).toBe(0)
  })
})
