import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

/**
 * O bloco de Molda da aula (29/11/2026) num DOM de mentira. O Molda de verdade precisa de WebGL e
 * IndexedDB: aqui o módulo carregado sob demanda é um falso com o MESMO contrato (a semeadura
 * condicional do banco do bloco, `flush` → `{document, json}`), e o GLB é medido por um falso.
 * Roda num processo próprio (`tests/molda-block.test.ts`).
 */
GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')

type Doc = { formatVersion: 2; id: string; name: string; updatedAt: number; nodes: unknown[] }

/** Os bancos do bloco por `namespace` (o IndexedDB do Molda de mentira). */
const bancos = new Map<string, Doc>()
let props: Record<string, unknown> | null = null
let montagens = 0
let flushResult: (() => { document: unknown; json: string } | null) | null = null
let medida: number | 'too-big' | null = 1000
let medidas = 0

const sceneToJson = (doc: Doc) => structuredClone(doc)
const readSceneDocument = (raw: unknown) => {
  const value = typeof raw === 'string' ? JSON.parse(raw) : raw
  if (!value || typeof value !== 'object') return { status: 'invalid', path: '$', message: 'x' }
  const v = (value as { formatVersion?: unknown }).formatVersion
  if (v !== 2) return { status: 'unsupported', version: Number(v) }
  return { status: 'valid', document: structuredClone(value) as Doc }
}

mock.module('../../src/components/molda/molda-loader', () => ({
  loadMoldaLessonModule: async () => ({
    module: {
      MoldaLesson: (p: Record<string, unknown>) => {
        const { useEffect, useImperativeHandle, useState } = React
        const ns = p.namespace as string
        const [doc] = useState<Doc | null>(() => {
          const read = readSceneDocument(p.initialDocument)
          if (read.status !== 'valid') return null
          const seed = read.document as Doc
          const stored = bancos.get(ns)
          if (stored && stored.id === seed.id) return stored
          bancos.set(ns, seed)
          return seed
        })
        useEffect(() => {
          montagens++
          props = p
        }, [p])
        useImperativeHandle(p.handleRef as never, () => ({
          getDocument: () => bancos.get(ns) ?? doc,
          flush: async () => {
            if (flushResult) return flushResult()
            const atual = bancos.get(ns) ?? doc
            return atual ? { document: atual, json: JSON.stringify(atual) } : null
          },
        }))
        return (
          <div data-molda-fake="" data-name={doc?.name ?? ''} data-id={doc?.id ?? ''}>
            {doc ? 'Oficina' : 'Recado de autoria'}
          </div>
        )
      },
      createLessonSceneDocument: ({
        modelName,
        id,
        start,
      }: {
        modelName: string
        id: string
        start: { kind: string; templateId?: string }
      }): Doc => ({
        formatVersion: 2,
        id,
        name: modelName,
        updatedAt: 1,
        nodes: start.kind === 'template' ? [start.templateId] : [],
      }),
      readLessonSceneDraft: async (namespace: string, id: string) => {
        const doc = bancos.get(namespace)
        return doc && doc.id === id ? structuredClone(doc) : null
      },
      replaceLessonSceneDraft: async (namespace: string, doc: Doc) => {
        bancos.set(namespace, structuredClone(doc))
      },
      readSceneDocument,
      sceneToJson,
    },
  }),
}))
mock.module('../../src/lib/molda-lesson-glb', () => ({
  measureMoldaLessonGlb: async () => {
    medidas++
    return medida
  },
  exportMoldaLessonGlb: async () => ({ ok: false, reason: 'failed' }),
  moldaSceneWireToGlb: async () => null,
}))

const { LessonCopyProvider } = await import('../../src/components/lesson-copy-context')
const { LessonPlayerProvider } = await import('../../src/components/lesson-player-context')
const { MoldaBlockView } = await import('../../src/components/molda/molda-block')
const { KIDS_LESSON_COPY } = await import('../../src/lib/lesson-copy-kids')
const { MOLDA_LESSON_JSON_MAX_CHARS, moldaLessonDocumentId, moldaLessonNamespace } = await import(
  '../../src/lib/molda-lesson'
)

const BLOCO = '11111111-1111-4111-8111-111111111111'
const AULA = 'aula-1'
const PERFIL = 'perfil-1'
const NS = moldaLessonNamespace(BLOCO, PERFIL)
const ID = moldaLessonDocumentId(BLOCO)
const ROTA = `/api/members/lessons/${AULA}/blocks/${BLOCO}/molda-submission`

type Pedido = { url: string; method: string; body: unknown }
let pedidos: Pedido[] = []
let respostas: Record<string, () => Response> = {}

beforeEach(() => {
  bancos.clear()
  props = null
  montagens = 0
  flushResult = null
  medida = 1000
  medidas = 0
  pedidos = []
  respostas = {}
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    pedidos.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : undefined })
    const resposta = respostas[`${method} ${url}`]
    return resposta ? resposta() : Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
  }) as typeof fetch
})

let cleanup: (() => Promise<void>) | undefined
afterEach(async () => {
  await cleanup?.()
  cleanup = undefined
})

const conteudo = (over: Record<string, unknown> = {}) => ({
  kind: 'molda' as const,
  start: { kind: 'template' as const, templateId: 'nave' },
  modelName: 'minha-nave',
  ...over,
})

async function esperar(cond: () => boolean, ms = 3000) {
  const fim = Date.now() + ms
  while (!cond()) {
    if (Date.now() > fim) throw new Error('tempo esgotado esperando a condição')
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10))
    })
  }
}

async function montar(options: {
  content?: Record<string, unknown>
  moldaState?: Record<string, unknown> | null
  player?: Record<string, unknown>
}) {
  const refresh = mock(() => {})
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const player = {
    lessonId: AULA,
    courseSlug: 'curso',
    viewerWatermark: null,
    viewerId: PERFIL,
    refreshAfterStudio: refresh,
    ...options.player,
  }
  await act(async () => {
    root.render(
      <LessonCopyProvider value={KIDS_LESSON_COPY}>
        <LessonPlayerProvider value={player as never}>
          <MoldaBlockView
            blockId={BLOCO}
            content={(options.content ?? conteudo()) as never}
            moldaState={(options.moldaState ?? null) as never}
          />
        </LessonPlayerProvider>
      </LessonCopyProvider>,
    )
  })
  cleanup = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return { container, refresh }
}

const oficina = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-molda-fake]')

const botao = (container: HTMLElement, texto: string) =>
  [...document.querySelectorAll<HTMLButtonElement>('button')].find(
    (b) => b.textContent?.trim() === texto && container.isConnected,
  )

async function enviar(container: HTMLElement) {
  const abrir =
    botao(container, KIDS_LESSON_COPY.molda.enviar) ?? botao(container, 'Enviar de novo')
  expect(abrir === undefined).toBe(false)
  await act(async () => abrir?.click())
  const confirmar = botao(container, 'Enviar')
  expect(confirmar === undefined).toBe(false)
  await act(async () => confirmar?.click())
}

const modelo = (name: string, updatedAt = 5): Doc => ({
  formatVersion: 2,
  id: ID,
  name,
  updatedAt,
  nodes: [name],
})

test('banco vazio e nada enviado: abre o começo do professor, com a identidade do bloco', async () => {
  const { container } = await montar({})
  await esperar(() => oficina(container) !== null)
  expect(oficina(container)?.dataset.name).toBe('minha-nave')
  expect(oficina(container)?.dataset.id).toBe(ID)
  expect(props?.namespace).toBe(NS)
  expect(props?.toolAccess === undefined).toBe(true)
  expect(pedidos.length).toBe(0)
})

test('a faixa e o teto do professor chegam à oficina', async () => {
  const { container } = await montar({
    content: conteudo({ allowTools: 'basic', maxTriangles: 800 }),
  })
  await esperar(() => oficina(container) !== null)
  expect(props?.allowTools).toBe('basic')
  expect(props?.maxTriangles).toBe(800)
})

test('o rascunho deste navegador vence a entrega e o começo (sem nem buscar a entrega)', async () => {
  bancos.set(NS, modelo('rascunho-local'))
  const { container } = await montar({
    moldaState: { submitted: true, submittedAt: new Date().toISOString() },
  })
  await esperar(() => oficina(container) !== null)
  expect(oficina(container)?.dataset.name).toBe('rascunho-local')
  expect(pedidos.filter((p) => p.method === 'GET').length).toBe(0)
})

test('banco vazio com entrega: abre o modelo enviado, com a identidade do bloco', async () => {
  respostas[`GET ${ROTA}`] = () =>
    Response.json({ scene: { ...modelo('enviado'), id: 'outro-id' } })
  const { container } = await montar({
    moldaState: { submitted: true, submittedAt: new Date().toISOString() },
  })
  await esperar(() => oficina(container) !== null)
  expect(oficina(container)?.dataset.name).toBe('enviado')
  expect(oficina(container)?.dataset.id).toBe(ID)
})

test('enviar: grava antes, manda o modelo confirmado com a impressão e o recado', async () => {
  bancos.set(NS, modelo('minha-nave-pronta'))
  respostas[`POST ${ROTA}`] = () => Response.json({ submittedAt: '2026-11-29T12:00:00.000Z' })
  const { container, refresh } = await montar({})
  await esperar(() => oficina(container) !== null)
  await enviar(container)
  await esperar(() => pedidos.some((p) => p.method === 'POST'))
  const post = pedidos.find((p) => p.method === 'POST')
  const body = post?.body as { scene: Doc; fingerprint?: string; message?: string }
  expect(post?.url).toBe(ROTA)
  expect(body.scene.name).toBe('minha-nave-pronta')
  expect(body.scene.formatVersion).toBe(2)
  expect(/^v1:[0-9a-f]{64}$/.test(body.fingerprint ?? '')).toBe(true)
  expect(body.message === undefined).toBe(true)
  // Sem vaga de arte o GLB nem é medido (nada vai para o Estúdio).
  expect(medidas).toBe(0)
  await esperar(() => container.textContent?.includes('Modelo enviado!') === true)
  expect(refresh).toHaveBeenCalledTimes(1)
})

test('flush que não confirma: nada é enviado e a criança lê para esperar', async () => {
  flushResult = () => null
  const { container } = await montar({})
  await esperar(() => oficina(container) !== null)
  await enviar(container)
  await esperar(() => container.textContent?.includes(KIDS_LESSON_COPY.molda.naoSalvou) === true)
  expect(pedidos.some((p) => p.method === 'POST')).toBe(false)
})

test('modelo acima do teto do JSON: recado de tamanho, sem ir à rede', async () => {
  flushResult = () => {
    const document = modelo('enorme')
    return {
      document,
      json: JSON.stringify({ ...document, pad: 'x'.repeat(MOLDA_LESSON_JSON_MAX_CHARS) }),
    }
  }
  const { container } = await montar({})
  await esperar(() => oficina(container) !== null)
  await enviar(container)
  await esperar(() => container.textContent?.includes(KIDS_LESSON_COPY.molda.grandeDemais) === true)
  expect(pedidos.some((p) => p.method === 'POST')).toBe(false)
})

test('com vaga de arte, GLB acima do teto da aula: recado de tamanho, sem ir à rede', async () => {
  medida = 'too-big'
  const { container } = await montar({ content: conteudo({ artSlot: { name: 'nave' } }) })
  await esperar(() => oficina(container) !== null)
  await enviar(container)
  await esperar(() => container.textContent?.includes(KIDS_LESSON_COPY.molda.grandeDemais) === true)
  expect(medidas).toBe(1)
  expect(pedidos.some((p) => p.method === 'POST')).toBe(false)
})

test('com vaga de arte e GLB dentro do teto: mede e envia', async () => {
  medida = 200 * 1024
  respostas[`POST ${ROTA}`] = () => Response.json({ submittedAt: '2026-11-29T12:00:00.000Z' })
  const { container } = await montar({ content: conteudo({ artSlot: { name: 'nave' } }) })
  await esperar(() => oficina(container) !== null)
  await enviar(container)
  await esperar(() => pedidos.some((p) => p.method === 'POST'))
  expect(medidas).toBe(1)
})

test('recusa do servidor com frase própria (teto de triângulos) aparece como veio', async () => {
  const frase =
    'O modelo passou de 800 triângulos, o limite desta aula. Tire algumas peças ou detalhes e envie de novo.'
  respostas[`POST ${ROTA}`] = () =>
    Response.json({ error: { code: 'VALIDATION_ERROR', message: frase } }, { status: 400 })
  const { container } = await montar({})
  await esperar(() => oficina(container) !== null)
  await enviar(container)
  await esperar(() => container.textContent?.includes(frase) === true)
})

test('recusa técnica do servidor vira o recado da criança', async () => {
  respostas[`POST ${ROTA}`] = () =>
    Response.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Expected object at /scene' } },
      { status: 400 },
    )
  const { container } = await montar({})
  await esperar(() => oficina(container) !== null)
  await enviar(container)
  await esperar(() => container.textContent?.includes(KIDS_LESSON_COPY.molda.recusado) === true)
  expect(container.textContent?.includes('Expected object')).toBe(false)
})

test('experimentação não tem botão de enviar', async () => {
  const { container } = await montar({ content: conteudo({ purpose: 'experiment' }) })
  await esperar(() => oficina(container) !== null)
  expect(botao(container, KIDS_LESSON_COPY.molda.enviar) === undefined).toBe(true)
})

function canal(remote: unknown) {
  const enfileirados: string[] = []
  const marcas = new Map<string, { revision: number; updatedAt: number }>()
  return {
    enfileirados,
    marcas,
    channel: {
      supported: true,
      mark: (id: string) => marcas.get(id) ?? null,
      setMark: (id: string, mark: { revision: number; updatedAt: number }) => marcas.set(id, mark),
      peek: async () => remote,
      enqueue: (id: string) => enfileirados.push(id),
      flush: async () => {},
      confirm: async () => {},
      getState: () => ({ status: 'idle', message: null }),
      subscribe: () => () => {},
    },
  }
}

const drafts = (channel: unknown) => ({
  studio: channel,
  pinta: channel,
  molda: channel,
  registerEditor: () => () => {},
  withSavedDrafts: async (_: string, action: () => Promise<unknown>) => action(),
  isSaving: () => false,
  subscribeSaving: () => () => {},
  flushAll: async () => {},
})

test('com a conta: versão da conta mais nova vai para o banco ANTES de a oficina abrir; a daqui vira a outra', async () => {
  // Os dois lados mudaram desde a última conversa (marca em 10): abre a mais nova, guarda a outra.
  bancos.set(NS, modelo('deste-computador', 15))
  const daConta = modelo('do-outro-computador', 20)
  const { channel, marcas } = canal({
    revision: 3,
    syncedAt: Date.now() + 60_000,
    fingerprint: 'v1:conta',
    serverNow: Date.now(),
    load: async () => daConta,
  })
  // A marca diz que este aparelho já conversou com a conta numa revisão anterior.
  marcas.set(BLOCO, { revision: 2, updatedAt: 10 })
  const { container } = await montar({ player: { lessonDrafts: drafts(channel) } })
  await esperar(() => oficina(container) !== null)
  expect(montagens).toBe(1)
  expect(oficina(container)?.dataset.name).toBe('do-outro-computador')
  expect(bancos.get(`${NS}-outra`)?.name).toBe('deste-computador')
  expect(marcas.get(BLOCO)?.revision).toBe(3)
  expect(botao(container, KIDS_LESSON_COPY.rascunho.outraVersao) === undefined).toBe(false)
})

test('com a conta: rascunho local mudou e a conta não: abre o local e sobe', async () => {
  bancos.set(NS, modelo('mudei-aqui', 30))
  const { channel, marcas, enfileirados } = canal({
    revision: 2,
    syncedAt: Date.now() - 60_000,
    fingerprint: 'v1:conta',
    serverNow: Date.now(),
    load: async () => modelo('velho'),
  })
  marcas.set(BLOCO, { revision: 2, updatedAt: 10 })
  const { container } = await montar({ player: { lessonDrafts: drafts(channel) } })
  await esperar(() => oficina(container) !== null)
  expect(oficina(container)?.dataset.name).toBe('mudei-aqui')
  expect(enfileirados).toEqual([BLOCO])
})

test('app sem a fila do Molda (adulto): segue só com o rascunho local', async () => {
  bancos.set(NS, modelo('so-local'))
  const { channel } = canal(null)
  const semMolda = { ...drafts(channel), molda: undefined }
  const { container } = await montar({ player: { lessonDrafts: semMolda } })
  await esperar(() => oficina(container) !== null)
  expect(oficina(container)?.dataset.name).toBe('so-local')
})
