import { expect, test } from 'bun:test'
import { EXPLORADOR_BASICO_STOPS, FAISCA_TRAILS } from '@sistemazero/core/activity-games'
import { chaveDoJogo } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/treino-computacao'
import {
  simuladoPublicado,
  tentativaDoSimulado,
} from '../../member-shell/tests/support/simulado-falso'
import { ehSimuladoDoExplorador } from '../src/components/kids/explorador/simulado'
import { jogosDeMatematica } from '../src/lib/simulado-treino'

const content = tentativaDoSimulado(simuladoPublicado('mirim-1-fase-1')).view().content

test('o detector reconhece só a prova do Explorador em modo avaliação, toda de escolha', () => {
  expect(ehSimuladoDoExplorador(content)).toBe(true)
  expect(ehSimuladoDoExplorador({ ...content, interactionPolicy: { mode: 'practice' } })).toBe(
    false,
  )
  expect(ehSimuladoDoExplorador({ ...content, interactionPolicy: undefined })).toBe(false)
  expect(ehSimuladoDoExplorador({ ...content, ageBand: 'construtor' })).toBe(false)
  expect(ehSimuladoDoExplorador({ ...content, ageBand: undefined })).toBe(false)
  const primeira = content.steps[0]
  if (!primeira) throw new Error('Sem questões.')
  const comReflexao = {
    ...content,
    steps: [{ ...primeira, workspace: { kind: 'reflection' as const } }, ...content.steps.slice(1)],
  }
  expect(ehSimuladoDoExplorador(comReflexao as typeof content)).toBe(false)
})

const uuid = (prefixo: string, n: number) =>
  `${prefixo}000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const biblioteca = (n: number, title: string) => ({
  libraryId: uuid('9d', n),
  title,
  description: '',
  libraryLicenseId: uuid('9f', n),
})
const item = (n: number, title: string) => ({
  activityId: uuid('9b', n),
  revisionId: uuid('9e', 1),
  number: n,
  title,
  publishedAt: '2026-12-15T00:00:00.000Z',
  variants: [],
  levels: null,
})
const pagina = <T>(items: T[]) => ({ items, nextCursor: null, hasMore: false })

/** Uma página do acervo, do tamanho pedido em `limit`, como o servidor manda. */
function paginaDoAcervo<T extends { activityId: string }>(url: string, items: readonly T[]) {
  const pedido = new URL(url, 'http://kids.test').searchParams
  const depois = pedido.get('after')
  const limite = Number(pedido.get('limit') ?? 20)
  const inicio = depois ? items.findIndex((i) => i.activityId === JSON.parse(depois).id) + 1 : 0
  const pagina = items.slice(inicio, inicio + limite)
  const ultimo = pagina.at(-1)
  const hasMore = inicio + limite < items.length
  return {
    items: pagina,
    hasMore,
    nextCursor:
      hasMore && ultimo
        ? {
            kind: 'activities',
            libraryId: '9d000000-0000-4000-8000-000000000001',
            createdAt: '2026-12-15T00:00:00.000000Z',
            id: ultimo.activityId,
          }
        : null,
  }
}

function rede(acervos: Record<string, { title: string }[]>, bibliotecas = Object.keys(acervos)) {
  const urls: string[] = []
  const buscar = async (url: string) => {
    urls.push(url)
    if (url.startsWith('/api/bibliotecas?'))
      return Response.json({
        libraries: pagina(bibliotecas.map((title, i) => biblioteca(i + 1, title))),
        attempts: [],
      })
    const id = /\/api\/bibliotecas\/acervo\/([^?]+)/.exec(url)?.[1]
    const i = bibliotecas.findIndex((_, k) => uuid('9d', k + 1) === id)
    const titulos = acervos[bibliotecas[i] ?? ''] ?? []
    return Response.json(
      paginaDoAcervo(
        url,
        titulos.map((t, k) => item(k + 1, t.title)),
      ),
    )
  }
  return { buscar, urls }
}

test('Treinar: acha a biblioteca do Explorador Básico pelos títulos e leva à ficha de cada jogo', async () => {
  const faisca = FAISCA_TRAILS.find((t) => t.perfil === 'faisca' && t.level === 'basico')
  const { buscar, urls } = rede({
    'Matemática · Faísca · Básico': [...(faisca?.stops ?? [])],
    'Avaliação reservada · Mirim 1 · 1ª fase': [{ title: 'Mirim 1 · 1ª fase' }],
    'Matemática · Explorador · Básico': [...EXPLORADOR_BASICO_STOPS],
  })
  const jogos = await jogosDeMatematica('explorador', ['basico'], buscar)
  // O número sozinho (prova antiga, sem destino) e a chave do nível.
  expect(Object.keys(jogos)).toHaveLength(EXPLORADOR_BASICO_STOPS.length * 2)
  expect(jogos[chaveDoJogo('basico', 15)]).toBe(jogos[15] as string)
  const quinze = EXPLORADOR_BASICO_STOPS.findIndex((s) => s.number === 15)
  expect(jogos[15]).toBe(
    `/bibliotecas/atividade/${uuid('9b', quinze + 1)}?revisao=${uuid('9e', 1)}&biblioteca=${uuid('9d', 3)}`,
  )
  // A do Explorador (pelo nome) é a primeira lida: uma lista e o acervo inteiro num pedido só.
  expect(urls).toHaveLength(2)
})

test('Treinar some sem a biblioteca: misturada, só a Faísca ou a rede caída', async () => {
  const mista = rede({
    'Jogos do Explorador': [...EXPLORADOR_BASICO_STOPS.slice(0, 5), { title: 'Outro jogo' }],
  })
  expect(await jogosDeMatematica('explorador', ['basico'], mista.buscar)).toEqual({})
  const nenhuma = rede({ 'Minha biblioteca': [] })
  expect(await jogosDeMatematica('explorador', ['basico'], nenhuma.buscar)).toEqual({})
  const caiu = async () => new Response('{}', { status: 503 })
  await expect(jogosDeMatematica('explorador', ['basico'], caiu)).rejects.toThrow()
})

test('Treinar: a questão do Intermediário e a do Avançado abrem o jogo do seu nível', async () => {
  const stops = (nivel: 'intermediario' | 'avancado') => [
    ...(FAISCA_TRAILS.find((t) => t.perfil === 'explorador' && t.level === nivel)?.stops ?? []),
  ]
  const { buscar } = rede({
    'Matemática · Explorador · Intermediário': stops('intermediario'),
    'Matemática · Explorador · Avançado': stops('avancado'),
  })
  const jogos = await jogosDeMatematica(
    'explorador',
    ['basico', 'intermediario', 'avancado'],
    buscar,
  )
  expect(jogos[chaveDoJogo('intermediario', 19)]).toEndWith(`biblioteca=${uuid('9d', 1)}`)
  expect(jogos[chaveDoJogo('avancado', 21)]).toEndWith(`biblioteca=${uuid('9d', 2)}`)
  // Sem o Básico na rede, nenhum endereço dele.
  expect(jogos[chaveDoJogo('basico', 1)]).toBeUndefined()
  expect(jogos[1]).toBeUndefined()
})
