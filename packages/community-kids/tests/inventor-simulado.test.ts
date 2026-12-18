import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import {
  manifestoDoSimulado,
  PROVAS_DO_INVENTOR,
  simuladoDoConstrutorDeTeste,
  simuladoDoInventorDeTeste,
  simuladoPublicado,
  tentativaDoSimulado,
} from '../../member-shell/tests/support/simulado-falso'
import {
  isInventorBasicLibrary,
  TOTAL_ATIVIDADES_DO_INVENTOR,
} from '../src/components/kids/construtor/matematica/catalogo-inventor'
import inventor from '../src/components/kids/construtor/matematica/inventor.json'
import { constructorLevel } from '../src/components/kids/construtor/matematica/tentativas'
import { ehSimuladoDoConstrutor } from '../src/components/kids/construtor/simulado'
import { ehSimuladoDoExplorador } from '../src/components/kids/explorador/simulado'
import { ehSimuladoDoInventor } from '../src/components/kids/inventor/simulado'
import { jogosDoInventorBasico } from '../src/lib/simulado-treino'

const content = tentativaDoSimulado(simuladoDoInventorDeTeste()).view().content
const doConstrutor = tentativaDoSimulado(simuladoDoConstrutorDeTeste()).view().content

test('o detector reconhece a prova do Inventor em modo avaliação: escolha, número e a questão em itens', () => {
  expect(content.ageBand).toBe('inventor')
  expect(ehSimuladoDoInventor(content)).toBe(true)
  expect(ehSimuladoDoInventor({ ...content, interactionPolicy: { mode: 'practice' } })).toBe(false)
  expect(ehSimuladoDoInventor({ ...content, interactionPolicy: undefined })).toBe(false)
  expect(ehSimuladoDoInventor(doConstrutor)).toBe(false)
  // As outras cascas não abrem a prova do Inventor (nem com a faixa trocada, por causa do item c).
  expect(ehSimuladoDoConstrutor(content)).toBe(false)
  expect(ehSimuladoDoConstrutor({ ...content, ageBand: 'construtor' })).toBe(false)
  expect(ehSimuladoDoExplorador(content)).toBe(false)
  const primeira = content.steps[0]
  if (!primeira) throw new Error('Sem questões.')
  const comReflexao = {
    ...content,
    steps: [{ ...primeira, workspace: { kind: 'reflection' as const } }, ...content.steps.slice(1)],
  }
  expect(ehSimuladoDoInventor(comReflexao as typeof content)).toBe(false)
  // As provas v2 que já existem abrem no simulado do Inventor.
  for (const prova of PROVAS_DO_INVENTOR) {
    if (!manifestoDoSimulado(prova)) continue
    const daProva = tentativaDoSimulado(simuladoPublicado(prova)).view().content
    expect(ehSimuladoDoInventor(daProva), prova).toBe(true)
    expect(ehSimuladoDoConstrutor(daProva), prova).toBe(false)
  }
})

const uuid = (prefixo: string, n: number) =>
  `${prefixo}000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const acervo = [...new Map(inventor.map((c) => [c.id, c.atividade])).entries()]
const item = (activityId: string, title: string, n: number) => ({
  activityId,
  revisionId: uuid('9e', 1),
  number: n,
  title,
  publishedAt: '2026-12-15T00:00:00.000Z',
  variants: [],
  levels: null,
})

/** As bibliotecas da criança, com o acervo paginado de 20 em 20 como o BFF. */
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

test('o catálogo leve reconhece o acervo do Básico do Inventor como o mapa (nível inventor)', () => {
  const itens = acervo.map(([id, t], k) => item(id, t, k + 1))
  expect(TOTAL_ATIVIDADES_DO_INVENTOR).toBe(acervo.length)
  expect(isInventorBasicLibrary(itens)).toBe(true)
  expect(constructorLevel(itens)).toBe('inventor')
  expect(isInventorBasicLibrary(itens.slice(1))).toBe(false)
})

test('Treinar: acha a biblioteca do Básico do Inventor e abre o mapa no jogo', async () => {
  const { buscar } = rede({
    'Avaliação reservada · OBMEP 1 · 1ª fase': [[uuid('9b', 999), 'OBMEP 1 · 1ª fase']],
    'Matemática · Inventor · Básico': acervo,
  })
  const jogos = await jogosDoInventorBasico(buscar)
  expect(Object.keys(jogos)).toHaveLength(25)
  expect(jogos[11]).toBe(`/bibliotecas/${uuid('9d', 2)}?jogo=11`)
})

test('Treinar some sem a biblioteca do Básico do Inventor: incompleta, misturada ou a rede caída', async () => {
  const incompleta = rede({ 'Matemática · Inventor · Básico': acervo.slice(0, 100) })
  expect(await jogosDoInventorBasico(incompleta.buscar)).toEqual({})
  const outra = rede({
    'Minha biblioteca': Array.from({ length: 60 }, (_, k) => [uuid('9b', k + 1), `Jogo ${k}`]),
  })
  expect(await jogosDoInventorBasico(outra.buscar)).toEqual({})
  expect(outra.urls.filter((u) => u.includes('/acervo/'))).toHaveLength(1)
  const caiu = async () => new Response('{}', { status: 503 })
  await expect(jogosDoInventorBasico(caiu)).rejects.toThrow()
})

test('o mapa do Básico do Inventor abre direto no jogo pedido pela mensagem inicial (e só de 1 a 25)', async () => {
  const fonte = await readFile(
    resolve(import.meta.dir, '../public/mat-construtor/inventor/jogos.js'),
    'utf8',
  )
  const inicio = fonte.indexOf("window.addEventListener('message'")
  expect(inicio).toBeGreaterThan(0)
  const ouvinte = fonte.slice(inicio)
  const abrir = (jogo: unknown) => {
    const abertos: number[] = []
    let ouvir: ((event: unknown) => void) | undefined
    const pai = {}
    runInNewContext(ouvinte, {
      window: { addEventListener: (_: string, fn: (event: unknown) => void) => (ouvir = fn) },
      parent: pai,
      port: undefined,
      narracao: false,
      activeLabs: new Set(),
      book: { last: {}, done: {}, notes: {}, draft: {} },
      data: {},
      games: Array.from({ length: 25 }, () => []),
      get: () => ({ hidden: false }),
      menu: () => {},
      result: () => {},
      resumeGame: (g: number) => abertos.push(g),
    })
    ouvir?.({
      source: pai,
      ports: [{}],
      data: { progress: null, stored: true, narracao: false, completed: [], labs: [], jogo },
    })
    return abertos
  }
  expect(abrir(11)).toEqual([10])
  expect(abrir(undefined)).toEqual([])
  expect(abrir(26)).toEqual([])
  expect(abrir('3')).toEqual([])
})
