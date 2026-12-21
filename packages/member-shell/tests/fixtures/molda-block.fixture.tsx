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
let medida: number | 'too-big' | 'failed' | null = 1000
let medidas = 0
/** A oficina ainda abrindo: o `flush` não confirma e o `getDocument` devolve o documento INICIAL. */
let abrindo = false
/** Segura as gravações no banco do bloco até o teste soltar (pausas que se cruzam). */
let portaoDeGravacao: Promise<void> | null = null
/** O banco do bloco guarda um registro que esta página não lê (por `namespace`). */
const ilegiveis = new Map<string, 'unsupported' | 'invalid'>()
let gravacoesForcadas = 0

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
        // Conta MONTAGENS (a oficina remontada), não renders.
        useEffect(() => {
          montagens++
          const motivo = ilegiveis.get(ns)
          if (motivo) (p.onUnreadableDraft as ((r: string) => void) | undefined)?.(motivo)
        }, [])
        useEffect(() => {
          props = p
        }, [p])
        useImperativeHandle(p.handleRef as never, () => ({
          getDocument: () => {
            if (abrindo) {
              const read = readSceneDocument(p.initialDocument)
              return read.status === 'valid' ? read.document : p.initialDocument
            }
            return bancos.get(ns) ?? doc
          },
          flush: async () => {
            if (abrindo) return null
            if (flushResult) return flushResult()
            const atual = bancos.get(ns) ?? doc
            return atual ? { document: atual, json: JSON.stringify(atual) } : null
          },
        }))
        return (
          <div
            data-molda-lesson=""
            data-molda-fake=""
            data-name={doc?.name ?? ''}
            data-id={doc?.id ?? ''}
          >
            {doc ? 'Oficina' : 'Recado de autoria'}
            <button type="button" data-molda-ferramenta="">
              Ferramenta
            </button>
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
      replaceLessonSceneDraft: async (
        namespace: string,
        doc: Doc,
        options: { force?: boolean } = {},
      ) => {
        if (portaoDeGravacao) await portaoDeGravacao
        if (ilegiveis.has(namespace)) {
          if (!options.force) throw new Error('registro ilegível')
          gravacoesForcadas++
          ilegiveis.delete(namespace)
        }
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
const { LessonSectionProvider } = await import('../../src/components/lesson-section-context')
const { MoldaBlockView } = await import('../../src/components/molda/molda-block')
const { KIDS_LESSON_COPY } = await import('../../src/lib/lesson-copy-kids')
const { moldaContentFingerprint } = await import(
  '@sistemazero/core/creations/molda-content-fingerprint'
)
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
let respostas: Record<string, () => Response | Promise<Response>> = {}

beforeEach(() => {
  bancos.clear()
  props = null
  montagens = 0
  flushResult = null
  medida = 1000
  medidas = 0
  abrindo = false
  portaoDeGravacao = null
  ilegiveis.clear()
  gravacoesForcadas = 0
  editores = []
  pedidos = []
  respostas = {}
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    if (url === '/api/members/preferences')
      return Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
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
  /** O título da parte em volta (o objetivo da Proposta do Visionário). */
  secao?: string
}) {
  const refresh = mock(() => {})
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let player = {
    lessonId: AULA,
    courseSlug: 'curso',
    viewerWatermark: null,
    viewerId: PERFIL,
    refreshAfterStudio: refresh,
    ...options.player,
  }
  const render = () => (
    <LessonCopyProvider value={KIDS_LESSON_COPY}>
      <LessonPlayerProvider value={player as never}>
        <LessonSectionProvider
          value={options.secao ? { titulo: options.secao, temDialogo: false } : null}
        >
          <MoldaBlockView
            blockId={BLOCO}
            content={(options.content ?? conteudo()) as never}
            moldaState={(options.moldaState ?? null) as never}
          />
        </LessonSectionProvider>
      </LessonPlayerProvider>
    </LessonCopyProvider>
  )
  const updatePlayer = async (next: Record<string, unknown>) => {
    player = { ...player, ...next }
    await act(async () => {
      root.render(render())
    })
  }
  await act(async () => {
    root.render(render())
  })
  cleanup = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return { container, refresh, updatePlayer }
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
  expect(pedidos.filter((pedido) => pedido.url !== '/api/members/preferences')).toHaveLength(0)
})

test('a faixa e o teto do professor chegam à oficina', async () => {
  const { container } = await montar({
    content: conteudo({ allowTools: 'basic', maxTriangles: 800 }),
  })
  await esperar(() => oficina(container) !== null)
  expect(props?.allowTools).toBe('basic')
  expect(props?.maxTriangles).toBe(800)
})

test('a Proposta da parte chega à oficina: o título da parte e o brief do bloco', async () => {
  const { container } = await montar({
    secao: 'Monte a torre da praça',
    content: conteudo({ brief: { publico: 'quem passa', criterios: ['Cabe no lote'] } }),
  })
  await esperar(() => oficina(container) !== null)
  expect(props?.lessonBrief).toEqual({
    objetivo: 'Monte a torre da praça',
    publico: 'quem passa',
    criterios: ['Cabe no lote'],
    pedirTeste: false,
  })
})

test('sem parte em volta nem brief, a Proposta é só o objetivo vazio', async () => {
  const { container } = await montar({})
  await esperar(() => oficina(container) !== null)
  expect(props?.lessonBrief).toEqual({
    objetivo: '',
    publico: '',
    criterios: [],
    pedirTeste: false,
  })
})

test('o rascunho deste navegador vence a entrega e o começo (sem nem buscar a entrega)', async () => {
  bancos.set(NS, modelo('rascunho-local'))
  const { container } = await montar({
    moldaState: { submitted: true, submittedAt: new Date().toISOString() },
  })
  await esperar(() => oficina(container) !== null)
  expect(oficina(container)?.dataset.name).toBe('rascunho-local')
  expect(pedidos.filter((p) => p.method === 'GET' && p.url === ROTA)).toHaveLength(0)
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
  // Sem envio, o "Pronto!" da tela da faixa não envia (só faz a festa).
  expect(props?.onFinish === undefined).toBe(true)
})

// A tela da faixa no bloco (`FAIXA_NA_AULA`, 17/12/2026): o "Pronto!" chama o `onFinish`.
const terminar = () => (props?.onFinish as (() => Promise<boolean>) | undefined)?.()

test('o "Pronto!" da tela da faixa envia pelo mesmo caminho do bloco e devolve true', async () => {
  bancos.set(NS, modelo('pronta-pela-faixa'))
  respostas[`POST ${ROTA}`] = () => Response.json({ submittedAt: '2026-12-17T12:00:00.000Z' })
  const { container, refresh } = await montar({})
  await esperar(() => oficina(container) !== null)
  expect(typeof props?.onFinish).toBe('function')
  let enviado: boolean | undefined
  await act(async () => {
    enviado = await terminar()
  })
  expect(enviado).toBe(true)
  const post = pedidos.find((p) => p.method === 'POST')
  const body = post?.body as { scene: Doc; fingerprint?: string }
  expect(post?.url).toBe(ROTA)
  expect(body.scene.name).toBe('pronta-pela-faixa')
  expect(/^v1:[0-9a-f]{64}$/.test(body.fingerprint ?? '')).toBe(true)
  await esperar(() => container.textContent?.includes('Modelo enviado!') === true)
  expect(refresh).toHaveBeenCalledTimes(1)
})

test('o "Pronto!" que não envia devolve false e o bloco mostra o porquê', async () => {
  flushResult = () => null
  const { container } = await montar({})
  await esperar(() => oficina(container) !== null)
  let enviado: boolean | undefined
  await act(async () => {
    enviado = await terminar()
  })
  expect(enviado).toBe(false)
  expect(pedidos.some((p) => p.method === 'POST')).toBe(false)
  await esperar(() => container.textContent?.includes(KIDS_LESSON_COPY.molda.naoSalvou) === true)
})

test('a voz do Zappy só vai à tela da faixa quando o player do Kids liga', async () => {
  const sem = await montar({})
  await esperar(() => oficina(sem.container) !== null)
  expect(props?.renderPlatformListen === undefined).toBe(true)
  await sem.updatePlayer({ creatorZappyVoice: true })
  await esperar(() => typeof props?.renderPlatformListen === 'function')
})

type AoConflitar = (
  remote: unknown,
  context: { firstContact: boolean },
) => Promise<{ adopted?: { updatedAt: number } } | undefined>

function canal(remote: unknown) {
  const enfileirados: string[] = []
  const conflitos: AoConflitar[] = []
  const marcas = new Map<string, { revision: number; updatedAt: number }>()
  const ganchos: { aoSubir: (() => Promise<void>) | null } = { aoSubir: null }
  return {
    enfileirados,
    conflitos,
    marcas,
    ganchos,
    channel: {
      supported: true,
      mark: (id: string) => marcas.get(id) ?? null,
      setMark: (id: string, mark: { revision: number; updatedAt: number }) => marcas.set(id, mark),
      peek: async () => remote,
      enqueue: (id: string, _produce: unknown, onConflict?: AoConflitar) => {
        enfileirados.push(id)
        if (onConflict) conflitos.push(onConflict)
      },
      // A subida do envio: o teste decide o que acontece nela (um conflito, por exemplo).
      flush: async () => {
        await ganchos.aoSubir?.()
      },
      confirm: async () => {},
      getState: () => ({ status: 'idle', message: null }),
      subscribe: () => () => {},
    },
  }
}

type EditorDaAula = {
  save(): Promise<void>
  matchesSubmission(context: { saved: boolean }): Promise<boolean>
}
let editores: EditorDaAula[] = []

const drafts = (channel: unknown) => ({
  studio: channel,
  pinta: channel,
  molda: channel,
  registerEditor: (_lesson: string, _tool: string, _block: string, editor: EditorDaAula) => {
    editores.push(editor)
    return () => {
      editores = editores.filter((e) => e !== editor)
    }
  },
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

// ── Revisão de 29/11/2026 ──────────────────────────────────────────────────────────────────────

const tecla = () => new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })

test('Esc: o da oficina (ou já tratado) não recolhe o modo expandido; o de fora recolhe', async () => {
  const { container } = await montar({})
  await esperar(() => oficina(container) !== null)
  await act(async () => botao(container, 'Expandir')?.click())
  expect(botao(container, 'Reduzir') === undefined).toBe(false)
  const ferramenta = container.querySelector<HTMLElement>('[data-molda-ferramenta]')
  expect(ferramenta === null).toBe(false)
  // Nasceu dentro da oficina: é dela.
  await act(async () => {
    ferramenta?.dispatchEvent(tecla())
  })
  expect(botao(container, 'Reduzir') === undefined).toBe(false)
  // A oficina tratou (preventDefault) mesmo fora dela: também não recolhe.
  await act(async () => {
    const evento = tecla()
    evento.preventDefault()
    document.body.dispatchEvent(evento)
  })
  expect(botao(container, 'Reduzir') === undefined).toBe(false)
  // Fora da oficina e sem dono: recolhe.
  await act(async () => {
    document.body.dispatchEvent(tecla())
  })
  expect(botao(container, 'Expandir') === undefined).toBe(false)
})

test('GLB que o codificador não fez (vaga de arte): recusa com recado, sem ir à rede', async () => {
  medida = 'failed'
  const { container } = await montar({ content: conteudo({ artSlot: { name: 'nave' } }) })
  await esperar(() => oficina(container) !== null)
  await enviar(container)
  await esperar(
    () => container.textContent?.includes(KIDS_LESSON_COPY.molda.naoVirouArquivo) === true,
  )
  expect(pedidos.some((p) => p.method === 'POST')).toBe(false)
})

test('GLB que não deu para medir agora (falha passageira): o envio segue', async () => {
  medida = null
  respostas[`POST ${ROTA}`] = () => Response.json({ submittedAt: '2026-11-29T12:00:00.000Z' })
  const { container } = await montar({ content: conteudo({ artSlot: { name: 'nave' } }) })
  await esperar(() => oficina(container) !== null)
  await enviar(container)
  await esperar(() => pedidos.some((p) => p.method === 'POST'))
})

test('recusa que só COMEÇA com "O modelo" (recado técnico) vira o recado da criança', async () => {
  respostas[`POST ${ROTA}`] = () =>
    Response.json(
      { error: { code: 'VALIDATION_ERROR', message: 'O modelo é inválido em /nodes/3' } },
      { status: 400 },
    )
  const { container } = await montar({})
  await esperar(() => oficina(container) !== null)
  await enviar(container)
  await esperar(() => container.textContent?.includes(KIDS_LESSON_COPY.molda.recusado) === true)
  expect(container.textContent?.includes('/nodes/3')).toBe(false)
})

/** O bloco com a conta e uma "outra versão" guardada neste navegador. */
async function montarComOutra(moldaState: Record<string, unknown> | null = null) {
  bancos.set(NS, modelo('atual', Date.now()))
  bancos.set(`${NS}-outra`, modelo('outra', Date.now()))
  const fila = canal(null)
  const view = await montar({ moldaState, player: { lessonDrafts: drafts(fila.channel) } })
  await esperar(() => oficina(view.container) !== null)
  expect(oficina(view.container)?.dataset.name).toBe('atual')
  return { ...view, fila }
}

test('trocar pela outra versão com edição sem salvar: não para a oficina e pede para esperar', async () => {
  const { container } = await montarComOutra()
  flushResult = () => null
  await act(async () => botao(container, KIDS_LESSON_COPY.rascunho.outraVersao)?.click())
  await act(async () => botao(container, KIDS_LESSON_COPY.rascunho.trazer)?.click())
  await esperar(
    () => document.body.textContent?.includes(KIDS_LESSON_COPY.molda.naoSalvou) === true,
  )
  expect(montagens).toBe(1)
  expect(bancos.get(NS)?.name).toBe('atual')
  expect(bancos.get(`${NS}-outra`)?.name).toBe('outra')
})

test('conflito no primeiro contato com edição sem salvar: a tela fica, a da conta vai para a outra', async () => {
  const { container, fila } = await montarComOutra()
  // A oficina avisa uma gravação: o bloco põe a subida na fila (e o tratamento de conflito).
  await act(async () => (props?.onChange as () => void)())
  expect(fila.conflitos.length > 0).toBe(true)
  flushResult = () => null
  const daConta = modelo('da-conta', Date.now() + 1000)
  const desfecho = await act(async () =>
    fila.conflitos.at(-1)?.(
      { revision: 4, fingerprint: 'v1:conta', load: async () => daConta },
      { firstContact: true },
    ),
  )
  expect(desfecho === undefined).toBe(true)
  expect(montagens).toBe(1)
  expect(oficina(container)?.dataset.name).toBe('atual')
  expect(bancos.get(NS)?.name).toBe('atual')
  expect(bancos.get(`${NS}-outra`)?.name).toBe('da-conta')
  await esperar(
    () => container.textContent?.includes(KIDS_LESSON_COPY.molda.contaFicouNaOutra) === true,
  )
})

test('conflito "opened" fora do envio: a oficina reabre com a da conta e o aviso de mudança confere com ela', async () => {
  const local = modelo('atual', Date.now())
  const sent = await moldaContentFingerprint(structuredClone(local))
  const { container, fila } = await montarComOutra({
    submitted: true,
    submittedAt: '2020-01-01T00:00:00.000Z',
    contentFingerprint: sent,
  })
  expect(container.textContent?.includes(KIDS_LESSON_COPY.rascunho.mudouModelo)).toBe(false)
  await act(async () => (props?.onChange as () => void)())
  const daConta = modelo('da-conta', Date.now() + 1000)
  // Começa dentro de um act e termina fora dele: o React precisa desenhar a oficina parada.
  let conflito: Promise<unknown> | undefined
  await act(async () => {
    conflito = fila.conflitos.at(-1)?.(
      { revision: 4, fingerprint: 'v1:conta', load: async () => daConta },
      { firstContact: true },
    )
  })
  await esperar(() => oficina(container)?.dataset.name === 'da-conta')
  await act(async () => {
    await conflito
  })
  expect(montagens).toBe(2)
  await esperar(
    () => container.textContent?.includes(KIDS_LESSON_COPY.rascunho.mudouModelo) === true,
  )
})

test('conflito no primeiro contato DURANTE o envio: o modelo da tela não troca e é ele que vai', async () => {
  respostas[`POST ${ROTA}`] = () => Response.json({ submittedAt: '2026-11-29T12:00:00.000Z' })
  const { container, fila } = await montarComOutra()
  bancos.delete(`${NS}-outra`)
  const daConta = modelo('da-conta', Date.now() + 1000)
  fila.ganchos.aoSubir = async () => {
    await fila.conflitos.at(-1)?.(
      { revision: 4, fingerprint: 'v1:conta', load: async () => daConta },
      { firstContact: true },
    )
  }
  await enviar(container)
  await esperar(() => pedidos.some((p) => p.method === 'POST'))
  const body = pedidos.find((p) => p.method === 'POST')?.body as { scene: Doc }
  expect(body.scene.name).toBe('atual')
  await esperar(() => container.textContent?.includes('Modelo enviado!') === true)
  expect(montagens).toBe(1)
  expect(oficina(container)?.dataset.name).toBe('atual')
  expect(bancos.get(NS)?.name).toBe('atual')
  // A da conta não se perdeu: está em "Outra versão".
  expect(bancos.get(`${NS}-outra`)?.name).toBe('da-conta')
  expect(container.textContent?.includes(KIDS_LESSON_COPY.rascunho.mudouModelo)).toBe(false)
})

test('duas gravações que se cruzam só remontam a oficina quando a última termina', async () => {
  const { container, fila } = await montarComOutra()
  await act(async () => (props?.onChange as () => void)())
  let soltarTroca: () => void = () => {}
  portaoDeGravacao = new Promise<void>((resolve) => {
    soltarTroca = resolve
  })
  // 1ª: a troca pela outra versão (presa na gravação).
  await act(async () => botao(container, KIDS_LESSON_COPY.rascunho.outraVersao)?.click())
  await act(async () => botao(container, KIDS_LESSON_COPY.rascunho.trazer)?.click())
  await esperar(() => oficina(container) === null)
  // 2ª: o conflito do primeiro contato, presa num portão próprio.
  let soltarConflito: () => void = () => {}
  const portaoDoConflito = new Promise<void>((resolve) => {
    soltarConflito = resolve
  })
  const daConta = modelo('da-conta', Date.now() + 1000)
  let conflito: Promise<unknown> = Promise.resolve()
  await act(async () => {
    conflito = fila.conflitos[0]?.(
      {
        revision: 4,
        fingerprint: 'v1:conta',
        load: async () => {
          await portaoDoConflito
          return daConta
        },
      },
      { firstContact: true },
    ) as Promise<unknown>
  })
  // A troca termina; o conflito ainda grava: a oficina NÃO volta.
  portaoDeGravacao = null
  soltarTroca()
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30))
  })
  expect(oficina(container) === null).toBe(true)
  soltarConflito()
  await act(async () => {
    await conflito
  })
  await esperar(() => oficina(container) !== null)
  expect(montagens).toBe(2)
})

test('antes de a oficina abrir: salvar não falha e a conferência lê o banco, não o começo do professor', async () => {
  const enviado = modelo('enviado', Date.now())
  const sent = await moldaContentFingerprint(structuredClone(enviado))
  bancos.set(NS, enviado)
  abrindo = true
  const fila = canal(null)
  const { container } = await montar({
    moldaState: {
      submitted: true,
      submittedAt: '2020-01-01T00:00:00.000Z',
      contentFingerprint: sent,
    },
    player: { lessonDrafts: drafts(fila.channel) },
  })
  await esperar(() => oficina(container) !== null)
  await esperar(() => editores.length > 0)
  const editor = editores.at(-1) as EditorDaAula
  // O `getDocument` da oficina abrindo é o começo do professor ("minha-nave"): não vale.
  await editor.save()
  expect(await editor.matchesSubmission({ saved: false })).toBe(true)
  // O banco mudou (outro modelo guardado): agora não confere.
  bancos.set(NS, modelo('outro', Date.now()))
  expect(await editor.matchesSubmission({ saved: true })).toBe(false)
  // Aberta, a tela decide.
  abrindo = false
  bancos.set(NS, enviado)
  expect(await editor.matchesSubmission({ saved: true })).toBe(true)
})

test('modelo guardado com defeito: "Começar de novo" confirma, apaga e reabre o começo da aula', async () => {
  // O banco tem um registro que esta página não lê (a semeadura do falso o pula: a oficina avisa).
  bancos.set(NS, modelo('quebrado'))
  ilegiveis.set(NS, 'invalid')
  const { container } = await montar({})
  await esperar(() => botao(container, KIDS_LESSON_COPY.molda.comecarDeNovo) !== undefined)
  // Defeito não se conserta atualizando: sem o botão de atualizar.
  expect(botao(container, KIDS_LESSON_COPY.rascunho.atualizarPagina) === undefined).toBe(true)
  await act(async () => botao(container, KIDS_LESSON_COPY.molda.comecarDeNovo)?.click())
  expect(document.body.textContent?.includes(KIDS_LESSON_COPY.molda.comecarDeNovoExplica)).toBe(
    true,
  )
  // Cancelar não apaga nada.
  await act(async () => botao(container, 'Cancelar')?.click())
  expect(gravacoesForcadas).toBe(0)
  await act(async () => botao(container, KIDS_LESSON_COPY.molda.comecarDeNovo)?.click())
  const confirmar = [
    ...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button'),
  ].find((b) => b.textContent?.trim() === KIDS_LESSON_COPY.molda.comecarDeNovo)
  await act(async () => confirmar?.click())
  await esperar(() => gravacoesForcadas === 1)
  await esperar(() => oficina(container)?.dataset.name === 'minha-nave')
  expect(bancos.get(NS)?.nodes).toEqual(['nave'])
  expect(montagens).toBe(2)
  await esperar(() => botao(container, KIDS_LESSON_COPY.molda.comecarDeNovo) === undefined)
})

test('modelo de uma versão mais nova: oferece atualizar a página primeiro e explica antes de recomeçar', async () => {
  bancos.set(NS, modelo('do-futuro'))
  ilegiveis.set(NS, 'unsupported')
  const { container } = await montar({})
  await esperar(() => botao(container, KIDS_LESSON_COPY.rascunho.atualizarPagina) !== undefined)
  expect(botao(container, KIDS_LESSON_COPY.molda.comecarDeNovo) === undefined).toBe(false)
  await act(async () => botao(container, KIDS_LESSON_COPY.molda.comecarDeNovo)?.click())
  expect(document.body.textContent?.includes(KIDS_LESSON_COPY.molda.comecarDeNovoVersaoNova)).toBe(
    true,
  )
  expect(gravacoesForcadas).toBe(0)
})

test.each([
  'alvo',
  'sessão',
] as const)('ACK tardio de entrega não altera a nova instância após troca de %s', async (change) => {
  bancos.set(NS, modelo('modelo-da-criança-anterior'))
  const response = Promise.withResolvers<Response>()
  respostas[`POST ${ROTA}`] = () => response.promise
  const { container, refresh, updatePlayer } = await montar({})
  await esperar(() => oficina(container) !== null)
  await enviar(container)
  await esperar(() => pedidos.some((item) => item.method === 'POST'))
  if (change === 'alvo') await updatePlayer({ viewerId: 'outro-perfil' })
  else
    await act(async () => {
      window.dispatchEvent(new Event('sz:session-changed'))
    })
  await act(async () => {
    response.resolve(Response.json({ submittedAt: '2026-12-02T15:00:00Z' }))
    await new Promise((resolve) => setTimeout(resolve, 10))
  })
  expect(refresh).toHaveBeenCalledTimes(0)
  expect(container.textContent?.includes('Modelo enviado!')).toBe(false)
})
