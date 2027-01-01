import { afterEach, expect, test } from 'bun:test'
import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { createLearningEntry } from '@sistemazero/member-shell/components/learning-entry'

import { adiantar, lerMapa, oQueJaFez, pedir } from '../src/components/kids/bibliotecas/adiantado'
import { lerRodadas } from '../src/components/kids/jogos/leitura-da-partida'

const oldFetch = globalThis.fetch
const id = '11111111-1111-4111-8111-111111111111'
const revisionId = '22222222-2222-4222-8222-222222222222'
const libraryId = '33333333-3333-4333-8333-333333333333'
const lesson = { id, courseSlug: 'matematica', blocks: [] }
const sheet = { activityId: id, revisionId, libraryId, variantId: null }
const route = `/cursos/matematica/aulas/${id}`
const activity = `/bibliotecas/atividade/${id}?revisao=${revisionId}&biblioteca=${libraryId}`
const calls: { url: string; signal?: AbortSignal | null }[] = []
const entries: ReturnType<typeof createLearningEntry>[] = []
function setup(status = 200) {
  const entry = createLearningEntry('perfil')
  entries.push(entry)
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), signal: init?.signal })
      return Response.json(
        status === 200
          ? String(input).includes('withProgress=true')
            ? { page: { items: [], hasMore: false, nextCursor: null }, progress: [] }
            : lesson
          : { error: { code: 'DENIED', message: 'Sem acesso' } },
        { status },
      )
    },
    { preconnect: oldFetch.preconnect },
  )
  return entry
}
afterEach(() => {
  for (const entry of entries.splice(0)) entry.cancel()
  calls.length = 0
  globalThis.fetch = oldFetch
})

test('navegar já lê a aula uma vez, sem esperar o player e sem aproveitar o retrato numa reabertura', async () => {
  const entry = setup()
  entry.navigate('/cursos/matematica')
  entry.navigate('/bibliotecas/atividade/invalida')
  expect(calls).toHaveLength(0)
  entry.navigate(route)
  expect(calls).toHaveLength(1)
  const { signal } = new AbortController()
  const result = await entry.lesson(lesson, 'perfil', signal)
  expect(result?.id).toBe(id)
  expect(entry.lesson(lesson, 'perfil', signal)).toBeUndefined()
  expect(calls).toHaveLength(1)
})
test('o desafio vindo da trilha adianta somente a ficha e o histórico e a tela consome o par uma vez', async () => {
  const entry = setup()
  entry.navigate(`${activity}&de=trilha-${id}`)
  const signal = new AbortController().signal
  const pedido = entry.sheet(sheet, 'perfil', signal)
  expect(pedido).toBeDefined()
  expect((await pedido)?.map((res) => res.status)).toEqual([200, 200])
  expect(calls.map(({ url }) => url)).toEqual([
    `/api/bibliotecas/fichas/${id}/${revisionId}`,
    `/api/bibliotecas/tentativas?activityId=${id}&history=true`,
  ])
  expect(entry.sheet(sheet, 'perfil', signal)).toBeUndefined()
})

test('troca de perfil, aula ou aba descarta a resposta em trânsito', () => {
  const entry = setup()
  const { signal } = new AbortController()
  entry.navigate(route)
  expect(entry.lesson(lesson, 'outro', signal)).toBeUndefined()
  expect(calls[0]?.signal?.aborted).toBe(true)
  entry.navigate(route)
  expect(entry.lesson({ ...lesson, courseSlug: 'outro' }, 'perfil', signal)).toBeUndefined()
  entry.navigate(route)
  entry.cancel()
  expect(entry.lesson(lesson, 'perfil', signal)).toBeUndefined()
})
test('a negativa da leitura antecipada chega ao destino sem repetição', async () => {
  const entry = setup(403)
  entry.navigate(route)
  const reading = entry.lesson(lesson, 'perfil', new AbortController().signal)
  expect(reading).toBeDefined()
  expect(await reading?.catch((error) => error.status)).toBe(403)
  expect(calls).toHaveLength(1)
})
test('a ficha e o histórico começam juntos e não servem para outra variante', async () => {
  const entry = setup()
  entry.navigate(route)
  entry.navigate(activity)
  expect(calls[0]?.signal?.aborted).toBe(true)
  expect(calls[1]?.url).toContain('/fichas/')
  expect(calls[2]?.url).toContain('/tentativas?')
  const control = new AbortController()
  expect(entry.sheet({ ...sheet, variantId: libraryId }, 'perfil', control.signal)).toBeUndefined()
  expect(calls[1]?.signal?.aborted).toBe(true)
  entry.navigate(activity)
  expect(await entry.sheet(sheet, 'perfil', control.signal)).toHaveLength(2)
  expect(entry.sheet(sheet, 'perfil', control.signal)).toBeUndefined()
  control.abort()
  expect(calls[4]?.signal?.aborted).toBe(true)
})
test('a tentativa recém-criada só é entregue uma vez ao mesmo perfil', async () => {
  const entry = setup()
  const { signal } = new AbortController()
  const view = { attempt: { id } } as ActivityPlayerView
  entry.startAttempt(id, async () => view)
  expect(entry.attempt(id, 'outro', signal)).toBeUndefined()
  entry.startAttempt(id, async () => view)
  expect(await entry.attempt(id, 'perfil', signal)).toBe(view)
  expect(entry.attempt(id, 'perfil', signal)).toBeUndefined()
  expect(calls).toHaveLength(0)
})

test('o mapa só aproveita uma leitura da biblioteca escolhida, para o mesmo perfil', async () => {
  const entry = setup()
  const { signal } = new AbortController()
  const request = (signal: AbortSignal) => lerMapa(libraryId, signal)
  entry.startLibrary('invalida', request)
  expect(calls).toHaveLength(0)
  entry.startLibrary(libraryId, request)
  expect(calls).toHaveLength(1)
  expect((await entry.library(libraryId, 'perfil', signal)?.data)?.ok).toBe(true)
  expect(entry.library(libraryId, 'perfil', signal)).toBeUndefined()
  entry.startLibrary(libraryId, request)
  expect(entry.library(libraryId, 'outro', signal)).toBeUndefined()
  expect(calls[1]?.signal?.aborted).toBe(true)
  entry.startLibrary(libraryId, request)
  expect(entry.library(id, 'perfil', signal)).toBeUndefined()
  expect(calls[2]?.signal?.aborted).toBe(true)
})

test('a troca de destino cancela o acervo e uma recusa não vira nova leitura', async () => {
  const entry = setup(403)
  const request = (signal: AbortSignal) => lerMapa(libraryId, signal)
  entry.startLibrary(libraryId, request)
  entry.navigate('/trilhas')
  expect(calls[0]?.signal?.aborted).toBe(true)
  entry.startLibrary(libraryId, request)
  const controller = new AbortController()
  const inicial = entry.library(libraryId, 'perfil', controller.signal)
  expect((await inicial?.data)?.status).toBe(403)
  expect((await inicial?.history)?.status).toBe(403)
  expect(calls).toHaveLength(2)
  controller.abort()
  expect(calls[1]?.signal?.aborted).toBe(true)
})

test('o histórico começa no clique e chega ao mapa sem um segundo pedido', async () => {
  const entry = setup()
  const controller = new AbortController()
  entry.startLibrary(libraryId, (signal) => lerMapa(libraryId, signal))
  expect(calls.map((call) => call.url.split('?')[0])).toEqual([
    `/api/bibliotecas/acervo/${libraryId}`,
  ])
  expect(calls[0]?.url).toContain('withProgress=true')
  const inicial = entry.library(libraryId, 'perfil', controller.signal)
  if (!inicial) throw new Error('A confirmação perdeu a leitura do mapa.')
  const liberar = adiantar(libraryId, inicial.history)
  try {
    expect(await pedir(oQueJaFez.tentativas(libraryId))).toBe(await inicial.history)
    expect(calls.filter(({ url }) => url.includes('/tentativas'))).toHaveLength(0)
    expect(await (await inicial.history).json()).toEqual([])
  } finally {
    liberar()
    controller.abort()
  }
  expect(calls.every(({ signal }) => signal?.aborted)).toBe(true)
})

test('o mapa pede apenas o histórico e a troca de perfil cancela a consulta em andamento', async () => {
  setup()
  const liberar = adiantar(libraryId)
  try {
    await pedir(oQueJaFez.tentativas(libraryId))
    expect(calls.map(({ url }) => url)).toEqual([oQueJaFez.tentativas(libraryId)])
  } finally {
    liberar()
  }
  expect(calls.every((c) => c.signal?.aborted)).toBe(true)
})

test('os jogos do mapa e a ilha do computador leem as mesmas partidas, num pedido só', async () => {
  setup()
  const liberar = adiantar(libraryId)
  try {
    const [jogos, ilha] = await Promise.all([
      pedir(oQueJaFez.tentativas(libraryId)).then((r) => r.json()),
      pedir(oQueJaFez.daIlha(libraryId)).then((r) => r.json()),
    ])
    expect(ilha).toEqual(jogos)
    expect(calls).toHaveLength(1)
  } finally {
    liberar()
  }
  // Ao sair, nada fica guardado: a volta pede de novo, no mesmo endereço.
  await pedir(oQueJaFez.daIlha(libraryId))
  expect(calls).toHaveLength(2)
  expect(calls[1]?.url.split('#')[0]).toBe(oQueJaFez.tentativas(libraryId))
})

test('mudar de perfil cancela a leitura combinada e não busca uma chave', () => {
  const entry = setup()
  entry.startLibrary(libraryId, (signal) => lerMapa(libraryId, signal))
  expect(entry.library(libraryId, 'outro', new AbortController().signal)).toBeUndefined()
  expect(calls).toHaveLength(1)
  expect(calls.every((c) => c.signal?.aborted)).toBe(true)
})

test('só o documento de navegação adianta o mapa, nunca o prefetch nem o clique interno', async () => {
  const { documentoDoMapa } = await import('../src/components/kids/bibliotecas/documento-inicial')
  const nav = { 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'navigate' }
  expect(documentoDoMapa(new Headers(nav))).toBe(true)
  expect(documentoDoMapa(new Headers())).toBe(false)
  for (const [k, v] of Object.entries({
    rsc: '1',
    'next-router-state-tree': '1',
    'next-router-prefetch': '1',
    'next-router-segment-prefetch': '1',
    'sec-purpose': 'prefetch;prerender',
    purpose: 'prefetch',
    'sec-fetch-mode': 'cors',
    'sec-fetch-dest': 'empty',
  })) {
    expect(documentoDoMapa(new Headers({ ...nav, [k]: v }))).toBe(false)
  }
})

test('o documento não serve a outra sessão, perfil, biblioteca ou retorno pelo histórico', async () => {
  const { consumirDocumento } = await import('../src/components/kids/bibliotecas/documento-inicial')
  const criar = () => ({
    libraryId,
    subjectKey: 'perfil',
    sessionId: 'sessão',
    dados: Promise.resolve(null),
  })
  const tomar = (inicial: ReturnType<typeof criar>) =>
    consumirDocumento(inicial, libraryId, 'perfil', 'sessão', 1100)
  const inicial = criar()
  expect(tomar(inicial)).toBe(inicial.dados)
  expect(tomar(inicial)).toBeUndefined()
  for (const [lib, perfil, sessao, ms] of [
    [id, 'perfil', 'sessão', 1],
    [libraryId, 'outro', 'sessão', 1],
    [libraryId, 'perfil', 'outra', 1],
    [libraryId, 'perfil', null, 1],
    [libraryId, 'perfil', 'sessão', 5001],
  ] as const) {
    const outro = criar()
    expect(consumirDocumento(outro, lib, perfil, sessao, ms)).toBeUndefined()
    expect(tomar(outro)).toBeUndefined()
  }
})

test('a montagem do documento não repete o pedido nem transforma leitura em chave de início', async () => {
  setup()
  const page = { items: [], hasMore: false, nextCursor: null }
  const inicial = Promise.resolve({ page, progress: [] })
  const ctrl = new AbortController()
  const mapa = lerMapa(libraryId, ctrl.signal, inicial)
  expect(await (await mapa.data).json()).toEqual(page)
  expect(await (await mapa.history).json()).toEqual([])
  const depois = lerMapa(libraryId, ctrl.signal, inicial)
  ctrl.abort()
  const resultados = await Promise.allSettled([depois.data, depois.history])
  expect(resultados.every((r) => r.status === 'rejected')).toBe(true)
  expect(calls).toHaveLength(0)
})

test('o documento do React entrega os dados mesmo quando then não retorna outra promessa', async () => {
  setup()
  const page = { items: [], hasMore: false, nextCursor: null }
  const resultado = { page, progress: [] }
  // O Flight herda de Promise, mas só chama o callback e devolve undefined.
  const dados = Object.create(Promise.prototype, {
    // biome-ignore lint/suspicious/noThenProperty: reproduz o contrato do React Flight.
    then: {
      value: (resolve: (value: typeof resultado) => void) => {
        resolve(resultado)
      },
    },
  })
  const mapa = lerMapa(libraryId, new AbortController().signal, dados)
  expect(await (await mapa.data).json()).toEqual(page)
  expect(await (await mapa.history).json()).toEqual([])
  expect(calls).toHaveLength(0)
})

test('a recusa no documento abre o aviso de acesso sem novo pedido de mapa ou progresso', async () => {
  setup()
  const documento = Promise.resolve({ status: 403 as const })
  const mapa = lerMapa(libraryId, new AbortController().signal, documento, true)
  expect((await mapa.data).status).toBe(403)
  expect((await mapa.history).status).toBe(403)
  expect(await mapa.simulados()).toBe(false)
  expect(calls).toHaveLength(0)
})

test('se o documento esgotar o catálogo, a aba recupera acervo e progresso em um único GET', async () => {
  setup()
  const documento = Promise.resolve({
    retryCatalog: true as const,
  })
  const mapa = lerMapa(libraryId, new AbortController().signal, documento)
  expect((await mapa.data).ok).toBe(true)
  expect(await (await mapa.history).json()).toEqual([])
  expect(calls).toHaveLength(1)
  expect(calls[0]?.url).toContain('withProgress=true')
})

test('a recuperação não insiste na recusa, não entra em ciclo e respeita a saída da aba', async () => {
  setup(503)
  const documento = Promise.resolve({
    retryCatalog: true as const,
  })
  const mapa = lerMapa(libraryId, new AbortController().signal, documento)
  expect((await mapa.data).status).toBe(503)
  expect((await mapa.history).status).toBe(503)
  expect(calls).toHaveLength(1)
  const ctrl = new AbortController()
  const cancelado = lerMapa(libraryId, ctrl.signal, documento)
  ctrl.abort()
  const resultados = await Promise.allSettled([cancelado.data, cancelado.history])
  expect(resultados.every((r) => r.status === 'rejected')).toBe(true)
  const recusa = lerMapa(libraryId, new AbortController().signal, Promise.resolve(null))
  expect((await recusa.data).ok).toBe(false)
  expect(calls).toHaveLength(1)
})

test('o atalho de simulado usa a leitura atual sem consultar candidatos nem iniciar partida', async () => {
  const { verificarAvaliacoes } = await import('../src/components/kids/bibliotecas/avaliacoes')
  setup(403)
  const page = { items: [], hasMore: false, nextCursor: null }
  const ctrl = new AbortController()
  for (const hasAssessments of [true, false]) {
    const doc = Promise.resolve({ page, progress: [], hasAssessments })
    expect(
      await verificarAvaliacoes(
        libraryId,
        ctrl.signal,
        lerMapa(libraryId, ctrl.signal, doc).simulados(),
      ),
    ).toBe(hasAssessments)
  }
  expect(
    await verificarAvaliacoes(
      libraryId,
      ctrl.signal,
      lerMapa(libraryId, ctrl.signal, Promise.resolve(null)).simulados(),
    ),
  ).toBe(false)
  expect(calls).toHaveLength(0)
  expect(
    await verificarAvaliacoes(
      libraryId,
      ctrl.signal,
      lerMapa(libraryId, ctrl.signal, Promise.resolve({ page, progress: [] })).simulados(),
    ),
  ).toBe(false)
  expect(calls.map((c) => c.url)).toEqual([`/api/bibliotecas/avaliacoes?libraryId=${libraryId}`])
  ctrl.abort()
  await expect(verificarAvaliacoes(libraryId, ctrl.signal)).rejects.toThrow()
  expect(calls).toHaveLength(1)
})

test('só a rota antiga sem o indicador repete a leitura simples, sem insistir na recusa', async () => {
  for (const status of [400, 403, 503]) {
    const urls: string[] = []
    globalThis.fetch = Object.assign(
      async (url: RequestInfo | URL) => {
        urls.push(String(url))
        return urls.length === 1
          ? new Response(null, { status })
          : Response.json({ page: { items: [], hasMore: false, nextCursor: null }, progress: [] })
      },
      { preconnect: oldFetch.preconnect },
    )
    const mapa = lerMapa(libraryId, new AbortController().signal, undefined, true)
    const [acervo, historico, provas] = await Promise.all([
      mapa.data,
      mapa.history,
      mapa.simulados(),
    ])
    expect(urls[0]).toContain('withProgress=true&withAssessmentHint=true')
    if (status === 400) {
      expect(urls).toHaveLength(2)
      expect(urls[1]).toBe(urls[0]?.replace('&withAssessmentHint=true', ''))
      expect(provas).toBeUndefined()
      expect(acervo.ok && historico.ok).toBe(true)
    } else {
      expect(urls).toHaveLength(1)
      expect([acervo.status, historico.status, provas]).toEqual([status, status, false])
    }
  }
})

test('Continuar transfere a leitura em curso uma única vez, sem abortar ao sair da ficha', async () => {
  const entry = setup()
  const tela = new AbortController()
  const view = { attempt: { id } } as ActivityPlayerView
  const pedido = lerRodadas(id, async (tentativa, signal) => {
    calls.push({ url: tentativa, signal })
    return view
  })
  expect(pedido.retomar(revisionId, tela.signal)).toBeUndefined()
  expect(pedido.retomar(id, AbortSignal.abort())).toBeUndefined()
  entry.startAttempt(id, (signal) => pedido.retomar(id, signal)!)
  pedido.sair()
  expect(pedido.retomar(id, tela.signal)).toBeUndefined()
  expect(calls).toHaveLength(1)
  expect(calls[0]?.signal?.aborted).toBe(false)
  expect(await entry.attempt(id, 'perfil', tela.signal)).toBe(view)
  tela.abort()
  expect(calls[0]?.signal?.aborted).toBe(true)
})

test('sair sem jogar ou trocar de perfil ainda cancela a leitura das rodadas', async () => {
  const entry = setup()
  const ler = async (tentativa: string, signal: AbortSignal) => {
    calls.push({ url: tentativa, signal })
    return { attempt: { id } } as ActivityPlayerView
  }
  const { signal } = new AbortController()
  const ficha = lerRodadas(id, ler)
  ficha.sair()
  expect(ficha.retomar(id, signal)).toBeUndefined()
  expect(calls[0]?.signal?.aborted).toBe(true)
  const outra = lerRodadas(id, ler)
  entry.startAttempt(id, (s) => outra.retomar(id, s)!)
  expect(entry.attempt(id, 'outro', signal)).toBeUndefined()
  expect(calls[1]?.signal?.aborted).toBe(true)
  await Promise.all([ficha.leitura, outra.leitura])
})

test('nem a resposta já exibida nem uma falha anterior servem de cache ao continuar', async () => {
  const { signal } = new AbortController()
  const ficha = lerRodadas(id, async () => ({ attempt: { id } }) as ActivityPlayerView)
  await ficha.leitura
  expect(ficha.retomar(id, signal)).toBeUndefined()
  const falha = lerRodadas(id, async () => {
    throw new Error('Falha')
  })
  await expect(falha.leitura).rejects.toThrow('Falha')
  expect(falha.retomar(id, signal)).toBeUndefined()
})
