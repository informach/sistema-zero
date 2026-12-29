import { describe, expect, mock, test } from 'bun:test'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

// Criações na área do responsável (16/12/2026): o BFF do Família lista, baixa e manda arquivos; o
// BFF do Kids entrega os arquivos que esperam a criança. O bucket é um dublê que anota.

mock.module('server-only', () => ({}))
const { createParentCreationsRoutes, createCreationDropsRoutes, guardianCreationFileLooksRight } =
  await import('../src/routes/guardian-creations')
const { createGuardianInbox } = await import('../src/lib/guardian-creation-inbox')
const { newDrawingSizeFromGamification, pintaPaperSizeFromGamification } = await import(
  '../src/lib/pinta-paper-size'
)

const profileId = '10000000-0000-4000-8000-000000000001'
const sid = '10000000-0000-4000-8000-000000000002'
const dropId = '10000000-0000-4000-8000-000000000003'
const parent: SessionUser = {
  id: sid,
  email: 'parent@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  regularSessionId: sid,
}
const session = { getSession: async () => parent }
const dropKey = `creations/${profileId}/envios-do-responsavel/pinta/${dropId}`

function storage() {
  const log: string[] = []
  return {
    log,
    store: {
      async put(key: string, body: Uint8Array) {
        log.push(`put ${key} ${body.length}`)
      },
      async remove(key: string) {
        log.push(`remove ${key}`)
      },
      async link(key: string, type: string) {
        return `https://r2.example/${key}?tipo=${encodeURIComponent(type)}`
      },
    },
  }
}

const req = (path: string, init: RequestInit = {}) =>
  new Request(`http://familia.test/api/familia/children/${profileId}${path}`, {
    ...init,
    headers: { 'x-sz-session': sid, 'sec-fetch-site': 'same-origin', ...(init.headers ?? {}) },
  })
const params = <T extends object>(value: T) => ({
  params: Promise.resolve({ id: profileId, ...value }),
})

describe('o responsável: lista, baixa, manda e cancela', () => {
  test('a lista passa pelo contrato e a baixa troca a chave por um link curto', async () => {
    const calls: string[] = []
    const { store } = storage()
    const routes = createParentCreationsRoutes(
      session,
      async (path) => {
        calls.push(path)
        if (path.endsWith('/download'))
          return {
            status: 200,
            body: {
              profileId,
              tool: 'pinta',
              id: 'gato',
              name: 'gato',
              kind: 'vector',
              formatVersion: 1,
              bytes: 10,
              key: `creations/${profileId}/pinta/gato/1.json.gz`,
            },
          }
        return { status: 200, body: { profileId, tool: 'pinta', items: [] } }
      },
      store,
    )
    const list = await routes.list.GET(req('/creations/pinta'), params({ tool: 'pinta' }))
    expect(list.status).toBe(200)
    expect(await list.json()).toEqual({ profileId, tool: 'pinta', items: [] })
    const download = await routes.download.GET(
      req('/creations/pinta/gato/download'),
      params({ tool: 'pinta', creationId: 'gato' }),
    )
    const body = (await download.json()) as Record<string, unknown>
    expect(body.url).toBe(
      `https://r2.example/creations/${profileId}/pinta/gato/1.json.gz?tipo=application%2Fgzip`,
    )
    expect(body.encoding).toBe('gzip')
    expect('key' in body).toBe(false)
    expect(calls).toEqual([
      `/members/parents/children/${profileId}/creations/pinta`,
      `/members/parents/children/${profileId}/creations/pinta/gato/download`,
    ])
    // Ferramenta fora das duas: nem vai à rede.
    expect(
      (await routes.list.GET(req('/creations/studio'), params({ tool: 'studio' }))).status,
    ).toBe(400)
    expect(calls).toHaveLength(2)
  })

  test('o envio confere, guarda na pasta do perfil e registra; recusado, o arquivo sai', async () => {
    const { log, store } = storage()
    const calls: Array<{ path: string; opts: CallOpts }> = []
    let refuse = false
    const routes = createParentCreationsRoutes(
      session,
      async (path, opts): Promise<GatewayResponse> => {
        calls.push({ path, opts })
        if (opts.method === 'POST')
          return refuse
            ? { status: 409, body: { error: { code: 'GUARDIAN_CREATION_DROPS_FULL' } } }
            : {
                status: 200,
                body: {
                  id: dropId,
                  tool: 'pinta',
                  fileName: 'gato.pinta.json',
                  sizeBytes: 9,
                  createdAt: '2026-12-16T12:00:00.000Z',
                },
              }
        return { status: 200, body: { profileId, tool: 'pinta', drops: [], remaining: 10 } }
      },
      store,
      () => dropId,
    )
    const send = (name: string, body: string) =>
      routes.drops.POST(
        req('/creations/pinta/drops', {
          method: 'POST',
          body,
          headers: { 'x-sz-file-name': encodeURIComponent(name) },
        }),
        params({ tool: 'pinta' }),
      )
    const ok = await send('gato.pinta.json', ' {"a":1}')
    expect(ok.status).toBe(200)
    expect(log).toEqual([`put ${dropKey} 8`])
    expect(calls.at(-1)?.opts.body).toEqual({
      id: dropId,
      key: dropKey,
      fileName: 'gato.pinta.json',
      sizeBytes: 8,
    })
    // Nome de outra ferramenta ou conteúdo que não parece JSON: 415 sem rede.
    const before = calls.length
    expect((await send('foto.png', '{}')).status).toBe(415)
    expect((await send('gato.json', 'olá')).status).toBe(415)
    expect(calls).toHaveLength(before)
    // O Members recusou: o arquivo guardado é apagado.
    refuse = true
    expect((await send('gato.pinta.json', '{}')).status).toBe(409)
    expect(log.at(-1)).toBe(`remove ${dropKey}`)
  })

  test('perder a resposta após o registro não apaga o arquivo pendente', async () => {
    const { log, store } = storage()
    const drop = {
      id: dropId,
      tool: 'pinta',
      fileName: 'a.json',
      sizeBytes: 2,
      createdAt: '2026-12-16T12:00:00.000Z',
    }
    let registered = false
    const routes = createParentCreationsRoutes(
      session,
      async (_, opts) => {
        if (opts.method === 'POST') {
          registered = true
          throw new Error('resposta perdida')
        }
        return {
          status: 200,
          body: { profileId, tool: 'pinta', drops: registered ? [drop] : [], remaining: 9 },
        }
      },
      store,
      () => dropId,
    )
    const result = await routes.drops.POST(
      req('/creations/pinta/drops', {
        method: 'POST',
        body: '{}',
        headers: { 'x-sz-file-name': 'a.json' },
      }),
      params({ tool: 'pinta' }),
    )
    expect(log).toEqual([`put ${dropKey} 2`])
    expect(result.status).toBe(200)
    expect(await result.json()).toEqual(drop)
  })

  test('uma chave divergente não apaga um envio da outra ferramenta', async () => {
    const { log, store } = storage()
    const routes = createParentCreationsRoutes(
      session,
      async () => ({ status: 200, body: { id: dropId, canceled: true, key: dropKey } }),
      store,
    )
    const result = await routes.drop.DELETE(
      req(`/creations/molda/drops/${dropId}`, { method: 'DELETE' }),
      params({ tool: 'molda', dropId }),
    )
    expect(log).toEqual([])
    expect(result.ok).toBe(false)
  })

  test('outra origem não manda; cancelar apaga o arquivo', async () => {
    const { log, store } = storage()
    const routes = createParentCreationsRoutes(
      session,
      async () => ({ status: 200, body: { id: dropId, canceled: true, key: dropKey } }),
      store,
    )
    const crossSite = await routes.drops.POST(
      req('/creations/pinta/drops', {
        method: 'POST',
        body: '{}',
        headers: { 'sec-fetch-site': 'cross-site', 'x-sz-file-name': 'a.json' },
      }),
      params({ tool: 'pinta' }),
    )
    expect(crossSite.status).toBe(403)
    const canceled = await routes.drop.DELETE(
      req(`/creations/pinta/drops/${dropId}`, { method: 'DELETE' }),
      params({ tool: 'pinta', dropId }),
    )
    expect(canceled.status).toBe(200)
    expect(await canceled.json()).toEqual({ id: dropId, canceled: true })
    expect(log).toEqual([`remove ${dropKey}`])
  })

  test('o começo do arquivo confere com o nome', () => {
    const bytes = (text: string) => new TextEncoder().encode(text)
    expect(guardianCreationFileLooksRight('a.json', bytes('﻿ {"x":1}'))).toBe(true)
    expect(guardianCreationFileLooksRight('a.zip', new Uint8Array([0x50, 0x4b, 3, 4]))).toBe(true)
    expect(guardianCreationFileLooksRight('a.zip', bytes('{}'))).toBe(false)
    expect(guardianCreationFileLooksRight('a.json', bytes('[1]'))).toBe(false)
  })
})

describe('a criança: recebe os arquivos e confirma', () => {
  const child: SessionUser = {
    id: profileId,
    email: '',
    firstName: 'Aluno',
    lastName: '',
    role: 'customer',
    status: 'active',
    activeProfile: { accountId: sid },
  }
  const kids = (path: string, init: RequestInit = {}) =>
    new Request(`http://kids.test${path}`, {
      ...init,
      headers: { 'x-sz-viewer': profileId, ...(init.headers ?? {}) },
    })

  test('um envio de outro perfil não gera link nem exclusão', async () => {
    const { log, store } = storage()
    const key = dropKey.replace(profileId, sid)
    const routes = createCreationDropsRoutes({
      session: { getSession: async () => child },
      storage: store,
      gateway: {
        gatewayFetch: async (path) => ({
          status: 200,
          body: path.endsWith('/ack')
            ? { id: dropId, imported: true, key }
            : {
                tool: 'pinta',
                drops: [
                  {
                    id: dropId,
                    tool: 'pinta',
                    fileName: 'gato.pinta.json',
                    sizeBytes: 9,
                    createdAt: '2026-12-16T12:00:00.000Z',
                    key,
                  },
                ],
              },
        }),
      },
    })
    const list = await routes.list.GET(kids('/api/criacoes/envios?tool=pinta'))
    const ack = await routes.ack.POST(
      kids(`/api/criacoes/envios/${dropId}/ack`, { method: 'POST' }),
      { params: Promise.resolve({ dropId }) },
    )
    expect(list.status).toBe(502)
    expect(ack.status).toBe(502)
    expect(log).toEqual([])
  })

  test('a lista troca as chaves por links; a confirmação apaga o arquivo', async () => {
    const { log, store } = storage()
    const routes = createCreationDropsRoutes({
      session: { getSession: async () => child },
      gateway: {
        gatewayFetch: async (path) =>
          path.endsWith('/ack')
            ? { status: 200, body: { id: dropId, imported: true, key: dropKey } }
            : {
                status: 200,
                body: {
                  tool: 'pinta',
                  drops: [
                    {
                      id: dropId,
                      tool: 'pinta',
                      fileName: 'gato.pinta.json',
                      sizeBytes: 9,
                      createdAt: '2026-12-16T12:00:00.000Z',
                      key: dropKey,
                    },
                  ],
                },
              },
      },
      storage: store,
    })
    const list = await routes.list.GET(kids('/api/criacoes/envios?tool=pinta'))
    expect(list.status).toBe(200)
    const body = (await list.json()) as { drops: Array<Record<string, unknown>> }
    expect(body.drops[0]).toEqual({
      id: dropId,
      fileName: 'gato.pinta.json',
      sizeBytes: 9,
      createdAt: '2026-12-16T12:00:00.000Z',
      url: `https://r2.example/${dropKey}?tipo=application%2Foctet-stream`,
    })
    const ack = await routes.ack.POST(
      kids(`/api/criacoes/envios/${dropId}/ack`, { method: 'POST' }),
      { params: Promise.resolve({ dropId }) },
    )
    expect(ack.status).toBe(200)
    expect(log).toEqual([`remove ${dropKey}`])
    // Outro perfil na página: 409 sem rede.
    const trocado = await routes.list.GET(
      new Request('http://kids.test/api/criacoes/envios?tool=pinta', {
        headers: { 'x-sz-viewer': sid },
      }),
    )
    expect(trocado.status).toBe(409)
    expect((await routes.list.GET(kids('/api/criacoes/envios?tool=studio'))).status).toBe(400)
  })

  test('createGuardianInbox baixa os arquivos e confirma pelo BFF', async () => {
    const calls: string[] = []
    const inbox = createGuardianInbox('pinta', {
      viewerId: profileId,
      fetcher: (async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push(`${init?.method ?? 'GET'} ${String(input)}`)
        if (String(input).endsWith('/ack')) return new Response('{}', { status: 200 })
        return Response.json({
          tool: 'pinta',
          drops: [
            {
              id: dropId,
              fileName: 'gato.pinta.json',
              sizeBytes: 2,
              createdAt: '2026-12-16T12:00:00.000Z',
              url: 'https://r2.example/x',
            },
          ],
        })
      }) as never,
      download: (async () => new Response('{}', { status: 200 })) as never,
    })
    const items = await inbox.list()
    expect(items.map((item) => [item.id, item.name])).toEqual([[dropId, 'gato.pinta.json']])
    expect(await items[0]?.file.text()).toBe('{}')
    await inbox.ack(dropId)
    expect(calls).toEqual([
      'GET /api/criacoes/envios?tool=pinta',
      `POST /api/criacoes/envios/${dropId}/ack`,
    ])
    // Sem o perfil da página, nada é chamado.
    expect(await createGuardianInbox('molda', { fetcher: (() => null) as never }).list()).toEqual(
      [],
    )
  })
})

test('a folha nova do Pinta vem das chaves dos pais no /gamification/me', () => {
  expect(newDrawingSizeFromGamification({ parentControls: { pintaPaperSize: 'grande' } })).toEqual({
    width: 960,
    height: 540,
  })
  expect(newDrawingSizeFromGamification({})).toEqual({ width: 480, height: 360 })
  expect(newDrawingSizeFromGamification(null)).toEqual({ width: 480, height: 360 })
  expect(pintaPaperSizeFromGamification({ parentControls: { pintaPaperSize: 'pequena' } })).toBe(
    'pequena',
  )
})
