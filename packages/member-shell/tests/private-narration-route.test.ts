import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { pensaBoardNode } from '@sistemazero/core/pensa'
import type { Env } from '../src/lib/env'
import { PENSA_DATE, PENSA_USER, pensaNarrationMembers } from './pensa-fixtures'

mock.module('server-only', () => ({}))
const env = await import('../src/lib/env')
const r2 = await import('../src/server/r2')
const { createPrivateNarrationRoutes } = await import('../src/routes/private-narration')
const restorers: Array<() => void> = []
afterEach(() => {
  for (const restore of restorers.splice(0)) restore()
})

function setup(origin: 'pensa_message' | 'pensa_board' = 'pensa_message') {
  const user = { ...PENSA_USER, role: 'staff' }
  const ref =
    origin === 'pensa_board'
      ? {
          origin,
          boardId: randomUUID(),
          nodeId: randomUUID(),
          revision: 1,
        }
      : {
          origin: 'pensa_message',
          projectId: randomUUID(),
          messageId: randomUUID(),
          messageRevision: 1,
        }
  let source = 'Confira o gato. Contato: crianca@example.com'
  let boardRevision = 1
  const cached = new Set<string>()
  const ledger = mock(async (_actor: unknown, input: { type: string; id: string }) => {
    if (input.type === 'commit') cached.add(input.id)
    return {
      status: 200,
      body: {
        status:
          input.type === 'claim' && !cached.has(input.id)
            ? ('generate' as const)
            : ('ready' as const),
        key: 'private/this-lease.mp3',
      },
    }
  })
  const members = {
    ...pensaNarrationMembers(),
    privateNarration: ledger,
    async pensaBoardRequest(path: string) {
      if (ref.origin !== 'pensa_board' || path !== `/${ref.boardId}` || !source)
        return { status: 404, body: null }
      return {
        status: 200,
        body: {
          id: ref.boardId,
          revision: boardRevision,
          updatedAt: PENSA_DATE,
          document: {
            version: 1,
            title: 'História de teste',
            nodes: [{ ...pensaBoardNode('text', 20, 20), id: ref.nodeId, text: source }],
            links: [],
          },
        },
      }
    },
  }
  const fetchMock = spyOn(globalThis, 'fetch').mockResolvedValue(new Response(new Uint8Array(200)))
  const config = spyOn(env, 'getEnv').mockReturnValue({
    ELEVENLABS_API_KEY: 'fake-test-key',
  } as Env)
  const put = spyOn(r2, 'r2PutObjectUgc').mockResolvedValue(undefined)
  const remove = spyOn(r2, 'r2DeleteObjectUgc').mockResolvedValue(undefined)
  const sign = spyOn(r2, 'r2PresignGetUgc').mockResolvedValue('https://private.invalid/short-lived')
  restorers.push(() => {
    fetchMock.mockRestore()
    config.mockRestore()
    put.mockRestore()
    remove.mockRestore()
    sign.mockRestore()
  })
  const route = createPrivateNarrationRoutes({
    members,
    session: { getSession: async () => user },
    ...(origin === 'pensa_message' ? { resolveSource: async () => source || null } : {}),
  }).privateNarration
  const request = (viewer = user.id, revision = 1) =>
    new Request('https://kids.test/api/voice/narrate', {
      method: 'POST',
      headers: { 'x-sz-viewer': viewer },
      body: JSON.stringify(ref.origin === 'pensa_board' ? { ...ref, revision } : ref),
    })
  return {
    route,
    request,
    ledger,
    fetchMock,
    remove,
    sign,
    changeSource: () => {
      source = ''
    },
    setSource: (next: string) => {
      source = next
    },
    editBoard: () => ++boardRevision,
  }
}

test('a síntese não envia dados pessoais de guias ou mensagens antigas à ElevenLabs', async () => {
  const f = setup()
  const response = await f.route.POST(f.request())
  expect(response.status).toBe(200)
  const payload = JSON.parse(String(f.fetchMock.mock.calls[0]?.[1]?.body))
  expect(payload.text).not.toContain('crianca@example.com')
  expect(f.ledger.mock.calls.map((call) => call[1].type)).toEqual(['claim', 'commit'])
})

test('trocar o perfil impede síntese antes de reservar caracteres', async () => {
  const f = setup()
  expect((await f.route.POST(f.request(randomUUID()))).status).toBe(403)
  expect(f.ledger).not.toHaveBeenCalled()
  expect(f.fetchMock).not.toHaveBeenCalled()
})

test('uma origem removida durante a síntese não recebe URL e limpa o arquivo da tentativa', async () => {
  const f = setup()
  f.fetchMock.mockImplementation(
    Object.assign(
      async () => {
        f.changeSource()
        return new Response(new Uint8Array(200))
      },
      { preconnect: globalThis.fetch.preconnect },
    ),
  )
  expect((await f.route.POST(f.request())).status).toBe(503)
  expect(f.sign).not.toHaveBeenCalled()
  expect(f.remove).toHaveBeenCalledWith('private/this-lease.mp3')
})

test('a falha da síntese vai ao log pela origem e pelo nome, sem a fala (M1)', async () => {
  const f = setup()
  const error = spyOn(console, 'error').mockImplementation(() => undefined)
  restorers.push(() => error.mockRestore())
  f.fetchMock.mockResolvedValue(new Response('corpo do provedor', { status: 500 }))
  f.remove.mockRejectedValue(new TypeError('R2 fora'))
  expect((await f.route.POST(f.request())).status).toBe(503)
  const logged = JSON.stringify(error.mock.calls)
  expect(logged).toContain('[pensa] voz privada falhou')
  expect(logged).toContain('"origin":"pensa_message"')
  expect(logged).toContain('"reason":"VOICE_PROVIDER_FAILED"')
  // Apagar o áudio que sobrou também não falha calado.
  expect(logged).toContain('áudio não apagado')
  expect(logged).not.toContain('Confira o gato')
  expect(logged).not.toContain('corpo do provedor')
})

test('a fala do Pensa passa pela régua do Pensa: placar não vira telefone', async () => {
  const f = setup()
  f.setSource('O placar vai até 9999 9999 pontos.')
  expect((await f.route.POST(f.request())).status).toBe(200)
  const payload = JSON.parse(String(f.fetchMock.mock.calls[0]?.[1]?.body))
  expect(payload.text).toContain('9999 9999')
})

test('o quadro gera uma vez, mesmo após outra edição, e gera de novo se o texto narrado mudar', async () => {
  const f = setup('pensa_board')
  f.setSource('O sapo encontra um peixe.')
  f.fetchMock.mockImplementationOnce(
    Object.assign(
      async () => {
        f.editBoard()
        return new Response(new Uint8Array(200))
      },
      { preconnect: globalThis.fetch.preconnect },
    ),
  )
  expect((await f.route.POST(f.request())).status).toBe(200)
  expect((await f.route.POST(f.request())).status).toBe(404)
  expect((await f.route.POST(f.request(undefined, 2))).status).toBe(200)
  expect(f.fetchMock).toHaveBeenCalledTimes(1)
  f.setSource('O sapo encontra uma tartaruga.')
  f.editBoard()
  f.fetchMock.mockResolvedValueOnce(new Response(new Uint8Array(200)))
  expect((await f.route.POST(f.request(undefined, 3))).status).toBe(200)
  expect(f.fetchMock).toHaveBeenCalledTimes(2)
  expect(f.sign).toHaveBeenCalledTimes(3)
})

test('uma falha ao assinar a URL não descarta a síntese já guardada', async () => {
  const f = setup('pensa_board')
  f.setSource('O sapo encontra um peixe.')
  f.sign.mockRejectedValueOnce(new Error('SIGN_UNAVAILABLE'))
  expect((await f.route.POST(f.request())).status).toBe(503)
  expect((await f.route.POST(f.request())).status).toBe(200)
  expect(f.fetchMock).toHaveBeenCalledTimes(1)
  expect(f.remove).not.toHaveBeenCalled()
})

test('um cartão com contato fica na voz do aparelho e não reserva créditos', async () => {
  const f = setup('pensa_board')
  expect((await f.route.POST(f.request())).status).toBe(422)
  expect(f.ledger).not.toHaveBeenCalled()
  expect(f.fetchMock).not.toHaveBeenCalled()
})
