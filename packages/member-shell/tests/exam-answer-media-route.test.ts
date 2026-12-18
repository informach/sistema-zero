import { describe, expect, mock, test } from 'bun:test'
import sharp from 'sharp'
import type { SessionUser } from '../src/lib/types'

// O desenho e a fala da resposta explicada da prova (item c da 2ª fase da OBMEP do Inventor): só a
// criança grava e lê; o arquivo vai para um lugar fixo da pasta do perfil, por tentativa e passo.

mock.module('server-only', () => ({}))
const { createExamAnswerMediaRoutes } = await import('../src/routes/exam-answer-media')

const child: SessionUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: '',
  firstName: 'Aluno',
  lastName: '',
  role: 'customer',
  status: 'active',
  activeProfile: { accountId: '22222222-2222-4222-8222-222222222222' },
  kids: { kind: 'student', sessionId: 'sessao' } as SessionUser['kids'],
}
const attemptId = '33333333-3333-4333-8333-333333333333'
const stepId = '44444444-4444-4444-8444-444444444444'
const ctx = { params: Promise.resolve({ attemptId, stepId }) }
const pasta = `creations/${child.id}/simulado/${attemptId}/${stepId}`

async function quadro() {
  const risco = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="100%" height="100%" fill="#fff"/><path d="M20 20 L300 200" stroke="#c8246f" stroke-width="8"/></svg>',
  )
  return new Uint8Array(await sharp(risco).png().toBuffer())
}
/** O começo de um arquivo WebM (o formato é conferido pelos bytes, não pelo tipo declarado). */
const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, ...Array.from({ length: 200 }, () => 7)])

function montar(current: SessionUser | null = child) {
  const log: string[] = []
  const routes = createExamAnswerMediaRoutes({
    session: { getSession: async () => current },
    storage: {
      async put(key, body, contentType) {
        log.push(`put ${key} ${contentType} ${body.length > 0}`)
      },
      async link(key, contentType) {
        return `https://r2.example/${key}?tipo=${encodeURIComponent(contentType)}`
      },
    },
  })
  return { routes, log }
}

const pedido = (body: Uint8Array, type: string, url = 'http://kids/x', viewer = child.id) =>
  new Request(url, {
    method: 'PUT',
    headers: { 'content-type': type, 'x-sz-viewer': viewer },
    body,
  })

describe('desenho da resposta explicada', () => {
  test('refaz o PNG, guarda no lugar fixo e devolve a referência e um link curto', async () => {
    const { routes, log } = montar()
    const response = await routes.drawing.PUT(pedido(await quadro(), 'image/png'), ctx)
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.drawing).toMatchObject({ key: `${pasta}/desenho.png`, width: 640, height: 400 })
    expect(body.url).toContain('https://r2.example/')
    expect(log).toEqual([`put ${pasta}/desenho.png image/png true`])
  })

  test('recusa outro tipo, outro perfil, suporte e sessão que não é da criança', async () => {
    const { routes, log } = montar()
    expect((await routes.drawing.PUT(pedido(await quadro(), 'image/jpeg'), ctx)).status).toBe(415)
    expect(
      (await routes.drawing.PUT(pedido(await quadro(), 'image/png', undefined, 'outro'), ctx))
        .status,
    ).toBe(409)
    const suporte = montar({ ...child, act: { by: 'suporte' } } as unknown as SessionUser)
    expect(
      (await suporte.routes.drawing.PUT(pedido(await quadro(), 'image/png'), ctx)).status,
    ).toBe(403)
    const adulto = montar({ ...child, kids: undefined })
    expect((await adulto.routes.drawing.PUT(pedido(await quadro(), 'image/png'), ctx)).status).toBe(
      403,
    )
    const bad = { params: Promise.resolve({ attemptId: '../x', stepId }) }
    expect((await routes.drawing.PUT(pedido(await quadro(), 'image/png'), bad)).status).toBe(400)
    expect(log).toEqual([])
  })
})

describe('fala da resposta explicada', () => {
  test('confere o formato pelos bytes, guarda e devolve a duração declarada', async () => {
    const { routes, log } = montar()
    const response = await routes.voice.PUT(
      pedido(webm, 'application/octet-stream', 'http://kids/x?segundos=12.34'),
      ctx,
    )
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.voice).toEqual({ key: `${pasta}/fala.webm`, seconds: 12.3, bytes: webm.length })
    expect(log).toEqual([`put ${pasta}/fala.webm audio/webm true`])
  })

  test('recusa bytes que não são áudio e duração fora de 1 a 60 segundos', async () => {
    const { routes, log } = montar()
    const texto = new TextEncoder().encode('não sou áudio nenhum, só texto')
    expect(
      (await routes.voice.PUT(pedido(texto, 'audio/webm', 'http://kids/x?segundos=5'), ctx)).status,
    ).toBe(415)
    expect(
      (await routes.voice.PUT(pedido(webm, 'audio/webm', 'http://kids/x?segundos=0.2'), ctx))
        .status,
    ).toBe(400)
    expect(
      (await routes.voice.PUT(pedido(webm, 'audio/webm', 'http://kids/x?segundos=300'), ctx))
        .status,
    ).toBe(400)
    expect(log).toEqual([])
  })
})
