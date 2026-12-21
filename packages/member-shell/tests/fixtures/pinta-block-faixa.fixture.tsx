import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

/**
 * O bloco do Pinta da aula com a tela da faixa (`FAIXA_NA_AULA`, 17/12/2026) num DOM de mentira:
 * o `<PintaLesson>` recebe `onFinish` (o MESMO envio do botão do bloco, `true` só quando enviou) e,
 * só no Kids (`creatorZappyVoice`), o `renderPlatformListen`. O Pinta de verdade precisa de
 * IndexedDB e canvas: o módulo carregado sob demanda e a preparação do rascunho são falsos com o
 * mesmo contrato. Roda num processo próprio (`tests/pinta-block-faixa.test.ts`).
 */
GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')

const IMPRESSAO = `v1:${'a'.repeat(64)}`
let props: Record<string, unknown> | null = null
/** O documento que o editor entrega ao envio (`null` = não conseguiu guardar). */
let captura: { json: string } | null = { json: 'desenho-da-aula' }

mock.module('../../src/components/pinta/pinta-loader', () => ({
  loadPintaLessonModule: async () => ({
    module: {
      PintaLesson: (p: Record<string, unknown>) => {
        const { useEffect, useImperativeHandle } = React
        useEffect(() => {
          props = p
        }, [p])
        useImperativeHandle(p.handleRef as never, () => ({
          save: async () => true,
          captureDocument: async () => captura,
          captureUnsavedDocument: async () => captura,
        }))
        return <div data-pinta-fake="">Pinta</div>
      },
      createWorkshopPintaPersistence: () => ({
        lessonDocument: { captureRecovery: async () => null },
      }),
      pintaAssetFromWire: () => null,
    },
  }),
}))
mock.module('../../src/components/pinta/lesson-pinta-document', () => ({
  preparePintaDocumentDraft: async () => ({
    document: 'desenho-da-aula',
    rootId: 'raiz',
    fromCloud: false,
    upload: false,
    outdated: false,
  }),
  migrateHistoricalPintaRecovery: async () => {},
  resolvePintaDocumentConflict: async () => ({ kept: false, document: null, adoptedAt: null }),
  seedPintaLessonDocument: async () => ({ json: 'desenho-da-aula', rootId: 'raiz' }),
  swapPintaDocumentRecovery: async () => null,
}))
mock.module('../../src/components/pinta/lesson-pinta-draft', () => ({
  pintaDraftProducer: () => async () => null,
}))
mock.module('../../src/lib/pinta-lesson-document', () => ({
  decodePintaLessonSeed: async (raw: unknown) => raw,
  loadPintaLessonDelivery: async () => ({ json: null }),
  loadPintaLessonModel: async () => ({ json: null }),
}))
mock.module('@sistemazero/pinta/assets/lesson', () => ({
  pintaLessonDocumentFingerprint: async () => IMPRESSAO,
  workshopAssetBundleToJson: async () => ({ ok: false }),
}))

const { LessonCopyProvider } = await import('../../src/components/lesson-copy-context')
const { LessonPlayerProvider } = await import('../../src/components/lesson-player-context')
const { LessonSectionProvider } = await import('../../src/components/lesson-section-context')
const { PintaBlockView } = await import('../../src/components/pinta/pinta-block')
const { KIDS_LESSON_COPY } = await import('../../src/lib/lesson-copy-kids')

const BLOCO = '22222222-2222-4222-8222-222222222222'
const AULA = 'aula-1'
const PERFIL = 'perfil-1'
const ROTA = `/api/members/lessons/${AULA}/blocks/${BLOCO}/pinta-document-delivery`

type Pedido = { url: string; method: string; body: unknown }
let pedidos: Pedido[] = []
let resposta: () => Response = () => Response.json({ submittedAt: '2026-12-17T12:00:00.000Z' })

const canal = {
  supported: true,
  mark: () => null,
  setMark: () => {},
  peek: async () => ({
    revision: 3,
    formatVersion: 8,
    pintaLessonStorage: 'pinta-lesson-sealed-v1',
    fingerprint: IMPRESSAO,
    syncedAt: Date.now(),
    serverNow: Date.now(),
  }),
  enqueue: () => {},
  flush: async () => {},
  confirm: async () => {},
  getState: () => ({ status: 'idle', message: null }),
  subscribe: () => () => {},
}
const drafts = {
  studio: canal,
  pinta: canal,
  registerEditor: () => () => {},
  withSavedDrafts: async (_: string, action: () => Promise<unknown>) => action(),
  isSaving: () => false,
  subscribeSaving: () => () => {},
  flushAll: async () => {},
}

beforeEach(() => {
  props = null
  captura = { json: 'desenho-da-aula' }
  pedidos = []
  resposta = () => Response.json({ submittedAt: '2026-12-17T12:00:00.000Z' })
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    if (url === '/api/members/preferences')
      return Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
    pedidos.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : undefined })
    if (method === 'POST' && url === ROTA) return resposta()
    return Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
  }) as typeof fetch
})

let cleanup: (() => Promise<void>) | undefined
async function desmontar() {
  await cleanup?.()
  cleanup = undefined
  props = null
}
afterEach(desmontar)

async function esperar(cond: () => boolean, ms = 3000) {
  const fim = Date.now() + ms
  while (!cond()) {
    if (Date.now() > fim) throw new Error('tempo esgotado esperando a condição')
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10))
    })
  }
}

async function montar(
  options: {
    content?: Record<string, unknown>
    player?: Record<string, unknown>
    /** O título da parte em volta (o objetivo da Proposta do Visionário). */
    secao?: string
  } = {},
) {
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
    lessonDrafts: drafts,
    ...options.player,
  }
  await act(async () => {
    root.render(
      <LessonCopyProvider value={KIDS_LESSON_COPY}>
        <LessonPlayerProvider value={player as never}>
          <LessonSectionProvider
            value={options.secao ? { titulo: options.secao, temDialogo: false } : null}
          >
            <PintaBlockView
              blockId={BLOCO}
              blockRevision="rev-1"
              content={{ kind: 'pinta', initialAsset: null, ...options.content } as never}
              pintaState={null}
            />
          </LessonSectionProvider>
        </LessonPlayerProvider>
      </LessonCopyProvider>,
    )
  })
  cleanup = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  await esperar(() => container.querySelector('[data-pinta-fake]') !== null && props !== null)
  return { container, refresh }
}

const terminar = async () => {
  let enviado: boolean | undefined
  await act(async () => {
    enviado = await (props?.onFinish as (() => Promise<boolean>) | undefined)?.()
  })
  return enviado
}

test('o "Pronto!" da tela da faixa envia pelo mesmo caminho do bloco e devolve true', async () => {
  const { container, refresh } = await montar()
  expect(typeof props?.onFinish).toBe('function')
  expect(await terminar()).toBe(true)
  const post = pedidos.find((pedido) => pedido.method === 'POST')
  const body = post?.body as { revision: string; sourceRevision: number; requestId: string }
  expect(post?.url).toBe(ROTA)
  expect(body.revision).toBe('rev-1')
  expect(body.sourceRevision).toBe(3)
  expect(typeof body.requestId).toBe('string')
  await esperar(() => container.textContent?.includes('Enviar de novo') === true)
  expect(refresh).toHaveBeenCalledTimes(1)
})

test('o "Pronto!" que não envia devolve false e o bloco mostra o porquê', async () => {
  captura = null
  const { container } = await montar()
  expect(await terminar()).toBe(false)
  expect(pedidos.some((pedido) => pedido.method === 'POST')).toBe(false)
  await esperar(() => container.textContent?.includes('Não consegui guardar a edição') === true)
})

test('a recusa do servidor também devolve false', async () => {
  resposta = () => Response.json({ error: { code: 'CONFLICT', message: 'x' } }, { status: 409 })
  await montar()
  expect(await terminar()).toBe(false)
})

test('sem envio (experimentar ou sessão sem envio) o "Pronto!" não envia', async () => {
  await montar({ content: { purpose: 'experiment' } })
  expect(props?.onFinish === undefined).toBe(true)
  await desmontar()
  await montar({ player: { deliveryUnavailable: { pinta: 'Envie pelo tablet da escola.' } } })
  expect(props?.onFinish === undefined).toBe(true)
})

test('a voz do Zappy só vai à tela da faixa quando o player do Kids liga', async () => {
  await montar()
  expect(props?.renderPlatformListen === undefined).toBe(true)
  await desmontar()
  await montar({ player: { creatorZappyVoice: true } })
  expect(typeof props?.renderPlatformListen).toBe('function')
})

test('a Proposta da parte chega ao <PintaLesson>: o título da parte e o brief do bloco', async () => {
  await montar({
    secao: '  Desenhe o herói da turma ',
    content: {
      brief: { publico: 'a turma do 6º ano', criterios: ['Lê de longe'], pedirTeste: true },
    },
  })
  expect(props?.lessonBrief).toEqual({
    objetivo: 'Desenhe o herói da turma',
    publico: 'a turma do 6º ano',
    criterios: ['Lê de longe'],
    pedirTeste: true,
  })
  await desmontar()
  // Sem parte em volta e sem brief (ou com um torto): só o objetivo vazio.
  await montar({ content: { brief: { pedirTeste: false } } })
  expect(props?.lessonBrief).toEqual({
    objetivo: '',
    publico: '',
    criterios: [],
    pedirTeste: false,
  })
})
