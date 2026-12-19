import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import {
  manifestoDoSimulado,
  PROVAS_DO_REALIZADOR,
  simuladoDoRealizadorDeTeste,
  simuladoDoVisionarioDeTeste,
  simuladoPublicado,
  tentativaDoSimulado,
} from '../../member-shell/tests/support/simulado-falso'
import { ehSimuladoDoArquiteto } from '../src/components/kids/arquiteto/simulado'
import {
  isRealizadorBasicLibrary,
  TOTAL_ATIVIDADES_DO_REALIZADOR,
} from '../src/components/kids/construtor/matematica/catalogo-realizador'
import realizador from '../src/components/kids/construtor/matematica/realizador-basico.json'
import { constructorLevel } from '../src/components/kids/construtor/matematica/tentativas'
import {
  ehProvaIntermediaria,
  PROVAS_DO_REALIZADOR as PROVAS,
} from '../src/components/kids/realizador/provas'
import { ehSimuladoDoRealizador } from '../src/components/kids/realizador/simulado'
import { ehSimuladoDoVisionario } from '../src/components/kids/visionario/simulado'
import { fichaDaProvaDoRealizador, jogosDoRealizadorBasico } from '../src/lib/simulado-treino'

const content = tentativaDoSimulado(simuladoDoRealizadorDeTeste()).view().content
const doVisionario = tentativaDoSimulado(simuladoDoVisionarioDeTeste()).view().content

test('o detector reconhece a prova do Realizador em modo avaliação; as outras cascas não abrem', () => {
  expect(content.ageBand).toBe('realizador')
  expect(ehSimuladoDoRealizador(content)).toBe(true)
  expect(ehSimuladoDoRealizador({ ...content, interactionPolicy: { mode: 'practice' } })).toBe(
    false,
  )
  expect(ehSimuladoDoRealizador(doVisionario)).toBe(false)
  expect(ehSimuladoDoVisionario(content)).toBe(false)
  expect(ehSimuladoDoArquiteto(content)).toBe(false)
  for (const prova of PROVAS_DO_REALIZADOR) {
    if (!manifestoDoSimulado(prova)) continue
    const daProva = tentativaDoSimulado(simuladoPublicado(prova)).view().content
    expect(ehSimuladoDoRealizador(daProva), prova).toBe(true)
  }
  expect(ehProvaIntermediaria('Prova intermediária')).toBe(true)
  expect(ehProvaIntermediaria('Prova intermediária · questão aberta')).toBe(false)
  expect(ehProvaIntermediaria('Prova de base')).toBe(false)
})

const uuid = (prefixo: string, n: number) =>
  `${prefixo}000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const acervo = [...new Map(realizador.map((c) => [c.id, c.atividade])).entries()]
const item = (activityId: string, title: string, n: number) => ({
  activityId,
  revisionId: uuid('9e', 1),
  number: n,
  title,
  publishedAt: '2026-12-15T00:00:00.000Z',
  variants: [],
  levels: null,
})

/** As bibliotecas da pessoa, com o acervo paginado de 20 em 20 como o BFF. */
function rede(acervos: Record<string, [string, string][]>) {
  const nomes = Object.keys(acervos)
  const urls: string[] = []
  const buscar = async (url: string) => {
    urls.push(url)
    if (url.startsWith('/api/bibliotecas?'))
      return Response.json({
        libraries: {
          items: nomes.map((title, i) => ({
            libraryId: uuid('9d', i + 1),
            title,
            description: '',
            libraryLicenseId: uuid('9f', i + 1),
          })),
          nextCursor: null,
          hasMore: false,
        },
        attempts: [],
      })
    const match = /\/api\/bibliotecas\/acervo\/([^?]+)\?(.*)$/.exec(url)
    const i = nomes.findIndex((_, k) => uuid('9d', k + 1) === match?.[1])
    const todos = (acervos[nomes[i] ?? ''] ?? []).map(([id, t], k) => item(id, t, k + 1))
    const depois = new URLSearchParams(match?.[2]).get('after')
    const inicio = depois
      ? todos.findIndex((x) => x.activityId === (JSON.parse(depois) as { id: string }).id) + 1
      : 0
    const parte = todos.slice(inicio, inicio + 20)
    const fim = inicio + 20 >= todos.length
    return Response.json({
      items: parte,
      nextCursor: fim
        ? null
        : {
            kind: 'activities',
            libraryId: match?.[1],
            createdAt: '2026-12-15T00:00:00.000000Z',
            id: parte.at(-1)?.activityId,
          },
      hasMore: !fim,
    })
  }
  return { buscar, urls }
}

test('o catálogo leve reconhece o acervo do Básico do Realizador como o mapa (nível realizador-basico)', () => {
  const itens = acervo.map(([id, t], k) => item(id, t, k + 1))
  expect(TOTAL_ATIVIDADES_DO_REALIZADOR).toBe(acervo.length)
  expect(isRealizadorBasicLibrary(itens)).toBe(true)
  expect(constructorLevel(itens)).toBe('realizador-basico')
  expect(isRealizadorBasicLibrary(itens.slice(1))).toBe(false)
})

test('Treinar: acha a biblioteca do Básico do Realizador e abre o mapa no jogo; sem ela, some', async () => {
  const { buscar } = rede({
    'Avaliação reservada · Prova intermediária · Realizador': [[uuid('9b', 999), 'Prova']],
    'Matemática · Realizador · Básico': acervo,
  })
  const jogos = await jogosDoRealizadorBasico(buscar)
  expect(Object.keys(jogos)).toHaveLength(25)
  expect(jogos[18]).toBe(`/bibliotecas/${uuid('9d', 2)}?jogo=18`)
  const incompleta = rede({ 'Matemática · Realizador · Básico': acervo.slice(0, 100) })
  expect(await jogosDoRealizadorBasico(incompleta.buscar)).toEqual({})
})

test('a ficha da prova pela biblioteca do mapa único; sem ela (ou a olímpica do Visionário), null', async () => {
  expect(PROVAS.aberta.slug).toBe('avaliacao-realizador-aberta')
  expect(PROVAS.olimpica.slug).toBe('avaliacao-obmep-3-fase-1-realizador')
  const { buscar } = rede({
    'Avaliação reservada · OBMEP 3 · 1ª fase': [[uuid('9b', 1), 'Simulado · OBMEP 3 · 1ª fase']],
    [PROVAS.aberta.titulo]: [[uuid('9b', 2), 'Simulado · Prova intermediária · questão aberta']],
  })
  expect(await fichaDaProvaDoRealizador('aberta', buscar)).toBe(
    `/bibliotecas/atividade/${uuid('9b', 2)}?revisao=${uuid('9e', 1)}&biblioteca=${uuid('9d', 2)}`,
  )
  expect(await fichaDaProvaDoRealizador('olimpica', buscar)).toBeNull()
  const caiu = async () => new Response('{}', { status: 503 })
  expect(await fichaDaProvaDoRealizador('base', caiu)).toBeNull()
})

test('o mapa do Básico do Realizador abre direto no jogo pedido pela mensagem inicial (e só de 1 a 25)', async () => {
  const fonte = await readFile(
    resolve(import.meta.dir, '../public/mat-construtor/realizador-basico/jogos.js'),
    'utf8',
  )
  const inicio = fonte.indexOf("window.addEventListener('message'")
  expect(inicio).toBeGreaterThan(0)
  const ouvinte = fonte.slice(inicio)
  const elemento = () => ({
    hidden: false,
    parentElement: { remove() {} },
    setAttribute() {},
    title: '',
    innerHTML: '',
  })
  const abrir = (jogo: unknown) => {
    const abertos: number[] = []
    let ouvir: ((event: unknown) => void) | undefined
    const pai = {}
    runInNewContext(ouvinte, {
      window: { addEventListener: (_: string, fn: (event: unknown) => void) => (ouvir = fn) },
      parent: pai,
      port: undefined,
      stored: false,
      narracao: false,
      document: { body: { classList: { toggle() {} } } },
      ui: { calculator: '' },
      calculator: () => {},
      book: { last: {}, done: {}, notes: {}, draft: {} },
      games: Array.from({ length: 25 }, () => []),
      get: elemento,
      menu: () => {},
      result: () => {},
      storageUnavailable: () => {},
      resumeGame: (g: number) => abertos.push(g),
    })
    ouvir?.({
      source: pai,
      ports: [{}],
      data: { progress: null, stored: true, narracao: false, completed: [], labs: [], jogo },
    })
    return abertos
  }
  expect(abrir(18)).toEqual([17])
  expect(abrir(undefined)).toEqual([])
  expect(abrir(26)).toEqual([])
  expect(abrir('3')).toEqual([])
})
