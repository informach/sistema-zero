import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import {
  constructorGames,
  constructorTitle,
} from '@sistemazero/core/activity-games/construtor-financas'
import { VILA_MISSOES, vilaTitle } from '@sistemazero/core/activity-games/vila'
import {
  manifestoDoSimulado,
  PROVAS_DO_CONSTRUTOR,
  simuladoDoConstrutorDeTeste,
  simuladoPublicado,
  tentativaDoSimulado,
} from '../../member-shell/tests/support/simulado-falso'
import casos from '../src/components/kids/construtor/matematica/casos.json'
import { jogoPedido } from '../src/components/kids/construtor/matematica/tela'
import { ehSimuladoDoConstrutor } from '../src/components/kids/construtor/simulado'
import { ehSimuladoDoExplorador } from '../src/components/kids/explorador/simulado'
import { jogosDeMatematica, missoesDeFinancas } from '../src/lib/simulado-treino'

const content = tentativaDoSimulado(simuladoDoConstrutorDeTeste()).view().content
const doExplorador = tentativaDoSimulado(simuladoPublicado('mirim-1-fase-1')).view().content

test('o detector reconhece a prova do Construtor em modo avaliação, de escolha e de número', () => {
  expect(content.ageBand).toBe('construtor')
  expect(ehSimuladoDoConstrutor(content)).toBe(true)
  expect(ehSimuladoDoConstrutor({ ...content, interactionPolicy: { mode: 'practice' } })).toBe(
    false,
  )
  expect(ehSimuladoDoConstrutor({ ...content, interactionPolicy: undefined })).toBe(false)
  expect(ehSimuladoDoConstrutor({ ...content, ageBand: 'explorador' })).toBe(false)
  expect(ehSimuladoDoConstrutor(doExplorador)).toBe(false)
  const primeira = content.steps[0]
  if (!primeira) throw new Error('Sem questões.')
  const comReflexao = {
    ...content,
    steps: [{ ...primeira, workspace: { kind: 'reflection' as const } }, ...content.steps.slice(1)],
  }
  expect(ehSimuladoDoConstrutor(comReflexao as typeof content)).toBe(false)
  // A casca do Explorador não abre prova com questão de número, nem a do Construtor.
  expect(ehSimuladoDoExplorador({ ...content, ageBand: 'explorador' })).toBe(false)
  expect(ehSimuladoDoExplorador(content)).toBe(false)
  // As provas v2 que já existem (escolha ou só número) abrem no simulado do Construtor.
  for (const prova of PROVAS_DO_CONSTRUTOR) {
    if (!manifestoDoSimulado(prova)) continue
    const daProva = tentativaDoSimulado(simuladoPublicado(prova)).view().content
    expect(ehSimuladoDoConstrutor(daProva), prova).toBe(true)
    expect(ehSimuladoDoExplorador(daProva), prova).toBe(false)
  }
})

test('avaliações sem opção de pular ou com formatos fora do teclado usam o player geral', () => {
  const avaliacao = structuredClone(content)
  const opcoes = avaliacao.steps.find(
    (s) => s.workspace.kind === 'interactive' && s.workspace.interaction.kind === 'choice',
  )?.workspace
  const numero = avaliacao.steps.find(
    (s) => s.workspace.kind === 'interactive' && s.workspace.interaction.kind === 'numeric',
  )?.workspace
  if (
    opcoes?.kind !== 'interactive' ||
    opcoes.interaction.kind !== 'choice' ||
    numero?.kind !== 'interactive' ||
    numero.interaction.kind !== 'numeric'
  )
    throw new Error('Faltam questões da prova.')
  const config = opcoes.interaction.config
  const choices = config.choices
  Object.assign(config, { choices: choices.filter((c) => c.id !== 'blank') })
  expect(ehSimuladoDoConstrutor(avaliacao)).toBe(false)
  Object.assign(config, { choices })
  expect(ehSimuladoDoConstrutor(avaliacao)).toBe(true)
  Object.assign(numero.interaction.config, { acceptedForms: ['integer', 'decimal'] })
  expect(ehSimuladoDoConstrutor(avaliacao)).toBe(false)
})

test('o jogo pedido pelo endereço do mapa vai de 1 a 48, o maior mapa', () => {
  expect(jogoPedido('18')).toBe(18)
  expect(jogoPedido(['7', '9'])).toBe(7)
  expect(jogoPedido('48')).toBe(48)
  for (const ruim of [undefined, null, '', '0', '49', '1.5', 'x', '-3', '018'])
    expect(jogoPedido(ruim)).toBeNull()
})

const uuid = (prefixo: string, n: number) =>
  `${prefixo}000000-0000-4000-8000-${String(n).padStart(12, '0')}`
/** As partidas do Básico, pela identidade: é por ela, e nunca pelo nome, que o mapa se reconhece. */
const partidas = [...new Set(casos.map((c) => c.id))]
const UUID = /^[0-9a-f]{8}-/
const item = (n: number, title: string) => ({
  activityId: UUID.test(title) ? title : uuid('9b', n),
  revisionId: uuid('9e', 1),
  number: n,
  title,
  publishedAt: '2026-12-15T00:00:00.000Z',
  variants: [],
  levels: null,
})

/** As bibliotecas da criança, com o acervo paginado pelo `limit` do pedido, como o BFF. */
function rede(acervos: Record<string, string[]>) {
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
    const todos = (acervos[nomes[i] ?? ''] ?? []).map((t, k) => item(k + 1, t))
    // O cursor aponta a última atividade da página (o id diz onde continuar).
    const pedido = new URLSearchParams(match?.[2])
    const depois = pedido.get('after')
    const limite = Number(pedido.get('limit') ?? 20)
    const inicio = depois ? Number((JSON.parse(depois) as { id: string }).id.slice(-12)) : 0
    const parte = todos.slice(inicio, inicio + limite)
    const fim = inicio + limite >= todos.length
    return Response.json({
      items: parte,
      nextCursor: fim
        ? null
        : {
            kind: 'activities',
            libraryId: match?.[1],
            createdAt: '2026-12-15T00:00:00.000000Z',
            id: uuid('9b', inicio + limite),
          },
      hasMore: !fim,
    })
  }
  return { buscar, urls }
}

test('Treinar: acha a biblioteca do Básico do Construtor pelo acervo do mapa e abre o mapa no jogo', async () => {
  const { buscar } = rede({
    'Avaliação reservada · Mirim 2 · 1ª fase': ['Mirim 2 · 1ª fase'],
    'Matemática · Construtor · Básico': partidas,
  })
  const jogos = await jogosDeMatematica('construtor', ['basico'], buscar)
  // O jogo pelo número (a prova sem destino) e pela posição do jogo escrito na questão.
  expect(Object.keys(jogos)).toHaveLength(50)
  expect(jogos[8]).toBe(`/bibliotecas/${uuid('9d', 2)}?jogo=8`)
})

test('Treinar some sem a biblioteca do Básico: incompleta, misturada ou a rede caída', async () => {
  const incompleta = rede({ 'Matemática · Construtor · Básico': partidas.slice(0, 100) })
  expect(await jogosDeMatematica('construtor', ['basico'], incompleta.buscar)).toEqual({})
  const mista = rede({ 'Jogos do Construtor': [...partidas.slice(0, 30), 'Outro jogo'] })
  expect(await jogosDeMatematica('construtor', ['basico'], mista.buscar)).toEqual({})
  // Outra biblioteca qualquer: lê uma página só do acervo e desiste.
  const outra = rede({ 'Minha biblioteca': Array.from({ length: 60 }, (_, k) => `Jogo ${k}`) })
  expect(await jogosDeMatematica('construtor', ['basico'], outra.buscar)).toEqual({})
  expect(outra.urls.filter((u) => u.includes('/acervo/'))).toHaveLength(1)
  const caiu = async () => new Response('{}', { status: 503 })
  await expect(jogosDeMatematica('construtor', ['basico'], caiu)).rejects.toThrow()
})

test('Treinar em Educação financeira acha as missões do Básico da faixa, na Vila e nos mapas maiores', async () => {
  const { buscar } = rede({
    'Educação financeira · Construtor · Começo': constructorGames
      .slice(1)
      .map((g) => constructorTitle(g.title)),
    'Educação financeira · Construtor': constructorGames.map((g) => constructorTitle(g.title)),
    'Vila das Moedas · Explorador': VILA_MISSOES.map((g) => vilaTitle(g.title, 'basico')),
  })
  const construtor = await missoesDeFinancas('construtor', buscar)
  expect(Object.keys(construtor)).toHaveLength(44)
  expect(construtor[44]).toBe(`/bibliotecas/${uuid('9d', 2)}?jogo=44`)
  const vila = await missoesDeFinancas('explorador', buscar)
  expect(vila[7]).toBe(`/bibliotecas/${uuid('9d', 3)}?jogo=7`)
  expect(await missoesDeFinancas('realizador', buscar)).toEqual({})
})

test('o mapa do Básico abre direto no jogo pedido pela mensagem inicial (e só de 1 a 25)', async () => {
  const fonte = await readFile(
    resolve(import.meta.dir, '../public/mat-construtor/jogos.js'),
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
      canSave: true,
      activeLabs: new Set(),
      book: { cases: {}, last: {} },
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
  expect(abrir(18)).toEqual([17])
  expect(abrir(undefined)).toEqual([])
  expect(abrir(26)).toEqual([])
  expect(abrir('3')).toEqual([])
})
